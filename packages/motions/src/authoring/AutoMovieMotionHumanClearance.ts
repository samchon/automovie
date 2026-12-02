import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionChain,
  type AutoMovieEngineMotionKeyCurve,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionChain,
  IAutoMovieMotionChainFabrik,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanClearance,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanVariation,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { HUMAN_BONES_ARMS } from "../posture/internal/HUMAN_BONES_ARMS";
import { preparePoseBones } from "../posture/internal/preparePoseBones";
import type { IPrepareHumanAdaptiveKnotsKnots } from "../posture/internal/IPrepareHumanAdaptiveKnotsKnots";
import { prepareHumanAdaptiveKnots } from "../posture/internal/prepareHumanAdaptiveKnots";
import { humanSampledKnotLimit } from "../posture/internal/humanSampledKnotLimit";
import { prepareResolveHumanPosture } from "../posture/internal/resolveHumanPosture";
import { AutoMovieMotionHumanDefaults } from "./AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanVariation } from "./AutoMovieMotionHumanVariation";
import type { IHumanChainPrepared } from "../compose/internal/IHumanChainPrepared";
import type { IHumanChainPlaced } from "../compose/internal/IHumanChainPlaced";
import { humanChainBetween } from "../compose/internal/humanChainBetween";
import { prepareHumanChainPlace } from "../compose/internal/humanChainPlace";
import { prepareHumanChainWrite } from "../compose/internal/humanChainWrite";
import { prepareHumanChain } from "../compose/internal/prepareHumanChain";
import { prepareHumanClearanceSubjectsFramed } from "../compose/internal/humanClearanceSubjectsFramed";
import { HUMAN_ARM_TRAJECTORY_STEP } from "../compose/internal/HUMAN_ARM_TRAJECTORY_STEP";
import { prepareHumanJointTrack } from "../compose/prepared/prepareHumanJointTrack";
import { prepareHumanPart } from "../compose/prepared/prepareHumanPart";

import { prepareHumanCollidersPlaced } from "../posture/internal/prepareHumanCollidersPlaced";
import type { IHumanColliderPlacementPlaced } from "../posture/internal/IHumanColliderPlacementPlaced";

/**
 * Clearance between body parts and what they must not pass through: signed
 * distances on a posture, each against the part's own collider (exact convex
 * distance, Gilbert, Johnson and Keerthi 1988), and a margin kept over a
 * window by the least change of the parts' free joints.
 */
