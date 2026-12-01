import type {
  IAutoMovieContactReceipt,
  IAutoMovieEntry,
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
    if (!bound.settled.some((held) => held !== undefined)) return;
    rouse(
      context,
      input.bodies
        .filter(
          (body: IAutoMoviePhysicalSimulationInput.IBody): boolean =>
            bound.settled[bound.ids.indexOf(body.id)] !== undefined &&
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
    if (!bound.settled.some((held) => held !== undefined)) return;
    const scene: IBox[] = boxes(context);
    const touching: [number, number][] = pairs(scene);
    const woken: string[] = [];
    function moving(owner: string | null): boolean {
      return (
        owner === null ||
        bound.settled[bound.ids.indexOf(owner)] === undefined ||
        woken.includes(owner)
      );
    }
    function asleep(owner: string | null): owner is string {
      return (
        owner !== null &&
        bound.settled[bound.ids.indexOf(owner)] !== undefined &&
        !woken.includes(owner)
      );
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
            woken.push(sleeper);
            changed = true;
          }
      }
    }
    rouse(
      context,
      bound.ids.filter((id: string): boolean => woken.includes(id)),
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
        entry.owner === null ||
        bound.settled[bound.ids.indexOf(entry.owner)] === undefined,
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
    for (const [index, entry] of scene.entries())
      if (entry.owner !== null) {
        const first: number = scene.findIndex(
          (candidate: IBox): boolean => candidate.owner === entry.owner,
        );
        if (first < index) join(first, index);
      }
    for (const [i, j] of pairs(scene)) join(i, j);

    const quietness: boolean[] = input.bodies.map(
      (
        body: IAutoMoviePhysicalSimulationInput.IBody,
        index: number,
      ): boolean =>
        bound.settled[index] === undefined &&
        passive(context, body, step, seconds) &&
        quiet(context, body, scene),
    );
    const island: (number | undefined)[] = [];
    const still: (boolean | undefined)[] = [];
    for (const [index, entry] of scene.entries()) {
      const name: number = root(index);
      const owner: number =
        entry.owner === null ? -1 : bound.ids.indexOf(entry.owner);
      if (owner >= 0) island[owner] = name;
      still[name] = (still[name] ?? true) && quietness[owner] === true;
    }

    const fewest: (number | undefined)[] = [];
    for (const at of input.bodies.keys()) {
      if (bound.settled[at] !== undefined) continue;
      const name: number | undefined = island[at];
      if (name === undefined || still[name] !== true) {
        bound.still[at] = 0;
        continue;
      }
      const count: number = bound.still[at]! + 1;
      bound.still[at] = count;
      fewest[name] = Math.min(fewest[name] ?? count, count);
    }
    for (const [at, body] of input.bodies.entries()) {
      const name: number | undefined = island[at];
      if (
        name === undefined ||
        bound.settled[at] !== undefined ||
        (fewest[name] ?? 0) <= input.settleSeconds! * input.rate
      )
        continue;
      const held: Record<string, IAutoMoviePhysicalSegmentState> =
        Object.create(null);
      for (const segment of body.profile.segments) {
        const rigid: AutoMovieEngineXpbdBody = bound.segments[at]!.find(
          (entry) => entry.key === segment.bone,
        )!.value;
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
      bound.settled[at] = held;
      bound.still[at] = 0;
    }
  }

  /*
   * Keep a completed step's open receipts between settled bodies, or between
   * one and the floor, which the solver no longer measures: each stays found
   * and repeats its last sample at this step's seconds.
   */
  export function hold(
    bound: Pick<IAutoMovieEnginePhysicalBinding, "ids" | "settled">,
    active: readonly IAutoMovieEntry<string, IAutoMovieContactReceipt>[],
    found: string[],
    seconds: number,
  ): void {
    function resting(side: IAutoMovieContactReceipt["a"]): boolean {
      return (
        side.body === "floor" ||
        bound.settled[bound.ids.indexOf(side.body)] !== undefined
      );
    }
    for (const { key, value: receipt } of active) {
      if (found.includes(key) || !resting(receipt.a) || !resting(receipt.b))
        continue;
      found.push(key);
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
    bound: Pick<IAutoMovieEnginePhysicalBinding, "ids" | "settled">,
    read: IAutoMoviePhysicalFrame,
  ): IAutoMoviePhysicalFrame {
    for (const [at, held] of bound.settled.entries()) {
      if (held === undefined) continue;
      for (const [bone, state] of Object.entries(held))
        read.bodies[bound.ids[at]!]![bone] = structuredClone(state);
    }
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
      const at: number = bound.ids.indexOf(body);
      bound.settled[at] = Object.assign(
        Object.create(null),
        structuredClone(held),
      );
      for (const bone of Object.keys(held))
        if (!bound.dynamic[at]!.includes(bone)) bound.dynamic[at]!.push(bone);
    }
    for (const [body, count] of checkpoint.still ?? [])
      bound.still[bound.ids.indexOf(body)] = count;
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
    for (const id of ids) {
      const at: number = bound.ids.indexOf(id);
      for (const [bone, state] of Object.entries(bound.settled[at]!)) {
        const rigid: AutoMovieEngineXpbdBody = bound.segments[at]!.find(
          (entry) => entry.key === bone,
        )!.value;
        rigid.place(state.position, state.rotation);
        rigid.previousCenter = { ...rigid.center };
        rigid.previousOrientation = { ...rigid.orientation };
        rigid.setLinvel(ZERO);
        rigid.setAngvel(ZERO);
        rigid.setDynamic(true);
        rigid.freezeInverseInertia();
      }
      bound.settled[at] = undefined;
      bound.still[at] = 0;
    }
  }

  /*
   * Every collider but the floor's, in creation order, with its bounds at its
   * current pose.
   */
  function boxes(context: IContext): IBox[] {
    const out: IBox[] = [];
    for (const collider of context.world.colliders) {
      const owner: string | null =
        context.bound.colliders[collider.handle]?.body ?? null;
      if (owner === "floor") continue;
      out.push({ owner, rigid: collider.body, box: collider.bounds() });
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
      const rigid: AutoMovieEngineXpbdBody = bound.segments[
        bound.ids.indexOf(body.id)
      ]!.find((entry) => entry.key === segment.bone)!.value;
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
