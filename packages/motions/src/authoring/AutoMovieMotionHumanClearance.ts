import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionChain,
  AutoMovieEngineMotionSampling,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionChain,
  IAutoMovieMotionChainFabrik,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanClearance,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanVariation,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanSignature } from "../audit/AutoMovieMotionHumanSignature";
import { HUMAN_ARM_TRAJECTORY_STEP } from "../compose/internal/HUMAN_ARM_TRAJECTORY_STEP";
import type { IHumanChainPlaced } from "../compose/internal/IHumanChainPlaced";
import type { IHumanChainPrepared } from "../compose/internal/IHumanChainPrepared";
import type { IHumanClearanceFramed } from "../compose/internal/IHumanClearanceFramed";
import type {
  IHumanClearanceFramedReader,
} from "../compose/internal/IHumanClearanceFramedReader";
import { humanChainBetween } from "../compose/internal/humanChainBetween";
import { prepareHumanChain } from "../compose/internal/prepareHumanChain";
import { prepareHumanChainPlace } from "../compose/internal/prepareHumanChainPlace";
import { prepareHumanChainWrite } from "../compose/internal/prepareHumanChainWrite";
import {
  prepareHumanClearanceSubjectsFramed,
} from "../compose/internal/prepareHumanClearanceSubjectsFramed";
import { prepareHumanTrunkRegion } from "../compose/internal/prepareHumanTrunkRegion";
import { prepareHumanJointTrack } from "../compose/prepared/prepareHumanJointTrack";
import { prepareHumanPart } from "../compose/prepared/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { HUMAN_BONES_ARMS } from "../posture/internal/HUMAN_BONES_ARMS";
import type { IHumanColliderPlacementPlaced } from "../posture/internal/IHumanColliderPlacementPlaced";
import type { IPrepareHumanAdaptiveKnotsKnots } from "../posture/internal/IPrepareHumanAdaptiveKnotsKnots";
import { humanFrameTurn } from "../posture/internal/humanFrameTurn";
import { humanSampledKnotLimit } from "../posture/internal/humanSampledKnotLimit";
import { prepareFitHumanPlants } from "../posture/internal/prepareFitHumanPlants";
import { prepareHumanAdaptiveKnots } from "../posture/internal/prepareHumanAdaptiveKnots";
import { prepareHumanColliderPlacementPlace } from "../posture/internal/prepareHumanColliderPlacementPlace";
import { preparePoseBones } from "../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../posture/internal/prepareResolveHumanPosture";
import { AutoMovieMotionHumanDefaults } from "./AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanVariation } from "./AutoMovieMotionHumanVariation";
import { prepareFirstHumanBinding } from "./internal/prepareFirstHumanBinding";

/**
 * Clearance between body parts and what they must not pass through: signed
 * distances on a posture, each against the part's own collider (exact convex
 * distance, Gilbert, Johnson and Keerthi 1988), and a margin kept over a
 * window by the least change of the parts' free joints.
 */