export namespace AutoMovieMotionHumanClearance {
  /**
   * Signed distances between named parts and subjects, read on a posture;
   * negative inside.
   *
   * A part is every collider segment its bone carries on the performer's own
   * body, posed by the posture. A subject's colliders are read at the second:
   * the performer's own bones on the same posture (the part's own bone left
   * out); another performer's body as the performance places it; a prop's
   * shapes at its frame there; the scene's obstacles as prisms of their
   * footprints between their bottom and top, placed where a moving one is. Each
   * distance is the least exact convex distance over every pair of the part's
   * and the subject's shapes (`AutoMovieEnginePhysics.preparePhysicalShapePairDistance`),
   * so a part inside a subject reads how deep it lies. The distances are listed
   * part by part, each part's subjects in the order given.
   *
   * Refuses with `parameter` (axis `parts`) for a part whose bone carries no
   * collider, and with `participant` (axis `subjects`) for an entity with no
   * colliders the performance can place.
   *
   * @param context The occurrence's context.
   * @param props The parts and the subjects.
   * @returns The reader, of a posture and its second, seconds of the action: one
   *   distance per part and subject, metres.
   */
  export function prepareQuery(
    context: IAutoMovieMotionHumanActionContext,
    props: Pick<IAutoMovieMotionHumanClearance.IQuery, "parts" | "subjects">,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ) => readonly IAutoMovieMotionHumanClearance.IDistance[] {
    const carriers: readonly AutoMovieHumanoidBone[] =
      context.body.colliders.bones;
    const parts: IMeasuredPart[] = props.parts.map((part) =>
      prepareMeasuredPart(context, part, props.subjects),
    );
    const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(
      context.body,
      carriers,
    );
    const resolve: ReturnType<typeof prepareResolveHumanPosture> =
      prepareResolveHumanPosture(context.body);
    const framed: readonly (
      | ((t: number) => readonly IAutoMovieMotionHumanColliders.IFramed[])
      | undefined
    )[] = props.subjects.map(
      (
        subject: IAutoMovieMotionHumanClearance.ISubject,
      ):
        | ((t: number) => readonly IAutoMovieMotionHumanColliders.IFramed[])
        | undefined =>
        subject.type === "own"
          ? undefined
          : prepareHumanClearanceSubjectsFramed(context, subject),
    );
    return (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
    ): readonly IAutoMovieMotionHumanClearance.IDistance[] => {
      const bones: IAutoMovieResolvedBones = posed(resolve(posture).pose);
      const film: number = context.offset + t;
      const subjects: readonly (readonly IAutoMovieMotionHumanColliders.IFramed[])[] =
        framed.map(
          (
            frame:
              | ((t: number) => readonly IAutoMovieMotionHumanColliders.IFramed[])
              | undefined,
          ): readonly IAutoMovieMotionHumanColliders.IFramed[] =>
            frame === undefined ? [] : frame(film),
        );
      return parts.flatMap(
        (measured: IMeasuredPart): IAutoMovieMotionHumanClearance.IDistance[] => {
          const segments: readonly IHumanColliderPlacementPlaced<
            readonly (IAgainst | undefined)[]
          >[] = measured.segments(bones);
          if (segments.length === 0)
            throw new AutoMovieMotionHumanRefusal({
              kind: "parameter",
              axis: "parts",
              value: measured.part,
              reason: `the ${measured.part} carries no collider on this body, so it has no distance to measure`,
              fix: "name a bone that carries a collider segment",
            });
          return props.subjects.map(
            (
              subject: IAutoMovieMotionHumanClearance.ISubject,
              i: number,
            ): IAutoMovieMotionHumanClearance.IDistance => ({
              part: measured.part,
              subject,
              distance: least(
                segments,
                measured.own[i]?.(bones) ?? subjects[i]!,
                measured.own[i] === undefined ? undefined : i,
              ),
            }),
          );
        },
      );
    };
  }

