import {
  AutoMovieEngineMotionChain,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionChain,
  IAutoMovieMotionChainFabrik,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanClearance,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanModifier,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanVariation,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionHumanChain } from "../compose/internal/motionHumanChain";
import { motionHumanChannel } from "../compose/internal/motionHumanChannel";
import { motionHumanClearanceSubjects } from "../compose/internal/motionHumanClearanceSubjects";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { HumanArmSwing } from "../posture/internal/HumanArmSwing";
import { HumanBoneGroups } from "../posture/internal/HumanBoneGroups";
import { HumanColliders } from "../posture/internal/HumanColliders";
import { poseBones } from "../posture/internal/poseBones";
import { resolveHumanPosture } from "../posture/internal/resolveHumanPosture";
import { AutoMovieMotionHumanAuthoring } from "./AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanDefaults } from "./AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanVariation } from "./AutoMovieMotionHumanVariation";
import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";

/**
 * Clearance between body parts and what they must not pass through: signed
 * distances on a posture, each against the part's own collider (exact convex
 * distance, Gilbert, Johnson and Keerthi 1988), and a margin kept over a
 * window by the least change of the parts' free joints.
 */
export namespace AutoMovieMotionHumanClearance {
  /**
   * Signed distances between named parts and subjects on a posture; negative
   * inside.
   *
   * A part is every collider segment its bone carries on the performer's own
   * body, posed by the posture. A subject's colliders are read at the second:
   * the performer's own bones on the same posture (the part's own bone left
   * out); another performer's body as the performance places it; a prop's
   * shapes at its frame there; the scene's obstacles as prisms of their
   * footprints between their bottom and top, placed where a moving one is. Each
   * distance is the least exact convex distance over every pair of the part's
   * and the subject's shapes (`AutoMovieEnginePhysics.physicalShapePairDistance`),
   * so a part inside a subject reads how deep it lies. The distances are listed
   * part by part, each part's subjects in the order given.
   *
   * Refuses with `parameter` (axis `parts`) for a part whose bone carries no
   * collider, and with `participant` (axis `subjects`) for an entity with no
   * colliders the performance can place.
   *
   * @param context The occurrence's context.
   * @param props The parts, the subjects, the posture and the second.
   * @returns One distance per part and subject, metres.
   */
  export function query(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanClearance.IQuery,
  ): readonly IAutoMovieMotionHumanClearance.IDistance[] {
    const own: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
      HumanColliders.placed(
        context.body,
        poseBones(
          context.body,
          resolveHumanPosture(context.body, props.posture),
          undefined,
          HumanColliders.bones(context.body),
        ),
      );
    const film: number = context.start + props.seconds;
    const subjects: readonly (readonly IAutoMovieMotionHumanColliders.IFramed[])[] =
      props.subjects.map(
        (
          subject: IAutoMovieMotionHumanClearance.ISubject,
        ): readonly IAutoMovieMotionHumanColliders.IFramed[] =>
          subject.type === "own"
            ? []
            : motionHumanClearanceSubjects.framed(context, subject, film),
      );
    const distances: IAutoMovieMotionHumanClearance.IDistance[] = [];
    for (const part of props.parts) {
      const segments: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
        own.filter(
          (placed: IAutoMovieMotionHumanColliders.IPlaced): boolean =>
            placed.bone === part,
        );
      if (segments.length === 0)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "parts",
          value: part,
          reason: `the ${part} carries no collider on this body, so it has no distance to measure`,
          fix: "name a bone that carries a collider segment",
        });
      props.subjects.forEach(
        (subject: IAutoMovieMotionHumanClearance.ISubject, i: number): void => {
          const bones: readonly AutoMovieHumanoidBone[] =
            subject.type === "own" ? subject.bones : [];
          const others: readonly IAutoMovieMotionHumanColliders.IFramed[] =
            subject.type === "own"
              ? own.filter(
                  (placed: IAutoMovieMotionHumanColliders.IPlaced): boolean =>
                    placed.bone !== part && bones.includes(placed.bone),
                )
              : subjects[i]!;
          distances.push({
            part,
            subject,
            distance: least(segments, others),
          });
        },
      );
    }
    return distances;
  }

  /**
   * Parts kept at least a margin from subjects over a window: a `clear`-stage
   * modifier moving only the parts' free joints, by the least change that
   * restores the margin (`clearance.margin`, or `clearance.partner` for a
   * performer).
   *
   * A part's free joints are its bone's chain from the spine (the trunk, the
   * neck, the head, a shoulder) or from the hip joint (a leg): the hips go
   * with the root, which the act places. At every second of the window the
   * parts are measured as `query` measures them on the posture so far. While a
   * part lies nearer a subject than its margin, the most broken pair is
   * restored: the part's collider centre is carried along the distance's
   * gradient (the direction that opens the gap fastest, read by central
   * differences of a rigid shift) by the margin's shortfall, and the chain
   * reaches that point from the posture so far under every joint's range
   * (`AutoMovieEngineMotionChain.reach`, FABRIK, Aristidou and Lasenby 2011),
   * so the joints turn as little as the reach needs. Each restoration is
   * measured again, up to `ROUNDS` times. A posture already clear is left as
   * it is, so the modifier moves a part only where a margin needs restoring.
   *
   * A measured range in metres sets the minimum at the performer's proficiency.
   * The seed can choose a larger target, recorded in `variations`. First the
   * free joints restore every subject's minimum. If they cannot also reach the
   * larger target, they keep the first posture. The seed cannot lower the
   * minimum or cause a refusal.
   *
   * The modifier declares the channels its chains write (`trunk` for the
   * spine, `head` for the neck and the head, a leg for its thigh and below),
   * and each second resolves and poses only the bones it measures and moves,
   * so its cost grows with the kept parts, not with the body.
   *
   * An arm is not kept clear here: a modifier after the arm's plan could not
   * reach the planned trajectory, so the arm and the prop it holds keep their
   * clearance through the planner, by `AutoMovieMotionHumanReach.arm`'s
   * `keep`.
   *
   * Refuses with `parameter` (axis `parts`) for an arm's bone or a bone with
   * no free chain (the hips) or no collider; with `participant` (axis
   * `subjects`) as `query` does; and with `reach` (axis `parts`) at a second
   * where no pose within the joint ranges keeps the margin, or where only
   * moving a leg held by its goal (a planted or placed foot) would, which
   * would break the act's contact.
   *
   * @param context The occurrence's context.
   * @param props The phases, the parts, the subjects, the margin and the window.
   * @returns The part.
   */
  export function keep<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanClearance.IKeep<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    const arm: AutoMovieHumanoidBone | undefined = props.parts.find(
      (part: AutoMovieHumanoidBone): boolean => HumanBoneGroups.ARMS.has(part),
    );
    if (arm !== undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "parts",
        value: arm,
        reason: `the ${arm} moves on the arm planner's trajectory, which a clearance modifier after it cannot reach`,
        fix: "keep the arm clear through `Reach.arm`'s `keep`",
      });
    const carriers: ReadonlySet<AutoMovieHumanoidBone> = HumanColliders.bones(
      context.body,
    );
    const chains: IKeptChain[] = props.parts.map(
      (part: AutoMovieHumanoidBone): IKeptChain => {
        if (!carriers.has(part))
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: "parts",
            value: part,
            reason: `the ${part} carries no collider on this body, so it has no distance to keep`,
            fix: "name a bone that carries a collider segment",
          });
        const side: AutoMovieHumanSide | undefined = part.startsWith("left")
          ? "left"
          : part.startsWith("right")
            ? "right"
            : undefined;
        const leg: AutoMovieHumanoidBone[] | null =
          side === undefined
            ? null
            : motionHumanChain.between(context.body, `${side}UpperLeg`, part);
        const bones: AutoMovieHumanoidBone[] | null =
          leg ?? motionHumanChain.between(context.body, "spine", part);
        if (bones === null)
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: "parts",
            value: part,
            reason: `the ${part} moves with the root, so no joint of its own keeps it clear`,
            fix: "place the root clear of the subject in the act, or keep a bone above the hips",
          });
        return {
          part,
          prepared: motionHumanChain.prepare(context.body, bones),
          limb: leg === null ? undefined : `${side!}Leg`,
        };
      },
    );
    // The bones measured each second: the parts and the own bones they keep
    // clear of. The bones posed: those, and every chain with its parent.
    const measured: ReadonlySet<AutoMovieHumanoidBone> =
      new Set<AutoMovieHumanoidBone>([
        ...props.parts,
        ...props.subjects.flatMap(
          (
            subject: IAutoMovieMotionHumanClearance.ISubject,
          ): readonly AutoMovieHumanoidBone[] =>
            subject.type === "own" ? subject.bones : [],
        ),
      ]);
    const scope: IKeptScope = {
      requested: new Set<AutoMovieHumanoidBone>([
        ...measured,
        ...chains.flatMap(
          (chain: IKeptChain): AutoMovieHumanoidBone[] => [
            ...chain.prepared.requested,
          ],
        ),
      ]),
      place: HumanColliders.preparePlaced(context.body, measured),
    };
    const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
    function margin(key: IAutoMovieMotionHumanDefault.Key): number {
      const numbered: IAutoMovieMotionHumanDefault.INumbered =
        AutoMovieMotionHumanDefaults.number(context, { key });
      uses.push(numbered.use);
      return numbered.value;
    }
    const general: number | undefined =
      props.margin === undefined &&
      props.subjects.some(
        (subject: IAutoMovieMotionHumanClearance.ISubject): boolean =>
          subject.type !== "performer",
      )
        ? margin("clearance.margin")
        : undefined;
    const partner: number | undefined =
      props.margin === undefined &&
      props.subjects.some(
        (subject: IAutoMovieMotionHumanClearance.ISubject): boolean =>
          subject.type === "performer",
      )
        ? margin("clearance.partner")
        : undefined;
    // The nominal value sets the minimum. A draw can only ask for extra room.
    const variations: IAutoMovieMotionHumanVariation.IUse[] = [];
    const stated: IKeptMargin | undefined =
      props.margin === undefined
        ? undefined
        : typeof props.margin === "number"
          ? { preferred: props.margin, minimum: props.margin }
          : ((range: IAutoMovieMotionHumanVariation.IRange): IKeptMargin => {
              const drawn: IAutoMovieMotionHumanVariation.IQuantified =
                AutoMovieMotionHumanVariation.quantity(context, { range });
              const { scatter: _scatter, ...still } = range;
              const minimum: number = AutoMovieMotionHumanVariation.quantity(
                context,
                { range: still },
              ).value;
              const preferred: number = Math.max(minimum, drawn.value);
              variations.push({ ...drawn.use, value: preferred });
              return { preferred, minimum };
            })(props.margin);
    const margins: readonly IKeptMargin[] = props.subjects.map(
      (subject: IAutoMovieMotionHumanClearance.ISubject): IKeptMargin => {
        if (stated !== undefined) return stated;
        const value: number = subject.type === "performer" ? partner! : general!;
        return { preferred: value, minimum: value };
      },
    );
    const minimum: readonly number[] = margins.map(
      (target: IKeptMargin): number => target.minimum,
    );
    const preferred: readonly number[] | undefined = margins.some(
      (target: IKeptMargin): boolean => target.preferred > target.minimum,
    )
      ? margins.map((target: IKeptMargin): number => target.preferred)
      : undefined;
    const modifier: IAutoMovieMotionHumanModifier = {
      name: `clearance.keep ${props.parts.join(" ")}`,
      stage: "clear",
      channels: [
        ...new Set<AutoMovieMotionHumanChannel>(
          chains.flatMap(
            (chain: IKeptChain): AutoMovieMotionHumanChannel[] =>
              chain.prepared.bones.map(motionHumanChannel),
          ),
        ),
      ],
      influence: {
        from: props.phases.at(props.from),
        to: props.phases.at(props.to),
        rise: 0,
        fall: 0,
        peak: 1,
      },
      write: (
        write: IAutoMovieMotionHumanModifier.IWrite,
      ): IAutoMovieMotionHumanPosture =>
        kept(
          context,
          props.subjects,
          minimum,
          preferred,
          chains,
          scope,
          write.posture,
          write.seconds,
        ),
    };
    return AutoMovieMotionHumanAuthoring.part({
      modifiers: [modifier],
      defaults: uses,
      ...(variations.length === 0 ? {} : { variations }),
    });
  }

  /**
   * Let hanging arms out clear of the thighs over a window: a gliding, riding
   * or climbing body's arms, written by joint angles with no hand goal, would
   * otherwise lay their fingers into the thighs the legs bring under them.
   *
   * Use it for arms that hang or swing by joint angles. An arm with a hand
   * goal keeps clear through `AutoMovieMotionHumanReach.arm`'s `keep`; the
   * trunk, head and legs through `keep`.
   *
   * Result: a part with one `clear`-stage modifier on the named arms' channels
   * over `[from, to]`. At each second each arm takes the least added shoulder
   * abduction, up to the `clearance.armSwing` default (40°), at which its room
   * beside the thigh is at least its room in the quiet stance. An arm that
   * hangs no deeper than in the quiet stance is left as written. No event; it
   * reports the `clearance.armSwing` default it read. Skill and seed change
   * nothing.
   *
   * Source: the least abduction is found by bisection on the thigh clearance
   * the take's tangle audit measures.
   *
   * @param context The occurrence's context.
   * @param props The phases, the arms and the window.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `to` when the window
   *   does not close after it opens (fix: order the instants).
   * @todo Not implemented: an override of `clearance.armSwing` throws until
   *   its body lands; without one the call works.
   */
  export function arms<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanClearance.IArms<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    const from: number = props.phases.at(props.from);
    const to: number = props.phases.at(props.to);
    if (to <= from)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "to",
        value: to,
        reason: `the window ends at ${to.toFixed(3)} s, not after it opens at ${from.toFixed(3)} s`,
        fix: "end the window at an instant after it opens",
      });
    const sides: readonly AutoMovieHumanSide[] = props.sides ?? BOTH;
    const span: IAutoMovieMotionHumanDefault.INumbered =
      AutoMovieMotionHumanDefaults.number(context, { key: "clearance.armSwing" });
    if (span.value !== HumanArmSwing.SPAN)
      return pendingAuthoringMember(
        "AutoMovieMotionHumanClearance.arms clearance.armSwing override",
        "human-primitives",
        [context, props],
      );
    return AutoMovieMotionHumanAuthoring.part({
      defaults: [span.use],
      modifiers: [
        {
          name: `clearance.arms ${sides.join(" ")}`,
          stage: "clear",
          channels: sides.map(
            (side: AutoMovieHumanSide): AutoMovieMotionHumanChannel =>
              side === "left" ? "leftArm" : "rightArm",
          ),
          influence: { from, to, rise: 0, fall: 0, peak: 1 },
          write: (
            write: IAutoMovieMotionHumanModifier.IWrite,
          ): IAutoMovieMotionHumanPosture =>
            HumanArmSwing(context.body, write.posture, sides),
        },
      ],
    });
  }

  /**
   * The most restorations `keep` tries for each target at one second. A
   * minimum still broken after these attempts is refused.
   */
  export const ROUNDS: number = 8;
}

