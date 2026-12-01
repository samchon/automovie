import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalControllerCheckpoint,
  IAutoMoviePhysicalFrame,
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalSegmentState,
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysicalSpanPose } from "../AutoMovieEnginePhysicalSpanPose";
import type { AutoMovieEngineXpbdBody } from "../AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdWorld } from "../AutoMovieEngineXpbdWorld";
import type {
  IAutoMovieEnginePhysicalBinding,
} from "../IAutoMovieEnginePhysicalBinding";
import { physicalBodyWithdrawn } from "./physicalBodyWithdrawn";
import { AutoMovieEnginePhysicalTracking } from "../AutoMovieEnginePhysicalTracking";

/*
 * Settling: a passive body that stays still holds its pose bit for bit and
 * leaves the solver until something can move it again
 * (`IAutoMoviePhysicalSimulationInput.IInput.settleSeconds`).
 *
 * This is Godot's body sleep (`GodotBody3D::sleep_test`,
 * `modules/godot_physics_3d/godot_body_3d.cpp:783-800`, and
 * `GodotStep3D::_check_suspend`, `godot_step_3d.cpp:161-182`, Godot
 * 7c97c2977, MIT): every body of an island whose speeds stay under thresholds
 * for `time_before_sleep` (0.5 s by default) stops, the island sleeps whole,
 * and a contact or an impulse wakes it whole. Two choices differ. The
 * threshold is the solver's own contact tolerance per cached interval, applied
 * to the fastest point of each segment, where Godot's 0.1 m/s and 8 deg/s are
 * game defaults for the centre's speed and the spin. And islands join bodies
 * whose collider bounds overlap rather than solved contacts, because a
 * settled body's contacts are no longer solved: anything whose bounds reach a
 * settled body wakes it before the solver could treat it as immovable.
 *
 * Every rule reads the run's own state at cached frames and substep starts,
 * never a later input, and a checkpoint carries the held poses and the
 * stillness counts, so a resumed run repeats a continuous one bit for bit. A
 * substep after whose wake check every simulated body is settled integrates
 * no dynamic body: with no kinematic body the simulation skips it whole, and
 * a kinematic body is still tracked and moved there, waking any settled body
 * its bounds reach, without counting the substep as solved. Either ends a
 * settled film's budget early.
 */
export namespace settlePhysicalBodies {
  /*
   * What the rules read: the run's world, its admitted input and binding, its
   * contact ledger and its recovery state.
   */
  export interface IContext {
    /*
     * The native world.
     */
    world: AutoMovieEngineXpbdWorld;

    /*
     * The admitted input, defaults filled.
     */
    input: IAutoMoviePhysicalSimulationInput.IInput;

    /*
     * The world's binding, whose `settled` and `still` the rules write.
     */
    bound: IAutoMovieEnginePhysicalBinding;

    /*
     * The run's contact receipts.
     */
    contacts: readonly IAutoMovieContactReceipt[];

    /*
     * The run's recovery state by body.
     */
    recovery: Record<string, IAutoMoviePhysicalRecoveryState>;

    /*
     * Settled bodies' collider bounds by collider handle, each read once after
     * its body settles and dropped when it wakes. A settled collider does not
     * move, so these are the bounds it would read, and a resumed run, which
     * starts with none, reads the same ones again.
     */
    bounds: Map<number, IAutoMoviePhysicalShapeBounds.IResult>;
  }

  /*
   * Before a substep's tracking, wake each settled body that can no longer
   * hold because of its own input: it stops being passive, or an impulse
   * strikes it this substep. It resumes from its held pose at rest.
   */
  export function wake(
    context: IContext,
    step: number,
    substep: number,
    seconds: number,
  ): void {
    const { input, bound }: IContext = context;
    if (bound.settled.size === 0) return;
    rouse(
      context,
      input.bodies
        .filter(
          (body: IAutoMoviePhysicalSimulationInput.IBody): boolean =>
            bound.settled.has(body.id) &&
            (!passive(context, body, step, seconds) ||
              (substep === 1 && struck(input, body.id, step))),
        )
        .map(
          (body: IAutoMoviePhysicalSimulationInput.IBody): string => body.id,
        ),
    );
  }