  /**
   * Parts kept at least a margin from subjects over a window: joint tracks on
   * the parts' free joints, keyed where the least change that restores the
   * margin (`clearance.margin`, or `clearance.partner` for a performer) was
   * solved.
   *
   * A part's free joints are its bone's chain from the spine (the trunk, the
   * neck, the head, a shoulder) or from the hip joint (a leg): the hips go
   * with the root, which the act places. The restoration is solved only at
   * keys, on the posture the act was entered in: AutoKnots (Vitenti et al.
   * 2024) places them, from the window's ends, wherever the joints' path
   * between keys would miss the solved one by more than the angle refinement
   * (`AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE`). At each key the parts
   * are measured as `prepareQuery` measures them. While a
   * part lies nearer a subject than its margin, the most broken pair is
   * restored: the part's collider centre is carried along the distance's
   * gradient (the direction that opens the gap fastest, read by central
   * differences of a rigid shift) by the margin's shortfall, and the chain
   * reaches that point from the posture so far under every joint's range
   * (`AutoMovieEngineMotionChain.prepareReach`, FABRIK, Aristidou and Lasenby 2011),
   * so the joints turn as little as the reach needs. Each restoration is
   * measured again, up to `ROUNDS` times. A posture already clear is left as
   * it is, so a part moves only where a margin needs restoring. The keyed
   * angles replace those beneath over the window.
   *
   * A measured range in metres sets the minimum at the performer's proficiency.
   * The seed can choose a larger target, recorded in `variations`. First the
   * free joints restore every subject's minimum. If they cannot also reach the
   * larger target, they keep the first posture. The seed cannot lower the
   * minimum or cause a refusal.
   *
   * Each key resolves and poses only the bones it measures and moves, so its
   * cost grows with the kept parts, not with the body.
   *
   * An arm is not kept clear here: the arm's plan owns its trajectory, so the
   * arm and the prop it holds keep their
   * clearance through the planner, by `AutoMovieMotionHumanReach.arm`'s
   * `keep`.
   *
   * Refuses with `parameter` (axis `parts`) for an arm's bone or a bone with
   * no free chain (the hips) or no collider; with `participant` (axis
   * `subjects`) as `prepareQuery` does; and with `reach` (axis `parts`) at a second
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
  ): IAutoMovieMotionHumanPreparedPart {
    const arm: AutoMovieHumanoidBone | undefined = props.parts.find(
      (part: AutoMovieHumanoidBone): boolean => HUMAN_BONES_ARMS.includes(part),
    );
    if (arm !== undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "parts",
        value: arm,
        reason: `the ${arm} moves on the arm planner's trajectory, which a clearance modifier after it cannot reach`,
        fix: "keep the arm clear through `Reach.arm`'s `keep`",
      });
    const carriers: readonly AutoMovieHumanoidBone[] =
      context.body.colliders.bones;
    const chains: IKeptChain[] = props.parts.map(
      (part: AutoMovieHumanoidBone): IKeptChain => {
        if (!carriers.includes(part))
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
            : humanChainBetween(context.body, `${side}UpperLeg`, part);
        const bones: AutoMovieHumanoidBone[] | null =
          leg ?? humanChainBetween(context.body, "spine", part);
        if (bones === null)
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: "parts",
            value: part,
            reason: `the ${part} moves with the root, so no joint of its own keeps it clear`,
            fix: "place the root clear of the subject in the act, or keep a bone above the hips",
          });
        const prepared: IHumanChainPrepared = prepareHumanChain(
          context.body,
          bones,
        );
        return {
          ...prepareMeasuredPart(context, part, props.subjects),
          prepared,
          place: prepareHumanChainPlace(context.body, prepared),
          write: prepareHumanChainWrite(context.body, prepared),
          held:
            leg === null
              ? (): boolean => false
              : side === "left"
                ? (posture: IAutoMovieMotionHumanPosture): boolean =>
                    posture.limbs.leftLeg !== undefined
                : (posture: IAutoMovieMotionHumanPosture): boolean =>
                    posture.limbs.rightLeg !== undefined,
        };
      },
    );
    // The bones measured each second: the parts and the own bones they keep
    // clear of. The bones posed: those, and every chain with its parent.
    const measured: readonly AutoMovieHumanoidBone[] = [
      ...props.parts,
      ...props.subjects.flatMap(
        (
          subject: IAutoMovieMotionHumanClearance.ISubject,
        ): readonly AutoMovieHumanoidBone[] =>
          subject.type === "own" ? subject.bones : [],
      ),
    ];
    const requested: readonly AutoMovieHumanoidBone[] = [
      ...measured,
      ...chains.flatMap((chain: IKeptChain): AutoMovieHumanoidBone[] => [
        ...chain.prepared.requested,
      ]),
    ];
    const general: IAutoMovieMotionHumanDefault.INumbered | undefined =
      props.margin === undefined &&
      props.subjects.some(
        (subject: IAutoMovieMotionHumanClearance.ISubject): boolean =>
          subject.type !== "performer",
      )
        ? AutoMovieMotionHumanDefaults.number(context, {
            key: "clearance.margin",
          })
        : undefined;
    const partner: IAutoMovieMotionHumanDefault.INumbered | undefined =
      props.margin === undefined &&
      props.subjects.some(
        (subject: IAutoMovieMotionHumanClearance.ISubject): boolean =>
          subject.type === "performer",
      )
        ? AutoMovieMotionHumanDefaults.number(context, {
            key: "clearance.partner",
          })
        : undefined;
    // The nominal value sets the minimum. A draw can only ask for extra room.
    const ranged: IAutoMovieMotionHumanVariation.IRange | undefined =
      typeof props.margin === "number" ? undefined : props.margin;
    const drawn: IAutoMovieMotionHumanVariation.IQuantified | undefined =
      ranged === undefined
        ? undefined
        : AutoMovieMotionHumanVariation.quantity(context, { range: ranged });
    const stated: IKeptMargin | undefined =
      props.margin === undefined
        ? undefined
        : typeof props.margin === "number"
          ? { preferred: props.margin, minimum: props.margin }
          : ((
              range: IAutoMovieMotionHumanVariation.IRange,
              value: number,
            ): IKeptMargin => {
              const { scatter: _scatter, ...still } = range;
              const minimum: number = AutoMovieMotionHumanVariation.quantity(
                context,
                { range: still },
              ).value;
              return { preferred: Math.max(minimum, value), minimum };
            })(props.margin, drawn!.value);
    const variations: IAutoMovieMotionHumanVariation.IUse[] =
      drawn === undefined
        ? []
        : [{ ...drawn.use, value: stated!.preferred }];
    const margins: readonly IKeptMargin[] = props.subjects.map(
      (subject: IAutoMovieMotionHumanClearance.ISubject): IKeptMargin => {
        if (stated !== undefined) return stated;
        const value: number =
          subject.type === "performer" ? partner!.value : general!.value;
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
    const start: number = props.phases.time(props.start);
    const end: number = props.phases.time(props.end);
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const bones: AutoMovieHumanoidBone[] = chains
      .flatMap(
        (chain: IKeptChain): readonly AutoMovieHumanoidBone[] =>
          chain.prepared.bones,
      )
      .filter(
        (
          bone: AutoMovieHumanoidBone,
          i: number,
          all: readonly AutoMovieHumanoidBone[],
        ): boolean => all.indexOf(bone) === i,
      );
    // The kept joints at a second, in units of the angle refinement, so one
    // absolute tolerance is each angle's own: the restoration runs only at
    // the knots AutoKnots places.
    const kept: (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
    ) => IAutoMovieMotionHumanPosture = prepareKept(
      context,
      props.subjects,
      minimum,
      preferred,
      chains,
      requested,
    );
    const knots: IPrepareHumanAdaptiveKnotsKnots = prepareHumanAdaptiveKnots({
      start,
      end,
      evaluate: (t: number): number[] => {
        const posture: IAutoMovieMotionHumanPosture = kept(entry, t);
        return bones.flatMap((bone: AutoMovieHumanoidBone): number[] =>
          (posture.joints[bone] ?? ZERO).map(
            (angle: number): number =>
              angle / AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE,
          ),
        );
      },
      tolerance: { kind: "absolute", absolute: 1 },
      maxKnots: humanSampledKnotLimit(end - start, HUMAN_ARM_TRAJECTORY_STEP),
    });
    const last: number = knots.times.length - 1;
    return prepareHumanPart({
      tracks: bones.map(
        (
          bone: AutoMovieHumanoidBone,
          b: number,
        ): IAutoMovieMotionHumanPreparedJoint =>
          prepareHumanJointTrack({
            start,
            end,
            bone,
            blend: "replace",
            angles: knots.times.map(
              (
                time: number,
                k: number,
              ): AutoMovieEngineMotionKeyCurve.IVectorKey => {
                const values: readonly number[] = knots.values[k]!;
                const scale: number = AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE;
                return {
                  type: k === 0 || k === last ? "stop" : "pass",
                  time,
                  value: {
                    x: values[3 * b]! * scale,
                    y: values[3 * b + 1]! * scale,
                    z: values[3 * b + 2]! * scale,
                  },
                };
              },
            ),
          }),
      ),
      defaults: [general, partner].flatMap(
        (
          numbered: IAutoMovieMotionHumanDefault.INumbered | undefined,
        ): IAutoMovieMotionHumanDefault.IUse[] =>
          numbered === undefined ? [] : [numbered.use],
      ),
      variations,
    });
  }

  /**
   * The most restorations `keep` tries for each target at one second. A
   * minimum still broken after these attempts is refused.
   */
  export const ROUNDS: number = 8;
}