/*
 * Both arms, the arms `arms` lets out when none are named.
 */
const BOTH: readonly AutoMovieHumanSide[] = ["left", "right"];

/*
 * A kept part: its bone, its chain of free joints and, for a leg, the limb
 * whose goal holds it.
 */
interface IKeptChain {
  part: AutoMovieHumanoidBone;
  prepared: motionHumanChain.IPrepared;
  limb: AutoMovieHumanLimb | undefined;
}

/*
 * The preferred and minimum distances to a subject, metres.
 */
interface IKeptMargin {
  preferred: number;
  minimum: number;
}

interface IRestored {
  success: true;
  posture: IAutoMovieMotionHumanPosture;
}

interface IStopped {
  success: false;
  part: AutoMovieHumanoidBone;
  short: number;
  reason: "held" | "gradient" | "budget";
}

/*
 * What `keep` reads each second, prepared once: the bones it resolves and
 * poses, and the placer of the measured bones' colliders.
 */
interface IKeptScope {
  requested: ReadonlySet<AutoMovieHumanoidBone>;
  place: ReturnType<typeof HumanColliders.preparePlaced>;
}

/*
 * The FABRIK budget a restoration reaches by: the engine's aim budget and its
 * two-link tolerance, as the head's reach takes them.
 */
const KEEP_SOLVER: IAutoMovieMotionChainFabrik = {
  type: "fabrik",
  iterations: AutoMovieEngineMotionChain.AIM_ITERATIONS,
  tolerance: AutoMovieEngineMotionChain.REACH_TOLERANCE,
};