  /*
   * Once a substep has predicted every pose and before it detects contacts
   * there (`AutoMovieEngineXpbdWorld.step`), wake each settled body that an
   * unsettled body's collider bounds reach, a woken body reaching the settled
   * bodies its bounds reach in turn, as Godot wakes a sleeping island whole.
   * The test reads the predicted poses the detection reads, so a body that
   * closes on a settled one within this substep never meets it kinematic;
   * read at the substep's start, a body moving faster than its gap per
   * substep would strike an immovable wall. The woken body resumes from its
   * held pose at rest and stays there this substep, as prediction has passed.
   */
  export function reach(context: IContext): void {
    const { bound }: IContext = context;
    if (bound.settled.size === 0) return;
    const scene: IBox[] = boxes(context);
    const touching: [number, number][] = pairs(scene);
    const woken: Set<string> = new Set();
    function moving(owner: string | null): boolean {
      return owner === null || !bound.settled.has(owner) || woken.has(owner);
    }
    function asleep(owner: string | null): owner is string {
      return owner !== null && bound.settled.has(owner) && !woken.has(owner);
    }
    for (let changed: boolean = true; changed; ) {
      changed = false;
      for (const [i, j] of touching) {
        const a: string | null = scene[i]!.owner;
        const b: string | null = scene[j]!.owner;
        if (a === b) continue;
        for (const [sleeper, mover] of [
          [a, b],
          [b, a],
        ] as const)
          if (asleep(sleeper) && moving(mover)) {
            woken.add(sleeper);
            changed = true;
          }
      }
    }
    rouse(
      context,
      [...bound.settled.keys()].filter((id: string): boolean => woken.has(id)),
    );
  }

  /*
   * After a cached step's substeps, count stillness and settle islands.
   *
   * An island is a connected group of unsettled bodies whose collider bounds
   * overlap; a collider no body owns is a member that is never still. An
   * island is still when every member is passive and quiet. Each member of a
   * still island counts one more still frame and every other unsettled body
   * restarts, and an island whose every member has stayed still for more than
   * `settleSeconds` settles whole: its segments leave the solver at rest and
   * their poses hold from this frame.
   */
  export function settle(
    context: IContext,
    step: number,
    seconds: number,
  ): void {
    const { input, bound }: IContext = context;
    const scene: IBox[] = boxes(context).filter(
      (entry: IBox): boolean =>
        entry.owner === null || !bound.settled.has(entry.owner),
    );

    // Union-find over the colliders: one body's colliders, and any two whose
    // bounds overlap, share an island, named by its first collider, the
    // least index whatever order the unions take.
    const parent: number[] = scene.map(
      (_: IBox, index: number): number => index,
    );
    function root(index: number): number {
      while (parent[index] !== index) index = parent[index]!;
      return index;
    }
    function join(i: number, j: number): void {
      const a: number = root(i);
      const b: number = root(j);
      if (a !== b) parent[Math.max(a, b)] = Math.min(a, b);
    }
    const first: Map<string, number> = new Map();
    for (const [index, entry] of scene.entries())
      if (entry.owner !== null)
        if (first.has(entry.owner)) join(first.get(entry.owner)!, index);
        else first.set(entry.owner, index);
    for (const [i, j] of pairs(scene)) join(i, j);

    const quietness: Map<string, boolean> = new Map();
    for (const body of input.bodies)
      if (!bound.settled.has(body.id))
        quietness.set(
          body.id,
          passive(context, body, step, seconds) && quiet(context, body, scene),
        );
    const island: Map<string, number> = new Map();
    const still: Map<number, boolean> = new Map();
    for (const [index, entry] of scene.entries()) {
      const name: number = root(index);
      if (entry.owner !== null) island.set(entry.owner, name);
      still.set(
        name,
        (still.get(name) ?? true) &&
          entry.owner !== null &&
          quietness.get(entry.owner) === true,
      );
    }

    const fewest: Map<number, number> = new Map();
    for (const body of input.bodies) {
      if (bound.settled.has(body.id)) continue;
      const name: number | undefined = island.get(body.id);
      if (name === undefined || still.get(name) !== true) {
        bound.still.delete(body.id);
        continue;
      }
      const count: number = (bound.still.get(body.id) ?? 0) + 1;
      bound.still.set(body.id, count);
      fewest.set(name, Math.min(fewest.get(name) ?? count, count));
    }
    for (const body of input.bodies) {
      const name: number | undefined = island.get(body.id);
      if (
        name === undefined ||
        bound.settled.has(body.id) ||
        (fewest.get(name) ?? 0) <= input.settleSeconds! * input.rate
      )
        continue;
      const held: Record<string, IAutoMoviePhysicalSegmentState> =
        Object.create(null);
      for (const segment of body.profile.segments) {
        const rigid: AutoMovieEngineXpbdBody = bound.bodies.get(
          `${body.id}/${segment.bone}`,
        )!;
        held[segment.bone] = {
          position: rigid.translation(),
          rotation: rigid.rotation(),
          velocity: { ...ZERO },
          angularVelocity: { ...ZERO },
        };
        rigid.setLinvel(ZERO);
        rigid.setAngvel(ZERO);
        rigid.setDynamic(false);
      }
      bound.settled.set(body.id, held);
      bound.still.delete(body.id);
    }
  }