/*
 * A measured part: its bone, the reader of its own collider segments and, for
 * each subject of the performer's own bones, the reader of the others'.
 */
interface IMeasuredPart {
  part: AutoMovieHumanoidBone;
  segments: (
    bones: IAutoMovieResolvedBones,
  ) => IHumanColliderPlacementPlaced<readonly (IAgainst | undefined)[]>[];
  own: readonly (
    | ((bones: IAutoMovieResolvedBones) => IHumanColliderPlacementPlaced<number>[])
    | undefined
  )[];
}

/*
 * The distance readers of one of a part's segments against an own subject's
 * segments, fixed with the body: by the subject's selected segment (the place
 * its placed segment carries) and each of their shapes.
 */
type IAgainst = readonly (readonly (readonly ((
  poseA: IAutoMovieRigidTransform,
  poseB: IAutoMovieRigidTransform,
) => number)[])[])[];

/*
 * A kept part: its chain of free joints and, for a leg, whether a posture's
 * goal holds it.
 */
interface IKeptChain extends IMeasuredPart {
  prepared: IHumanChainPrepared;
  place: ReturnType<typeof prepareHumanChainPlace>;
  write: ReturnType<typeof prepareHumanChainWrite>;
  held: (posture: IAutoMovieMotionHumanPosture) => boolean;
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
 * The angles of a bone the posture holds none for.
 */
const ZERO: readonly [number, number, number] = [0, 0, 0];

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
 * A part measured against subjects on the performer's posed bones.
 */
function prepareMeasuredPart(
  context: IAutoMovieMotionHumanActionContext,
  part: AutoMovieHumanoidBone,
  subjects: readonly IAutoMovieMotionHumanClearance.ISubject[],
): IMeasuredPart {
  const others: readonly (
    | readonly IAutoMovieMotionHumanColliders.ISegment[]
    | undefined
  )[] = subjects.map(
    (
      subject: IAutoMovieMotionHumanClearance.ISubject,
    ): readonly IAutoMovieMotionHumanColliders.ISegment[] | undefined =>
      subject.type === "own"
        ? selectedOf(
            context.body,
            subject.bones.filter(
              (bone: AutoMovieHumanoidBone): boolean => bone !== part,
            ),
          )
        : undefined,
  );
  return {
    part,
    // Each of the part's segments carries its distance readers against every
    // own subject's segments.
    segments: prepareHumanCollidersPlaced(
      context.body,
      [part],
      (
        segment: IAutoMovieMotionHumanColliders.ISegment,
      ): readonly (IAgainst | undefined)[] =>
        others.map(
          (
            against:
              | readonly IAutoMovieMotionHumanColliders.ISegment[]
              | undefined,
          ): IAgainst | undefined =>
            against === undefined
              ? undefined
              : against.map((b: IAutoMovieMotionHumanColliders.ISegment) =>
                  segment.shapes.map((shape: IAutoMoviePhysicalShape) =>
                    b.shapes.map((other: IAutoMoviePhysicalShape) =>
                      AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
                        shape,
                        other,
                      ),
                    ),
                  ),
                ),
        ),
    ),
    // Each of a subject's segments carries its place in the subject's
    // selection.
    own: subjects.map((subject: IAutoMovieMotionHumanClearance.ISubject) =>
      subject.type === "own"
        ? prepareHumanCollidersPlaced(
            context.body,
            subject.bones.filter(
              (bone: AutoMovieHumanoidBone): boolean => bone !== part,
            ),
            (
              _segment: IAutoMovieMotionHumanColliders.ISegment,
              place: number,
            ): number => place,
          )
        : undefined,
    ),
  };
}