/*
 * The shift a distance's gradient is read over, metres: a tenth of a
 * millimetre, small beside any collider and far above rounding.
 */
const SHIFT: number = 1e-4;

/*
 * The parts of a posture kept clear at a second (`keep`).
 */
function kept(
  context: IAutoMovieMotionHumanActionContext,
  subjects: readonly IAutoMovieMotionHumanClearance.ISubject[],
  minimum: readonly number[],
  preferred: readonly number[] | undefined,
  chains: readonly IKeptChain[],
  scope: IKeptScope,
  posture: IAutoMovieMotionHumanPosture,
  seconds: number,
): IAutoMovieMotionHumanPosture {
  const film: number = context.start + seconds;
  // Another entity's colliders do not move with this posture: read once.
  const others: readonly (readonly IAutoMovieMotionHumanColliders.IFramed[] | null)[] =
    subjects.map(
      (
        subject: IAutoMovieMotionHumanClearance.ISubject,
      ): readonly IAutoMovieMotionHumanColliders.IFramed[] | null =>
        subject.type === "own"
          ? null
          : motionHumanClearanceSubjects.framed(context, subject, film),
    );
  const safe: IRestored | IStopped = restore(
    context.body,
    subjects,
    others,
    minimum,
    chains,
    scope,
    posture,
  );
  if (!safe.success) {
    const short: string = (1000 * safe.short).toFixed(1);
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "parts",
      value: safe.part,
      reason: `at ${seconds.toFixed(3)} s the ${safe.part} is ${short} mm inside its minimum clearance. ${
        safe.reason === "held"
          ? "A goal holds the leg in place."
          : safe.reason === "gradient"
            ? "The part has no separating direction at that posture."
            : "The correction budget was spent within the joint ranges."
      }`,
      fix: "place the body or the subject farther apart in the act, or narrow the margin",
    });
  }
  if (preferred === undefined) return safe.posture;
  const extra: IRestored | IStopped = restore(
    context.body,
    subjects,
    others,
    preferred,
    chains,
    scope,
    safe.posture,
  );
  return extra.success ? extra.posture : safe.posture;
}