  /*
   * Keep a completed step's open receipts between settled bodies, or between
   * one and the floor, which the solver no longer measures: each stays found
   * and repeats its last sample at this step's seconds.
   */
  export function hold(
    bound: Pick<IAutoMovieEnginePhysicalBinding, "settled">,
    active: ReadonlyMap<string, IAutoMovieContactReceipt>,
    found: Set<string>,
    seconds: number,
  ): void {
    function resting(side: IAutoMovieContactReceipt["a"]): boolean {
      return side.body === "floor" || bound.settled.has(side.body);
    }
    for (const [key, receipt] of active) {
      if (found.has(key) || !resting(receipt.a) || !resting(receipt.b))
        continue;
      found.add(key);
      receipt.endSeconds = seconds;
      // A geometric receipt measures no samples to repeat.
      const last:
        | NonNullable<IAutoMovieContactReceipt["samples"]>[number]
        | undefined = receipt.samples?.at(-1);
      if (last === undefined) continue;
      receipt.impulse = (receipt.impulse ?? 0) + last.impulse;
      receipt.samples!.push({ ...structuredClone(last), seconds });
    }
  }

  /*
   * A read frame with each settled body's segments replaced by its held
   * states, so the frames repeat them bit for bit.
   */
  export function frame(
    bound: Pick<IAutoMovieEnginePhysicalBinding, "settled">,
    read: IAutoMoviePhysicalFrame,
  ): IAutoMoviePhysicalFrame {
    for (const [body, held] of bound.settled)
      for (const [bone, state] of Object.entries(held))
        read.bodies[body]![bone] = structuredClone(state);
    return read;
  }

  /*
   * Rebuild a restored run's settled state from its controller checkpoint.
   * The restored world keeps the settled segments kinematic, so the binding
   * read them as authored; they stay the solver's own.
   */
  export function restore(
    bound: IAutoMovieEnginePhysicalBinding,
    checkpoint: IAutoMoviePhysicalControllerCheckpoint,
  ): void {
    for (const [body, held] of Object.entries(checkpoint.settled ?? {})) {
      bound.settled.set(
        body,
        Object.assign(Object.create(null), structuredClone(held)),
      );
      for (const bone of Object.keys(held)) bound.dynamic.get(body)!.add(bone);
    }
    for (const [body, count] of checkpoint.still ?? [])
      bound.still.set(body, count);
  }

  /*
   * One collider's world bounds, its rigid body and the scene body owning it,
   * null when the binding names none.
   */
  interface IBox {
    owner: string | null;
    rigid: AutoMovieEngineXpbdBody;
    box: IAutoMoviePhysicalShapeBounds.IResult;
  }

  /*
   * Return settled bodies to the solver at their held poses, at rest. The
   * previous pose follows the held one, so the substep's velocity derivation
   * reads no motion, and the inverse inertia is frozen as prediction freezes a
   * dynamic body's, which matters when the body wakes after prediction.
   */
  function rouse(context: IContext, ids: readonly string[]): void {
    const { bound }: IContext = context;
    for (const collider of context.world.colliders)
      if (ids.includes(bound.colliders.get(collider.handle)?.body ?? ""))
        context.bounds.delete(collider.handle);
    for (const id of ids) {
      for (const [bone, state] of Object.entries(bound.settled.get(id)!)) {
        const rigid: AutoMovieEngineXpbdBody = bound.bodies.get(
          `${id}/${bone}`,
        )!;
        rigid.place(state.position, state.rotation);
        rigid.previousCenter = { ...rigid.center };
        rigid.previousOrientation = { ...rigid.orientation };
        rigid.setLinvel(ZERO);
        rigid.setAngvel(ZERO);
        rigid.setDynamic(true);
        rigid.freezeInverseInertia();
      }
      bound.settled.delete(id);
      bound.still.delete(id);
    }
  }

  /*
   * Every collider but the floor's, in creation order. A settled body's
   * colliders keep the bounds first read after it settled (`IContext.bounds`);
   * every other collider's are read at its current pose.
   */
  function boxes(context: IContext): IBox[] {
    const out: IBox[] = [];
    for (const collider of context.world.colliders) {
      const owner: string | null =
        context.bound.colliders.get(collider.handle)?.body ?? null;
      if (owner === "floor") continue;
      let box: IAutoMoviePhysicalShapeBounds.IResult | undefined =
        context.bounds.get(collider.handle);
      if (box === undefined) {
        box = collider.bounds();
        if (owner !== null && context.bound.settled.has(owner))
          context.bounds.set(collider.handle, box);
      }
      out.push({ owner, rigid: collider.body, box });
    }
    return out;
  }

