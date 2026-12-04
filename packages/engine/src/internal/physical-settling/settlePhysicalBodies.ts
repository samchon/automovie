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
import { AutoMovieEnginePhysicalSpanPose } from "../../physics/AutoMovieEnginePhysicalSpanPose";
import { AutoMovieEnginePhysicalTracking } from "../../physics/AutoMovieEnginePhysicalTracking";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdCollider } from "../../physics/AutoMovieEngineXpbdCollider";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import type {
  IAutoMovieEnginePhysicalBinding,
} from "../../physics/IAutoMovieEnginePhysicalBinding";
import { preparePhysicalBodyWithdrawn } from "./preparePhysicalBodyWithdrawn";
import type { preparePhysicalReleaseReceiptIndex } from "../physical-contact-release/preparePhysicalReleaseReceiptIndex";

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

    /** Indexed release for a native run, when its bodies declare a policy. */
    prepareReleaseSampler?: preparePhysicalReleaseReceiptIndex.PreparePhysicalReleaseSampler;

    /*
     * The run's recovery state by body.
     */
    recovery: Record<string, IAutoMoviePhysicalRecoveryState>;

  }

  /*
   * Prepare the waking before a substep's tracking of each settled body that
   * can no longer hold because of its own input: it stops being passive, or an
   * impulse strikes it this substep. It resumes from its held pose at rest.
   */
  export function prepareWake(
    context: IContext,
  ): (step: number, substep: number, t: number) => void {
    const { input, bound }: IContext = context;
    const bodies: IWakeBody[] = input.bodies.map(
      (
        body: IAutoMoviePhysicalSimulationInput.IBody,
        at: number,
      ): IWakeBody => ({
        passive: preparePassive(context, body, at),
        struck: prepareStruck(input, body),
        rouse: prepareRouse(bound, at),
      }),
    );
    return (step: number, substep: number, t: number): void => {
      for (const [at, body] of bodies.entries())
        if (
          bound.settled[at] !== undefined &&
          (!body.passive(step, t) || (substep === 1 && body.struck[step]!))
        )
          body.rouse();
    };
  }

  /*
   * Prepare the waking once a substep has predicted every pose and before it
   * detects contacts there (`AutoMovieEngineXpbdWorld.step`), wake each settled body that an
   * unsettled body's collider bounds reach, a woken body reaching the settled
   * bodies its bounds reach in turn, as Godot wakes a sleeping island whole.
   * The test reads the predicted poses the detection reads, so a body that
   * closes on a settled one within this substep never meets it kinematic;
   * read at the substep's start, a body moving faster than its gap per
   * substep would strike an immovable wall. The woken body resumes from its
   * held pose at rest and stays there this substep, as prediction has passed.
   */
  export function prepareReach(context: IContext): () => void {
    const { bound }: IContext = context;
    const { read: boxes } = prepareBoxes(context);
    const rouses: (() => void)[] = context.input.bodies.map(
      (_: IAutoMoviePhysicalSimulationInput.IBody, at: number): (() => void) =>
        prepareRouse(bound, at),
    );
    return (): void => {
      if (!bound.settled.some((held) => held !== undefined)) return;
      const scene: IBox[] = boxes();
      const touching: [number, number][] = pairs(scene);
      const asleep: boolean[] = bound.settled.map(
        (held): boolean => held !== undefined,
      );
      const woken: boolean[] = asleep.map((): boolean => false);
      for (let changed: boolean = true; changed; ) {
        changed = false;
        for (const [i, j] of touching) {
          const a: number = scene[i]!.owner;
          const b: number = scene[j]!.owner;
          if (a === b) continue;
          for (const [sleeper, mover] of [
            [a, b],
            [b, a],
          ] as const)
            if (asleep[sleeper] === true && asleep[mover] !== true) {
              asleep[sleeper] = false;
              woken[sleeper] = true;
              changed = true;
            }
        }
      }
      for (const [at, wakes] of woken.entries()) if (wakes) rouses[at]!();
    };
  }

  /*
   * Prepare the settling after a cached step's substeps, which counts stillness
   * and settles islands.
   *
   * An island is a connected group of unsettled bodies whose collider bounds
   * overlap; a collider no body owns is a member that is never still. An
   * island is still when every member is passive and quiet. Each member of a
   * still island counts one more still frame and every other unsettled body
   * restarts, and an island whose every member has stayed still for more than
   * `settleSeconds` settles whole: its segments leave the solver at rest and
   * their poses hold from this frame.
   */
  export function prepareSettle(
    context: IContext,
  ): (step: number, t: number) => void {
    const { input, bound }: IContext = context;
    const limit: number = input.settleDuration! * input.rate;
    const { entries, read: boxes } = prepareBoxes(context);
    const colliderPlaces: Map<AutoMovieEngineXpbdBody, number[]> = new Map();
    for (const [place, { collider }] of entries.entries()) {
      const places: number[] | undefined = colliderPlaces.get(collider.body);
      if (places === undefined) colliderPlaces.set(collider.body, [place]);
      else places.push(place);
    }
    const bodies: ISettleBody[] = input.bodies.map(
      (
        body: IAutoMoviePhysicalSimulationInput.IBody,
        at: number,
      ): ISettleBody => ({
        passive: preparePassive(context, body, at),
        quiet: prepareQuiet(context, at, colliderPlaces),
      }),
    );
    return (step: number, t: number): void => {
      const current: IBox[] = boxes();
      const scene: IBox[] = current.filter(
        (entry: IBox): boolean =>
          entry.owner < 0 || bound.settled[entry.owner] === undefined,
      );

      // Union-find over the colliders: one body's colliders, and any two whose
      // bounds overlap, share an island, named by its first collider, the
      // least index whatever order the unions take.
      const firsts: number[] = bodies.map((): number => -1);
      const unions: [number, number][] = [];
      for (const [index, { owner }] of scene.entries()) {
        if (owner < 0) continue;
        if (firsts[owner]! < 0) firsts[owner] = index;
        else unions.push([firsts[owner]!, index]);
      }
      const parent: number[] = scene.map(
        (_: IBox, index: number): number => index,
      );
      for (const [i, j] of [...unions, ...pairs(scene)]) {
        const a: number = root(parent, i);
        const b: number = root(parent, j);
        if (a !== b) parent[Math.max(a, b)] = Math.min(a, b);
      }

      const quietness: boolean[] = bodies.map(
        ({ passive, quiet }: ISettleBody, at: number): boolean =>
          bound.settled[at] === undefined && passive(step, t) && quiet(current),
      );
      // Each body's island, -1 without a collider, and by island whether every
      // member is still.
      const island: number[] = bodies.map((): number => -1);
      const still: boolean[] = scene.map((): boolean => true);
      for (const [index, { owner }] of scene.entries()) {
        const name: number = root(parent, index);
        if (owner >= 0) island[owner] = name;
        still[name] = still[name]! && quietness[owner] === true;
      }

      // By island, its members' fewest still frames.
      const fewest: number[] = scene.map((): number => Infinity);
      for (const [at, name] of island.entries()) {
        if (bound.settled[at] !== undefined) continue;
        if (name < 0 || !still[name]!) {
          bound.still[at] = 0;
          continue;
        }
        const count: number = bound.still[at]! + 1;
        bound.still[at] = count;
        fewest[name] = Math.min(fewest[name]!, count);
      }
      for (const [at, name] of island.entries()) {
        if (
          name < 0 ||
          bound.settled[at] !== undefined ||
          fewest[name] === Infinity ||
          fewest[name]! <= limit
        )
          continue;
        const held: Record<string, IAutoMoviePhysicalSegmentState> =
          Object.create(null);
        for (const [segment, rigid] of bound.segments[at]!.entries()) {
          held[bound.bones[at]![segment]!] = {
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
    };
  }

  /*
   * Prepare the keeping of a completed step's open receipts between settled
   * bodies, or between one and the floor, which the solver no longer measures:
   * each stays found and repeats its last sample at this step's seconds.
   */
  export function prepareHold(
    bound: Pick<IAutoMovieEnginePhysicalBinding, "ids" | "settled">,
  ): (
    active: readonly IAutoMovieContactReceipt[],
    found: IAutoMovieContactReceipt[],
    t: number,
  ) => void {
    const bodies: Map<string, number> = new Map();
    for (const [place, id] of bound.ids.entries())
      if (!bodies.has(id)) bodies.set(id, place);
    function resting(side: IAutoMovieContactReceipt["a"]): boolean {
      return (
        side.body === "floor" ||
        bound.settled[bodies.get(side.body) ?? -1] !== undefined
      );
    }
    return (
      active: readonly IAutoMovieContactReceipt[],
      found: IAutoMovieContactReceipt[],
      t: number,
    ): void => {
      for (const receipt of active) {
        if (
          found.includes(receipt) ||
          !resting(receipt.a) ||
          !resting(receipt.b)
        )
          continue;
        found.push(receipt);
        receipt.end = t;
        // A geometric receipt measures no samples to repeat.
        const last:
          | NonNullable<IAutoMovieContactReceipt["samples"]>[number]
          | undefined = receipt.samples?.at(-1);
        if (last === undefined) continue;
        receipt.impulse = (receipt.impulse ?? 0) + last.impulse;
        receipt.samples!.push({
          ...structuredClone(last),
          start: t,
          end: t + (last.end - last.start),
        });
      }
    };
  }

  /*
   * Prepare a read frame with each settled body's segments replaced by its held
   * states, so the frames repeat them bit for bit.
   */
  export function prepareFrame(
    bound: Pick<IAutoMovieEnginePhysicalBinding, "ids" | "settled">,
  ): (read: IAutoMoviePhysicalFrame) => IAutoMoviePhysicalFrame {
    return (read: IAutoMoviePhysicalFrame): IAutoMoviePhysicalFrame => {
      for (const [at, held] of bound.settled.entries()) {
        if (held === undefined) continue;
        for (const [bone, state] of Object.entries(held))
          read.bodies[bound.ids[at]!]![bone] = structuredClone(state);
      }
      return read;
    };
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
      bound.settled[at] = structuredClone(held);
      for (const bone of Object.keys(held))
        if (!bound.dynamic[at]!.includes(bone)) bound.dynamic[at]!.push(bone);
    }
    for (const [body, count] of checkpoint.still ?? [])
      bound.still[bound.ids.indexOf(body)] = count;
  }

  /*
   * What decides one body's waking.
   */
  interface IWakeBody {
    /*
     * Whether the tracker leaves it to the solver.
     */
    passive: (step: number, t: number) => boolean;

    /*
     * Whether an authored impulse strikes it, by output step.
     */
    struck: readonly boolean[];

    /*
     * Return it to the solver.
     */
    rouse: () => void;
  }

  /*
   * What decides one body's settling.
   */
  interface ISettleBody {
    /*
     * Whether the tracker leaves it to the solver.
     */
    passive: (step: number, t: number) => boolean;

    /*
     * Whether none of its points moves, given the scene's boxes.
     */
    quiet: (scene: readonly IBox[]) => boolean;
  }

  /*
   * A collider's island, named by its first collider.
   */
  function root(parent: readonly number[], index: number): number {
    let at: number = index;
    while (parent[at] !== at) at = parent[at]!;
    return at;
  }

  /*
   * One collider's world bounds and its scene body index, -1 when the
   * binding names none.
   */
  interface IBox {
    owner: number;
    box: IAutoMoviePhysicalShapeBounds.IResult;
  }

  /*
   * Prepare a settled body's return to the solver at its held pose, at rest. The
   * previous pose follows the held one, so the substep's velocity derivation
   * reads no motion, and the inverse inertia is frozen as prediction freezes a
   * dynamic body's, which matters when the body wakes after prediction.
   */
  function prepareRouse(
    bound: IAutoMovieEnginePhysicalBinding,
    at: number,
  ): () => void {
    return (): void => {
      const held: Readonly<Record<string, IAutoMoviePhysicalSegmentState>> =
        bound.settled[at]!;
      for (const [segment, rigid] of bound.segments[at]!.entries()) {
        const state: IAutoMoviePhysicalSegmentState =
          held[bound.bones[at]![segment]!]!;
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
    };
  }

  /*
   * Prepare every collider but the floor's, in creation order, each read with
   * its bounds at its current pose.
   */
  function prepareBoxes(context: IContext): {
    entries: readonly IOwnedCollider[];
    read: () => IBox[];
  } {
    const entries: IOwnedCollider[] = context.world.colliders
      .filter(
        (collider: AutoMovieEngineXpbdCollider): boolean =>
          context.bound.colliders[collider.handle]?.body !== "floor",
      )
      .map((collider: AutoMovieEngineXpbdCollider): IOwnedCollider => ({
        owner: context.bound.owners[collider.handle] ?? -1,
        collider,
      }));
    return {
      entries,
      read: (): IBox[] =>
        entries.map(
          ({ owner, collider }: IOwnedCollider): IBox => ({
            owner,
            box: collider.bounds(),
          }),
        ),
    };
  }

  /*
   * A collider with the index of the scene body owning it, -1 when the binding
   * names none.
   */
  interface IOwnedCollider {
    owner: number;
    collider: AutoMovieEngineXpbdCollider;
  }

  /*
   * Prepare whether the tracker leaves the body to the solver alone at a step, as
   * `prepareTrackPhysicalWorld` decides it: no prepared span plays it and its
   * sampled target is fully withdrawn (`preparePhysicalBodyWithdrawn`).
   */
  function preparePassive(
    context: IContext,
    body: IAutoMoviePhysicalSimulationInput.IBody,
    at: number,
  ): (step: number, t: number) => boolean {
    if (body.mode.kind === "kinematic") return (): boolean => false;
    const withdrawn: (
      target: IAutoMoviePhysicalSimulationInput.ITarget,
    ) => boolean = preparePhysicalBodyWithdrawn(body, at, context.bound);
    const sampleTarget: ReturnType<typeof AutoMovieEnginePhysicalTracking.prepareSampleTarget> =
      context.prepareReleaseSampler?.(body.id) ??
      AutoMovieEnginePhysicalTracking.prepareSampleTarget(body);
    const play = AutoMovieEnginePhysicalSpanPose.preparePlay(
      context.bound,
      body,
    );
    return (step: number, t: number): boolean => {
      if (play(context.recovery[body.id], t) !== undefined) return false;
      const before: boolean = context.bound.contactReleased[at] === true;
      const { target, released } = sampleTarget(
        body.targets[step]!,
        context.contacts,
        t,
        before,
      );
      if (released && !before) {
        context.bound.contactReleased[at] = true;
        context.bound.contactReleaseOrder.push(at);
      }
      return withdrawn(target);
    };
  }

  /*
   * Whether an authored nonzero impulse strikes the body, by output step.
   */
  function prepareStruck(
    input: IAutoMoviePhysicalSimulationInput.IInput,
    body: IAutoMoviePhysicalSimulationInput.IBody,
  ): boolean[] {
    const steps: number[] = input.impulses
      .filter(
        (impulse: (typeof input.impulses)[number]): boolean =>
          impulse.body === body.id &&
          AutoMovieEngineVector3.length(impulse.impulse) > 0,
      )
      .map((impulse: (typeof input.impulses)[number]): number => impulse.step);
    return body.targets.map(
      (_: IAutoMoviePhysicalSimulationInput.ITarget, step: number): boolean =>
        steps.includes(step),
    );
  }

  /*
   * Prepare whether no point of any of the body's segments moves the contact
   * tolerance in one cached interval. `(|v| + |w| r) / rate`, with `r` the
   * farthest corner of the segment's collider bounds from its centre of mass,
   * bounds every point's travel: `|v + w x p| <= |v| + |w| |p|`.
   */
  function prepareQuiet(
    context: IContext,
    at: number,
    colliderPlaces: ReadonlyMap<AutoMovieEngineXpbdBody, readonly number[]>,
  ): (scene: readonly IBox[]) => boolean {
    const { input, bound }: IContext = context;
    const limit: number = input.contactTolerance! * input.rate;
    const segments = bound.segments[at]!.map((rigid) => ({
      rigid,
      places: colliderPlaces.get(rigid) ?? [],
    }));
    return (scene: readonly IBox[]): boolean => {
      for (const { rigid, places } of segments) {
        const centre: IAutoMovieVector3 = rigid.worldCom();
        let reach: number = 0;
        for (const place of places) {
          const entry: IBox = scene[place]!;
          if (entry.owner >= 0 && bound.settled[entry.owner] !== undefined)
            continue;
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
    };
  }

  /*
   * The pairs of boxes that overlap, touching included, each as its two
   * indices in ascending order, by sort and sweep on the boxes' minimum x
   * (ties by index), as the contact broadphase finds its pairs
   * (`readXpbdContactCandidates`). The work grows with the boxes and the pairs
   * found, and the result depends only on the boxes.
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