export namespace AutoMovieMotionHumanClearance {
  /**
   * Fits the crown's duck under an opening's top and holds each solved share
   * until the adjacent samples, with an eased lead beyond them.
   */
  export function prepareCrownOpening({
    body,
    position,
    out,
    top,
    outside,
    end,
    samples,
    lead,
    read,
    bow,
    refuse,
  }: {
    body: IAutoMovieMotionHumanBody;
    position: IAutoMovieVector3;
    out: IAutoMovieVector3;
    top: number;
    outside: number;
    end: number;
    samples: number;
    lead: number;
    read: IAutoMovieMotionHumanActionPlan.Read;
    bow: (
      posture: IAutoMovieMotionHumanPosture,
    ) => (ratio: number) => IAutoMovieMotionHumanPosture;
    refuse: (t: number, excess: number) => never;
  }): (t: number) => number {
    const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
    const crownAt: ReturnType<typeof prepareHumanTrunkRegion> =
      prepareHumanTrunkRegion({ body, region: "crown" });
    const over = (posture: IAutoMovieMotionHumanPosture): number => {
      const crown: IAutoMovieVector3 = crownAt(posture).point;
      const beyond: number =
        (crown.x - position.x) * out.x + (crown.z - position.z) * out.z;
      return beyond > outside ? -Infinity : crown.y - top;
    };
    const needs: ICrownDuckNeed[] = [];
    for (let k: number = 0; k <= samples; ++k) {
      const t: number = (k / samples) * end;
      const posture: IAutoMovieMotionHumanPosture = read(t);
      if (over(posture) <= 0) continue;

      // This sample's trials change only the bowing joints' flexion.
      const trial = bow(posture);
      const overAt = (ratio: number): number => over(trial(ratio));
      const excess: number = overAt(1);
      if (excess > 0) refuse(t, excess);
      let low: number = 0;
      let high: number = 1;
      for (let i: number = 0; i < 16; ++i) {
        const middle: number = (low + high) / 2;
        if (overAt(middle) > 0) low = middle;
        else high = middle;
      }
      needs.push({ at: t, ratio: high });
    }
    // Hold each duck through its adjacent samples and ease it over the lead.
    const spacing: number = end / samples;
    const radius: number = lead + spacing;
    const firstNeeded: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
        needs.length,
        (index: number): number => needs[index]!.at,
      );
    return (t: number): number => {
      const lo: number = firstNeeded(t - radius);
      let most: number = 0;
      for (let i: number = lo; i < needs.length; i++) {
        const need: ICrownDuckNeed = needs[i]!;
        if (need.at - t > radius) break;
        most = Math.max(
          most,
          need.ratio *
            share(
              Math.min(
                1,
                Math.max(0, (radius - Math.abs(t - need.at)) / lead),
              ),
            ),
        );
      }
      return most;
    };
  }

  /**
   * Measures the fitted body within a fixed opening's depth, in opening axes.
   * Binds each collider shape before sampling the posture over the crossing.
   */
  export function prepareOpeningEnvelope(
    body: IAutoMovieMotionHumanBody,
    frame: IAutoMovieMotionHumanFrame,
    toLocal: (point: IAutoMovieVector3) => IAutoMovieVector3,
    depth: { near: number; far: number; margin: number },
  ): (
    plan: Pick<IAutoMovieMotionHumanActionPlan, "end" | "posture">,
  ) => IOpeningEnvelope {
    const inverse = humanFrameTurn(-frame.yaw);
    const near = depth.near - depth.margin;
    const far = depth.far + depth.margin;
    const resolve = prepareResolveHumanPosture(body);
    const plant = prepareFitHumanPlants(body);
    const bones = preparePoseBones(body);
    const colliders = prepareHumanColliderPlacementPlace(
      body.colliders.segments,
      (segment) =>
        segment.shapes.map((shape) =>
          AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape),
        ),
    );
    return (plan) => {
      const envelope: IOpeningEnvelope = { left: 0, right: 0, height: 0 };
      for (const t of [
        ...AutoMovieMotionHumanSignature.times(0, plan.end),
        plan.end,
      ]) {
        const current = plan.posture(t);
        const fit = resolve(current).pose;
        const resolved = plant(body.projection(fit), current.limbs).pose;
        for (const segment of colliders(bones(resolved))) {
          const parent: IAutoMovieRigidTransform = {
            position: toLocal(segment.pose.position),
            rotation: AutoMovieEngineQuaternion.multiply(
              inverse,
              segment.pose.rotation,
            ),
          };
          for (const readBounds of segment.prepared) {
            const bounds = readBounds(parent);
            if (bounds.max.z < near || bounds.min.z > far) continue;
            envelope.left = Math.min(envelope.left, bounds.min.x);
            envelope.right = Math.max(envelope.right, bounds.max.x);
            envelope.height = Math.max(envelope.height, bounds.max.y);
          }
        }
      }
      return envelope;
    };
  }

  /** Extrema of the body where it overlaps the opening, in the opening's axes. */
  export interface IOpeningEnvelope {
    left: number;
    right: number;
    height: number;
  }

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
    const framed: readonly (IHumanClearanceFramedReader | undefined)[] =
      prepareFramedSubjects(context, props.subjects);
    const readExternal: (readonly (IReadExternalSubject | undefined)[])[] =
      parts.map((part) => preparePartExternal(part, framed));
    return (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
    ): readonly IAutoMovieMotionHumanClearance.IDistance[] => {
      const bones: IAutoMovieResolvedBones = posed(resolve(posture).pose);
      const film: number = context.offset + t;
      const subjects: IFramedSubjects = readFramedSubjects(framed, film);
      return parts.flatMap(
        (
          measured: IMeasuredPart,
          p: number,
        ): IAutoMovieMotionHumanClearance.IDistance[] => {
          const segments: readonly IMeasuredPlacement[] =
            measured.segments(bones);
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
            ): IAutoMovieMotionHumanClearance.IDistance => {
              const external: IExternalSubject | undefined =
                readExternal[p]![i]?.(subjects[i]!);
              return {
                part: measured.part,
                subject,
                distance: least(
                  segments,
                  external?.framed ?? measured.own[i]!(bones),
                  i,
                  external,
                ),
              };
            },
          );
        },
      );
    };
  }

  /**
   * Prepare joint tracks that keep parts clear over a half-open window.
   * The start is included and the end hands back to the tracks beneath.
   * The margin defaults to `clearance.margin`, or `clearance.partner` for a
   * performer.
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
   * it is. A joint whose angles stay at their entry values across the keys
   * has no track. For each joint that changes, playback replaces its angles
   * over the window. The reach and distance queries run during preparation.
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
        const measured: IMeasuredPart = prepareMeasuredPart(
          context,
          part,
          props.subjects,
        );
        return {
          ...measured,
          prepared,
          place: prepareHumanChainPlace(context.body, prepared),
          reach: prepareFirstHumanBinding(() =>
            AutoMovieEngineMotionChain.prepareReach({
              chain: prepared.links,
              point: measured.profile[0]!.offset,
              solver: KEEP_SOLVER,
            }),
          ),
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
      drawn === undefined ? [] : [{ ...drawn.use, value: stated!.preferred }];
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
    // Fit clinical angles at the knots AutoKnots places.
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
        return bones.flatMap(
          (bone: AutoMovieHumanoidBone): readonly number[] =>
            posture.joints[bone] ?? ZERO,
        );
      },
      tolerance: {
        kind: "absolute",
        absolute: AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE,
      },
      maxKnots: humanSampledKnotLimit(end - start, HUMAN_ARM_TRAJECTORY_STEP),
    });
    const last: number = knots.times.length - 1;
    return prepareHumanPart({
      tracks: bones.flatMap(
        (
          bone: AutoMovieHumanoidBone,
          b: number,
        ): IAutoMovieMotionHumanPreparedJoint[] => {
          const offset: number = 3 * b;
          const original: readonly [number, number, number] =
            entry.joints[bone] ?? ZERO;
          if (
            knots.values.every(
              (values: readonly number[]): boolean =>
                values[offset] === original[0] &&
                values[offset + 1] === original[1] &&
                values[offset + 2] === original[2],
            )
          )
            return [];
          return [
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
                  return {
                    type: k === 0 || k === last ? "stop" : "pass",
                    time,
                    value: {
                      x: values[offset]!,
                      y: values[offset + 1]!,
                      z: values[offset + 2]!,
                    },
                  };
                },
              ),
            }),
          ];
        },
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
  profile: readonly IAutoMovieMotionHumanColliders.ISegment[];
  segments: (bones: IAutoMovieResolvedBones) => IMeasuredPlacement[];
  own: readonly (
    | ((bones: IAutoMovieResolvedBones) => IHumanColliderPlacementPlaced<number>[])
    | undefined
  )[];
}

type IMeasuredPlacement = IHumanColliderPlacementPlaced<{
  place: number;
  own: readonly (IAgainst | undefined)[];
}>;

/*
 * The distance readers of one of a part's segments against the subject's
 * segments, by the subject's segment and each of their shapes.
 */