  /*
   * Whether the tracker leaves the body to the solver alone this step, as
   * `trackPhysicalWorld` decides it: no prepared span plays it and its
   * sampled target is fully withdrawn (`physicalBodyWithdrawn`).
   */
  function passive(
    context: IContext,
    body: IAutoMoviePhysicalSimulationInput.IBody,
    step: number,
    seconds: number,
  ): boolean {
    return (
      body.mode.kind !== "kinematic" &&
      AutoMovieEnginePhysicalSpanPose.play(
        context.bound,
        body,
        context.recovery[body.id],
        seconds,
      ) === undefined &&
      physicalBodyWithdrawn(
        body,
        AutoMovieEnginePhysicalTracking.sampleTarget(
          body,
          body.targets[step]!,
          context.contacts,
          seconds,
          context.bound.contactReleased,
        ),
        context.bound,
      )
    );
  }

  /*
   * Whether an authored nonzero impulse strikes the body at the step.
   */
  function struck(
    input: IAutoMoviePhysicalSimulationInput.IInput,
    body: string,
    step: number,
  ): boolean {
    return input.impulses.some(
      (impulse: (typeof input.impulses)[number]): boolean =>
        impulse.body === body &&
        impulse.step === step &&
        AutoMovieEngineVector3.length(impulse.impulse) > 0,
    );
  }

  /*
   * Whether no point of any of the body's segments moves the contact
   * tolerance in one cached interval. `(|v| + |w| r) / rate`, with `r` the
   * farthest corner of the segment's collider bounds from its centre of mass,
   * bounds every point's travel: `|v + w x p| <= |v| + |w| |p|`.
   */
  function quiet(
    context: IContext,
    body: IAutoMoviePhysicalSimulationInput.IBody,
    scene: readonly IBox[],
  ): boolean {
    const { input, bound }: IContext = context;
    const limit: number = input.contactTolerance! * input.rate;
    for (const segment of body.profile.segments) {
      const rigid: AutoMovieEngineXpbdBody = bound.bodies.get(
        `${body.id}/${segment.bone}`,
      )!;
      const centre: IAutoMovieVector3 = rigid.worldCom();
      let reach: number = 0;
      for (const entry of scene) {
        if (entry.rigid !== rigid) continue;
        for (const x of [entry.box.min.x, entry.box.max.x])
          for (const y of [entry.box.min.y, entry.box.max.y])
            for (const z of [entry.box.min.z, entry.box.max.z])
              reach = Math.max(
                reach,
                AutoMovieEngineVector3.length(
                  AutoMovieEngineVector3.subtract({ x, y, z }, centre),
                ),
              );
      }
      if (
        AutoMovieEngineVector3.length(rigid.linvel()) +
          AutoMovieEngineVector3.length(rigid.angvel()) * reach >
        limit
      )
        return false;
    }
    return true;
  }

  /*
   * The pairs of boxes that overlap, touching included, each as its two
   * indices in ascending order, by sort and sweep on the boxes' minimum x
   * (ties by index), as the contact broadphase finds its pairs
   * (`solveXpbdContacts`): the work grows with the boxes and the pairs found
   * rather than with every pair of boxes, and the result depends only on the
   * boxes.
   */
  function pairs(scene: readonly IBox[]): [number, number][] {
    const order: number[] = scene.map(
      (_: IBox, index: number): number => index,
    );
    order.sort(
      (p: number, q: number): number =>
        scene[p]!.box.min.x - scene[q]!.box.min.x || p - q,
    );
    const out: [number, number][] = [];
    for (let s: number = 0; s < order.length; s++) {
      const i: number = order[s]!;
      for (let r: number = s + 1; r < order.length; r++) {
        const j: number = order[r]!;
        if (scene[j]!.box.min.x > scene[i]!.box.max.x) break;
        if (overlap(scene[i]!.box, scene[j]!.box))
          out.push(i < j ? [i, j] : [j, i]);
      }
    }
    return out;
  }

  /*
   * Whether two world boxes overlap, touching included.
   */
  function overlap(
    a: IAutoMoviePhysicalShapeBounds.IResult,
    b: IAutoMoviePhysicalShapeBounds.IResult,
  ): boolean {
    return (
      a.min.x <= b.max.x &&
      b.min.x <= a.max.x &&
      a.min.y <= b.max.y &&
      b.min.y <= a.max.y &&
      a.min.z <= b.max.z &&
      b.min.z <= a.max.z
    );
  }
}

/*
 * The zero vector the held velocities take.
 */
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