/*
 * The collider segments a request selects, in the body's profile order.
 */
function selectedOf(
  body: IAutoMovieMotionHumanActionContext["body"],
  bones: readonly AutoMovieHumanoidBone[],
): readonly IAutoMovieMotionHumanColliders.ISegment[] {
  return body.colliders.segments.filter(
    (segment: IAutoMovieMotionHumanColliders.ISegment): boolean =>
      bones.some((bone: AutoMovieHumanoidBone): boolean => bone === segment.bone),
  );
}

/*
 * The parts of a posture kept clear at a second (`keep`).
 */
function prepareKept(
  context: IAutoMovieMotionHumanActionContext,
  subjects: readonly IAutoMovieMotionHumanClearance.ISubject[],
  minimum: readonly number[],
  preferred: readonly number[] | undefined,
  chains: readonly IKeptChain[],
  requested: readonly AutoMovieHumanoidBone[],
): (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
) => IAutoMovieMotionHumanPosture {
  const keepSafe: IRestore = prepareRestore(
    context.body,
    minimum,
    chains,
    requested,
  );
  const keepExtra: IRestore | undefined =
    preferred === undefined
      ? undefined
      : prepareRestore(context.body, preferred, chains, requested);
  const framed: readonly (
    | ((t: number) => readonly IAutoMovieMotionHumanColliders.IFramed[])
    | undefined
  )[] = subjects.map(
    (
      subject: IAutoMovieMotionHumanClearance.ISubject,
    ):
      | ((t: number) => readonly IAutoMovieMotionHumanColliders.IFramed[])
      | undefined =>
      subject.type === "own"
        ? undefined
        : prepareHumanClearanceSubjectsFramed(context, subject),
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieMotionHumanPosture => {
    const film: number = context.offset + t;
    // Another entity's colliders do not move with this posture: read once.
    const others: readonly (readonly IAutoMovieMotionHumanColliders.IFramed[] | null)[] =
      framed.map(
        (
          frame:
            | ((t: number) => readonly IAutoMovieMotionHumanColliders.IFramed[])
            | undefined,
        ): readonly IAutoMovieMotionHumanColliders.IFramed[] | null =>
          frame === undefined ? null : frame(film),
      );
    const safe: IRestored | IStopped = keepSafe(others, posture);
    if (!safe.success) {
      const short: string = (1000 * safe.short).toFixed(1);
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "parts",
        value: safe.part,
        reason: `at ${t.toFixed(3)} s the ${safe.part} is ${short} mm inside its minimum clearance. ${
          safe.reason === "held"
            ? "A goal holds the leg in place."
            : safe.reason === "gradient"
              ? "The part has no separating direction at that posture."
              : "The correction budget was spent within the joint ranges."
        }`,
        fix: "place the body or the subject farther apart in the act, or narrow the margin",
      });
    }
    if (keepExtra === undefined) return safe.posture;
    const extra: IRestored | IStopped = keepExtra(others, safe.posture);
    return extra.success ? extra.posture : safe.posture;
  };
}