type IAgainst = readonly (readonly (readonly IShapeDistance[])[])[];

type IShapeDistance = ReturnType<
  typeof AutoMovieEnginePhysics.preparePhysicalShapePairDistance
>;

interface IExternalSubject {
  readonly framed: readonly IHumanClearanceFramed[];
  readonly against: readonly IAgainst[];
}

type IReadExternalSubject = (
  framed: readonly IHumanClearanceFramed[],
) => IExternalSubject;

type IFramedSubjects = readonly (
  | readonly IHumanClearanceFramed[]
  | undefined
)[];

/*
 * A kept part: its chain of free joints and, for a leg, whether a posture's
 * goal holds it.
 */
interface IKeptChain extends IMeasuredPart {
  prepared: IHumanChainPrepared;
  place: ReturnType<typeof prepareHumanChainPlace>;
  reach: () => ReturnType<typeof AutoMovieEngineMotionChain.prepareReach>;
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
 * The FABRIK budget for fitting a clearance key: the engine's key-fit pass
 * count and reach tolerance.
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
  const profile: readonly IAutoMovieMotionHumanColliders.ISegment[] =
    selectedOf(context.body, [part]);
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
    profile,
    // Each of the part's segments carries its distance readers against every
    // own subject's segments.
    segments: prepareHumanColliderPlacementPlace(
      profile,
      (
        segment: IAutoMovieMotionHumanColliders.ISegment,
        place: number,
      ): IMeasuredPlacement["prepared"] => ({
        place,
        own: others.map(
          (
            against:
              | readonly IAutoMovieMotionHumanColliders.ISegment[]
              | undefined,
          ): IAgainst | undefined =>
            against === undefined
              ? undefined
              : prepareAgainst(segment.shapes, against),
        ),
      }),
    ),
    // Each of a subject's segments carries its place in the subject's
    // selection.
    own: others.map((segments) =>
      segments === undefined
        ? undefined
        : prepareHumanColliderPlacementPlace(
            segments,
            (
              _segment: IAutoMovieMotionHumanColliders.ISegment,
              place: number,
            ): number => place,
          ),
    ),
  };
}