/*
 * Restore every pair to the given margin. An unresolved pair is returned to
 * the caller, which accepts an optional target only after every pair clears.
 */
function restore(
  body: IAutoMovieMotionHumanActionContext["body"],
  subjects: readonly IAutoMovieMotionHumanClearance.ISubject[],
  others: readonly (readonly IAutoMovieMotionHumanColliders.IFramed[] | null)[],
  margins: readonly number[],
  chains: readonly IKeptChain[],
  scope: IKeptScope,
  posture: IAutoMovieMotionHumanPosture,
): IRestored | IStopped {
  let now: IAutoMovieMotionHumanPosture = posture;
  for (let round: number = 0; ; ++round) {
    // Only the bones measured and moved are fitted and posed.
    const own: readonly IAutoMovieMotionHumanColliders.IPlaced[] = scope.place(
      poseBones(
        body,
        resolveHumanPosture.seeded(
          body,
          now,
          undefined,
          {},
          undefined,
          scope.requested,
        ).pose,
        undefined,
        scope.requested,
      ),
    );
    let worst:
      | {
          chain: IKeptChain;
          segments: readonly IAutoMovieMotionHumanColliders.IPlaced[];
          against: readonly IAutoMovieMotionHumanColliders.IFramed[];
          short: number;
        }
      | undefined;
    for (const chain of chains) {
      const segments: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
        own.filter(
          (placed: IAutoMovieMotionHumanColliders.IPlaced): boolean =>
            placed.bone === chain.part,
        );
      for (let j: number = 0; j < subjects.length; ++j) {
        const subject: IAutoMovieMotionHumanClearance.ISubject = subjects[j]!;
        const against: readonly IAutoMovieMotionHumanColliders.IFramed[] =
          others[j] ??
          own.filter(
            (placed: IAutoMovieMotionHumanColliders.IPlaced): boolean =>
              subject.type === "own" &&
              placed.bone !== chain.part &&
              subject.bones.includes(placed.bone),
          );
        const distance: number = least(segments, against);
        const short: number = margins[j]! - distance;
        if (short > SHIFT && (worst === undefined || short > worst.short))
          worst = {
            chain,
            segments,
            against,
            short,
          };
      }
    }
    if (worst === undefined) return { success: true, posture: now };
    const held: boolean =
      worst.chain.limb !== undefined &&
      now.limbs[worst.chain.limb] !== undefined;
    if (round >= AutoMovieMotionHumanClearance.ROUNDS || held)
      return {
        success: false,
        part: worst.chain.part,
        short: worst.short,
        reason: held ? "held" : "budget",
      };
    // The direction that opens the gap fastest: the distance's gradient under
    // a rigid shift of the part, by central differences.
    const shifted = (axis: IAutoMovieVector3, sign: number): number =>
      least(
        worst!.segments.map(
          (placed: IAutoMovieMotionHumanColliders.IPlaced): IAutoMovieMotionHumanColliders.IPlaced => ({
            ...placed,
            pose: {
              ...placed.pose,
              position: AutoMovieEngineVector3.add(
                placed.pose.position,
                AutoMovieEngineVector3.scale(axis, sign * SHIFT),
              ),
            },
          }),
        ),
        worst!.against,
      );
    const gradient: IAutoMovieVector3 = {
      x: shifted(X, 1) - shifted(X, -1),
      y: shifted(Y, 1) - shifted(Y, -1),
      z: shifted(Z, 1) - shifted(Z, -1),
    };
    if (AutoMovieEngineVector3.length(gradient) === 0)
      return {
        success: false,
        part: worst.chain.part,
        short: worst.short,
        reason: "gradient",
      };
    const away: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(gradient);
    const placed: motionHumanChain.IPlaced = motionHumanChain.place(
      body,
      worst.chain.prepared,
      now,
    );
    const tip: IAutoMovieRigidTransform = placed.frames[placed.frames.length - 1]!;
    const centre: IAutoMovieVector3 = worst.segments[0]!.pose.position;
    const reached: IAutoMovieMotionChain.IReachResult = AutoMovieEngineMotionChain.reach({
      chain: worst.chain.prepared.links,
      base: placed.base,
      parent: placed.parent,
      point: AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(tip.rotation),
        AutoMovieEngineVector3.subtract(centre, tip.position),
      ),
      target: AutoMovieEngineVector3.add(
        centre,
        AutoMovieEngineVector3.scale(away, worst.short + SHIFT),
      ),
      solver: KEEP_SOLVER,
    });
    now = motionHumanChain.write(
      body,
      worst.chain.prepared,
      now,
      placed,
      reached.rotations,
    );
  }
}

const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/*
 * The least signed distance between two sets of framed shapes, metres;
 * Infinity when either holds none.
 */
function least(
  a: readonly IAutoMovieMotionHumanColliders.IFramed[],
  b: readonly IAutoMovieMotionHumanColliders.IFramed[],
): number {
  let best: number = Infinity;
  for (const p of a)
    for (const shape of p.shapes)
      for (const q of b)
        for (const other of q.shapes)
          best = Math.min(
            best,
            AutoMovieEnginePhysics.physicalShapePairDistance(
              p.pose,
              shape,
              q.pose,
              other,
            ),
          );
  return best;
}