/*
 * Restores every pair of a posture, against the other entities' shapes at its
 * second.
 */
type IRestore = (
  others: readonly (readonly IAutoMovieMotionHumanColliders.IFramed[] | null)[],
  posture: IAutoMovieMotionHumanPosture,
) => IRestored | IStopped;

/*
 * Restore every pair to the given margin. An unresolved pair is returned to
 * the caller, which accepts an optional target only after every pair clears.
 */
function prepareRestore(
  body: IAutoMovieMotionHumanActionContext["body"],
  margins: readonly number[],
  chains: readonly IKeptChain[],
  requested: readonly AutoMovieHumanoidBone[],
): IRestore {
  const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    requested,
  );
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body, requested);
  return (
    others: readonly (
      | readonly IAutoMovieMotionHumanColliders.IFramed[]
      | null
    )[],
    posture: IAutoMovieMotionHumanPosture,
  ): IRestored | IStopped => {
    let now: IAutoMovieMotionHumanPosture = posture;
    for (let round: number = 0; ; ++round) {
      // Only the bones measured and moved are fitted and posed.
      const bones: IAutoMovieResolvedBones = posed(resolve(now).pose);
      let worst:
        | {
            chain: IKeptChain;
            segments: readonly IHumanColliderPlacementPlaced<
              readonly (IAgainst | undefined)[]
            >[];
            against: readonly IAutoMovieMotionHumanColliders.IFramed[];
            subject: number | undefined;
            short: number;
          }
        | undefined;
      for (const chain of chains) {
        const segments: readonly IHumanColliderPlacementPlaced<
          readonly (IAgainst | undefined)[]
        >[] = chain.segments(bones);
        for (let j: number = 0; j < others.length; ++j) {
          const against: readonly IAutoMovieMotionHumanColliders.IFramed[] =
            others[j] ?? chain.own[j]!(bones);
          const subject: number | undefined =
            others[j] === null ? j : undefined;
          const distance: number = least(segments, against, subject);
          const short: number = margins[j]! - distance;
          if (short > SHIFT && (worst === undefined || short > worst.short))
            worst = {
              chain,
              segments,
              against,
              subject,
              short,
            };
        }
      }
      if (worst === undefined) return { success: true, posture: now };
      const held: boolean = worst.chain.held(now);
      if (round >= AutoMovieMotionHumanClearance.ROUNDS || held)
        return {
          success: false,
          part: worst.chain.part,
          short: worst.short,
          reason: held ? "held" : "budget",
        };
      // The direction that opens the gap fastest: the distance's gradient under
      // a rigid shift of the part, by central differences.
      function shifted(axis: IAutoMovieVector3, sign: number): number {
        return least(
          worst!.segments.map(
            (
              placed: IHumanColliderPlacementPlaced<
                readonly (IAgainst | undefined)[]
              >,
            ): IHumanColliderPlacementPlaced<
              readonly (IAgainst | undefined)[]
            > => ({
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
          worst!.subject,
        );
      }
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
      const placed: IHumanChainPlaced = worst.chain.place(now);
      const tip: IAutoMovieRigidTransform = placed.frames[placed.frames.length - 1]!;
      const centre: IAutoMovieVector3 = worst.segments[0]!.pose.position;
      const reached: IAutoMovieMotionChain.IReachResult =
        AutoMovieEngineMotionChain.prepareReach({
          chain: worst.chain.prepared.links,
          point: AutoMovieEngineQuaternion.rotateVector(
            AutoMovieEngineQuaternion.inverse(tip.rotation),
            AutoMovieEngineVector3.subtract(centre, tip.position),
          ),
          solver: KEEP_SOLVER,
        })({
          base: placed.base,
          parent: placed.parent,
          target: AutoMovieEngineVector3.add(
            centre,
            AutoMovieEngineVector3.scale(away, worst.short + SHIFT),
          ),
        });
      now = worst.chain.write(now, placed, reached.rotations);
    }
  };
}

const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/*
 * The least signed distance between two sets of framed shapes, metres;
 * Infinity when either holds none.
 */
function least(
  a: readonly IHumanColliderPlacementPlaced<
    readonly (IAgainst | undefined)[]
  >[],
  b: readonly (IAutoMovieMotionHumanColliders.IFramed & {
    prepared?: number;
  })[],
  subject: number | undefined,
): number {
  let best: number = Infinity;
  for (const p of a)
    p.shapes.forEach((shape: IAutoMoviePhysicalShape, k: number): void => {
      for (const q of b)
        q.shapes.forEach((other: IAutoMoviePhysicalShape, l: number): void => {
          // An own subject's pairs are prepared with the body and read from
          // the part's segment; another entity's shapes are first known at the
          // second they are read (a prop's change from second to second).
          const distance: (
            poseA: IAutoMovieRigidTransform,
            poseB: IAutoMovieRigidTransform,
          ) => number =
            subject === undefined
              ? AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
                  shape,
                  other,
                )
              : p.prepared[subject]![q.prepared!]![k]![l]!;
          best = Math.min(best, distance(p.pose, q.pose));
        });
    });
  return best;
}