function prepareAgainst(
  shapes: readonly IAutoMoviePhysicalShape[],
  against: readonly Pick<IAutoMovieMotionHumanColliders.IFramed, "shapes">[],
  prepare: typeof AutoMovieEnginePhysics.preparePhysicalShapePairDistance =
    AutoMovieEnginePhysics.preparePhysicalShapePairDistance,
): IAgainst {
  return against.map((other) =>
    shapes.map((shape) =>
      other.shapes.map((target): IShapeDistance => prepare(shape, target)),
    ),
  );
}

function prepareFramedSubjects(
  context: IAutoMovieMotionHumanActionContext,
  subjects: readonly IAutoMovieMotionHumanClearance.ISubject[],
): readonly (IHumanClearanceFramedReader | undefined)[] {
  return subjects.map((subject) =>
    subject.type === "own"
      ? undefined
      : prepareHumanClearanceSubjectsFramed(context, subject),
  );
}

function readFramedSubjects(
  framed: readonly (IHumanClearanceFramedReader | undefined)[],
  film: number,
): IFramedSubjects {
  return framed.map((frame) => frame?.read(film));
}

function preparePartExternal(
  part: IMeasuredPart,
  subjects: readonly (IHumanClearanceFramedReader | undefined)[],
): readonly (IReadExternalSubject | undefined)[] {
  return subjects.map((subject): IReadExternalSubject | undefined => {
    if (subject === undefined) return undefined;
    const fixed = prepareFirstHumanBinding((): readonly IAgainst[] | null => {
      const profile = subject.profile();
      return profile === undefined
        ? null
        : prepareExternalAgainst(part, profile);
    });
    return (framed): IExternalSubject => ({
      framed,
      against: fixed() ?? prepareExternalAgainst(part, framed),
    });
  });
}

function prepareExternalAgainst(
  part: IMeasuredPart,
  against: readonly Pick<IAutoMovieMotionHumanColliders.IFramed, "shapes">[],
): readonly IAgainst[] {
  return part.profile.map(({ shapes }) =>
    prepareAgainst(shapes, against, prepareExternalDistance),
  );
}

function prepareExternalDistance(
  shape: IAutoMoviePhysicalShape,
  target: IAutoMoviePhysicalShape,
): IShapeDistance {
  try {
    return AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
      shape,
      target,
    );
  } catch (error) {
    // Keep a pair's error at its first distance read. An absent placed segment
    // never reaches its pairs.
    return (): never => {
      throw error;
    };
  }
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
      bones.some(
        (bone: AutoMovieHumanoidBone): boolean => bone === segment.bone,
      ),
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
    context.work,
  );
  const keepExtra: IRestore | undefined =
    preferred === undefined
      ? undefined
      : prepareRestore(context.body, preferred, chains, requested, context.work);
  const framed: readonly (IHumanClearanceFramedReader | undefined)[] =
    prepareFramedSubjects(context, subjects);
  const readExternal: (readonly (IReadExternalSubject | undefined)[])[] =
    chains.map((chain) => preparePartExternal(chain, framed));
  return (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieMotionHumanPosture => {
    const film: number = context.offset + t;
    // Another entity's colliders do not move with this posture: read once.
    const others: IFramedSubjects = readFramedSubjects(framed, film);
    const external: readonly (readonly (IExternalSubject | undefined)[])[] =
      readExternal.map((row) => row.map((read, i) => read?.(others[i]!)));
    const safe: IRestored | IStopped = keepSafe(external, posture);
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
    const extra: IRestored | IStopped = keepExtra(external, safe.posture);
    return extra.success ? extra.posture : safe.posture;
  };
}

/*
 * Restores every pair of a posture, against the other entities' shapes at its
 * second.
 */
type IRestore = (
  external: readonly (readonly (IExternalSubject | undefined)[])[],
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
  work: IAutoMovieMotionHumanActionContext["work"],
): IRestore {
  const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    requested,
  );
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body, requested);
  return (
    external: readonly (readonly (IExternalSubject | undefined)[])[],
    posture: IAutoMovieMotionHumanPosture,
  ): IRestored | IStopped => {
    let now: IAutoMovieMotionHumanPosture = posture;
    for (let round: number = 0; ; ++round) {
      // Only the bones measured and moved are fitted and posed.
      const bones: IAutoMovieResolvedBones = posed(resolve(now).pose);
      let worst:
        | {
            chain: IKeptChain;
            segments: readonly IMeasuredPlacement[];
            against: readonly IAutoMovieMotionHumanColliders.IFramed[];
            subject: number;
            external: IExternalSubject | undefined;
            short: number;
          }
        | undefined;
      for (let i: number = 0; i < chains.length; ++i) {
        const chain: IKeptChain = chains[i]!;
        const segments: readonly IMeasuredPlacement[] = chain.segments(bones);
        const subjects: readonly (IExternalSubject | undefined)[] = external[i]!;
        for (let j: number = 0; j < subjects.length; ++j) {
          const subject: IExternalSubject | undefined = subjects[j];
          const against: readonly IAutoMovieMotionHumanColliders.IFramed[] =
            subject?.framed ?? chain.own[j]!(bones);
          const distance: number = least(segments, against, j, subject);
          const short: number = margins[j]! - distance;
          if (short > SHIFT && (worst === undefined || short > worst.short))
            worst = {
              chain,
              segments,
              against,
              subject: j,
              external: subject,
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
            (placed: IMeasuredPlacement): IMeasuredPlacement => ({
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
          worst!.external,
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
      const away: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        gradient,
      );
      const placed: IHumanChainPlaced = worst.chain.place(now);
      const centre: IAutoMovieVector3 = worst.segments[0]!.pose.position;
      work?.({
        kind: "solve",
        operation: "AutoMovieEngineMotionChain.reach",
        command: "AutoMovieMotionHumanClearance.keep",
      });
      const reached: IAutoMovieMotionChain.IReachResult =
        worst.chain.reach()({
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
  a: readonly IMeasuredPlacement[],
  b: readonly IHumanClearanceFramed[],
  subject: number,
  external: IExternalSubject | undefined,
): number {
  let best: number = Infinity;
  for (const p of a) {
    const readers: IAgainst = (external?.against[p.prepared.place] ??
      p.prepared.own[subject])!;
    for (let k: number = 0; k < p.shapes.length; ++k)
      for (let j: number = 0; j < b.length; ++j) {
        const q = b[j]!;
        const pairs = readers[q.prepared ?? j]![k]!;
        for (const distance of pairs)
          best = Math.min(best, distance(p.pose, q.pose));
      }
  }
  return best;
}

interface ICrownDuckNeed {
  at: number;
  ratio: number;
}
