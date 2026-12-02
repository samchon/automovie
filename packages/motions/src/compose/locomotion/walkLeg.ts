import {
  AutoMovieEngineAnkleDorsiflexion,
  AutoMovieEngineDefaultHumanoidRom,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAngleRange,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareWalkLegLean } from "./prepareWalkLegLean";
import { prepareWalkLegRise } from "./walkLegRise";
import { prepareWalkRockerReachBoundary } from "./walkRockerReachBoundary";
import { prepareHumanFootAnkle } from "../../posture/internal/prepareHumanFootAnkle";
import { HumanFootRotation } from "../../posture/internal/HumanFootRotation";
import { prepareWalkLegLeanBounded } from "./prepareWalkLegLean";
import { WALK_LEG_RISE_REACHED } from "./walkLegRise";
import { prepareHumanFramePoint } from "../../posture/internal/humanFramePoint";
import { humanFootHeadingPitch } from "../../posture/internal/humanFootHeadingPitch";
import type { IHumanFootHeadingPitch } from "../../posture/internal/IHumanFootHeadingPitch";

/*
 * The two-bone geometry of a stepping leg, read without solving it: where the
 * knee's bend puts the shank and the thigh for a hip and an ankle, by the law
 * of cosines on the segment lengths.
 */

/*
 * Degrees a foot keeps inside the ankle's plantar limit (`PLANTAR`) and its
 * dorsal one, loaded or unloaded (`AutoMovieEngineAnkleDorsiflexion`).
 */
export const WALK_LEG_ANKLE: number = 2;

/*
 * The ankle's plantarflexion limit, degrees: the lesser of the two feet's in
 * the range table (`AutoMovieEngineDefaultHumanoidRom`, the AAOS norm of 50 as
 * `AutoMovieEngineAnkleDorsiflexion` relays it).
 */
export const WALK_LEG_PLANTAR: number = Math.min(
  ...(["leftFoot", "rightFoot"] as const).map((bone: "leftFoot" | "rightFoot"): number => {
    const flexion: IAutoMovieAngleRange | null | undefined =
      AutoMovieEngineDefaultHumanoidRom[bone]?.flexion;
    if (flexion === null || flexion === undefined)
      throw new Error(`The range-of-motion table gives ${bone} no flexion`);
    return -flexion.min;
  }),
);

/*
 * What the leg's angles read of a body: its thigh's and shank's lengths.
 */
export interface IWalkLegLegs {
  /*
   * The body's measure.
   */
  measure: Pick<IAutoMovieMotionHumanBody["measure"], "thigh" | "shank">;
}

/*
 * The room left to a stance's ankle before its dorsal limit, degrees, under
 * which a stepping foot's heel begins to rise (provisional): the heel is
 * leaving the floor by 10° of dorsiflexion (Perry and Burnfield), a third of
 * the way into this rounding under the 18° limit this body keeps, and the
 * rounding is wide enough that the step past the fold is crossed in a
 * stance's few hundredths of a second without a jolt at the knee.
 */
export const WALK_LEG_ROCKER: number = 12;

/*
 * The least hip-to-ankle distance, metres, a knee angle is divided by: a
 * nanometre, under which hip and ankle coincide to every pose's resolution
 * and the angle is undefined.
 */
export const WALK_LEG_COINCIDENT: number = 1e-9;

/*
 * Prepare the fixed lengths of a knee's thigh-to-reach angle.
 * Parameter body: The unchanged measured thigh/shank geometry, metres.
 * Returns: The same cosine-law angle in radians for every actual hip-to-ankle
 * reach in metres.
 */
export function prepareWalkLegBehind(
  body: IWalkLegLegs,
): (reach: number) => number {
  const a: number = body.measure.thigh;
  const b: number = body.measure.shank;
  const aa: number = a ** 2;
  const bb: number = b ** 2;
  const span: number = a + b;
  const twice: number = 2 * a;
  return (reach: number): number => {
    const d: number = Math.min(reach, span);

    // A hip on its ankle leaves the angle undefined; the denominator is held
    // off zero (`COINCIDENT`) and the clamp then reads such a leg folded.
    return Math.acos(
      Math.min(
        1,
        Math.max(-1, (aa + d ** 2 - bb) / (twice * Math.max(d, WALK_LEG_COINCIDENT))),
      ),
    );
  };
}

/*
 * Prepare how far a leg's thigh trails behind vertical in a pelvis's sagittal
 * plane: the hip-to-ankle line's angle less the knee's.
 * Parameter body: The unchanged body's measured leg lengths.
 * Returns: By the pelvis's heading, degrees, the same trailing-positive degree
 * angle for each actual world-metre hip and ankle.
 */
export function prepareWalkLegTrailing(
  body: IWalkLegLegs,
): (
  yaw: number,
) => (hip: IAutoMovieVector3, ankle: IAutoMovieVector3) => number {
  const bend: (reach: number) => number = prepareWalkLegBehind(body);
  return (yaw: number) => {
    const forward: IAutoMovieVector3 = prepareHumanFramePoint({
      origin: { x: 0, y: 0, z: 0 },
      yaw,
    })({ x: 0, y: 0, z: 1 });
    return (hip: IAutoMovieVector3, ankle: IAutoMovieVector3): number =>
      // The hip-to-ankle line's components and its length (`AutoMovieEngineVector3.distance`
      // is the length of the difference), read without a vector record.
      ((Math.atan2(
        -((ankle.x - hip.x) * forward.x + (ankle.z - hip.z) * forward.z),
        -(ankle.y - hip.y),
      ) -
        bend(AutoMovieEngineVector3.distance(ankle, hip))) *
        180) /
      Math.PI;
  };
}

/*
 * Prepare one exact heading through a foot's repeated ankle-clearance trials:
 * a foot that bears no weight, its rotation kept inside the unloaded ankle's
 * range relative to its shank (`AutoMovieEngineAnkleDorsiflexion.unloaded` and `PLANTAR`),
 * less `ANKLE`.
 * Parameter body: The measured leg geometry, fixed through the trials.
 * Returns: By the foot heading in degrees at a trial loop's start, the rotation
 * clamp for a hip, an ankle and a foot rotation; a rotation of another heading
 * takes its own lean instead of the fixed heading's.
 */
export function prepareWalkLegAnkleRange(
  body: IAutoMovieMotionHumanBody,
): (
  heading: number,
) => (
  hip: IAutoMovieVector3,
  ankle: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
) => IAutoMovieQuaternion {
  const leanOf: ReturnType<typeof prepareWalkLegLean> =
    prepareWalkLegLean(body);
  return (heading: number) => {
    const prepared: ReturnType<typeof leanOf> = leanOf(heading);
    return (
      hip: IAutoMovieVector3,
      ankle: IAutoMovieVector3,
      rotation: IAutoMovieQuaternion,
    ): IAutoMovieQuaternion => {
      const direction: IHumanFootHeadingPitch =
        humanFootHeadingPitch(rotation);
      return ankleRangeAt(
        hip,
        ankle,
        rotation,
        direction,
        Object.is(direction.heading, heading)
          ? prepared
          : leanOf(direction.heading),
      );
    };
  };
}

/*
 * The ankle's dorsal limit of a foot by its contact state, degrees: a foot
 * that bears any share of the body's weight the weight-bearing limit (39,
 * Konor, Morton, Eckerson and Grindstaff 2012, Int J Sports Phys Ther
 * 7(3):279, the weight-bearing lunge), one that bears none the passive one
 * (20, the AAOS norm), both from `AutoMovieEngineAnkleDorsiflexion`. The limit is binary,
 * as the take's range audit reads it by the contact window: the studies
 * measure the two conditions, and no study relates the limit to a partial
 * load, so none is interpolated between them.
 * Parameter share: The share of the body's weight the foot bears, 0 to 1.
 * Returns: Degrees.
 */
export function walkLegDorsal(share: number): number {
  return share > 0 ? AutoMovieEngineAnkleDorsiflexion.loaded : AutoMovieEngineAnkleDorsiflexion.unloaded;
}

/*
 * Prepare a foot's rocker search: the pitch a planted foot takes about its
 * toes' joint once its shank leans past the ankle's dorsal limit, for the
 * forefoot rocker begins where the ankle can bend no further (Perry and
 * Burnfield), so the ball never slides. The room is the ankle's distance from
 * its dorsal limit, less `ANKLE`, and the rise is `rise` on it.
 * Parameter body: The body's fixed segment lengths and foot socket.
 * Parameter side: The foot.
 * Returns: By one sole contact, its toe-joint pivot in world metres, its foot
 * heading in degrees, the room in degrees under which the heel begins to rise
 * (zero keeps the asked pitch until the limit itself) and the ankle's dorsal
 * limit in degrees (the unloaded foot's when absent, more as the foot takes
 * weight, `dorsal`), the heel-rise rule for a world-space hip, asked pitch and
 * optional current dorsal limit.
 */
export function prepareWalkLegHeelRise(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  pivot: IAutoMovieVector3,
  heading: number,
  width: number,
  dorsal?: number,
) => (hip: IAutoMovieVector3, pitch: number, dorsalAt?: number) => number {
  const ankleOf: ReturnType<typeof prepareHumanFootAnkle> =
    prepareHumanFootAnkle(body, side, "mtp");
  const leanOf: ReturnType<typeof prepareWalkLegLeanBounded> =
    prepareWalkLegLeanBounded(body);
  const span: number = body.measure.thigh + body.measure.shank;
  return (
    pivot,
    heading,
    width,
    dorsal = AutoMovieEngineAnkleDorsiflexion.unloaded,
  ) => {
    const at: (degrees: number) => IAutoMovieVector3 = ankleOf(pivot, heading);
    const lean: ReturnType<typeof leanOf> = leanOf(heading);
    const entry: ReturnType<typeof prepareWalkRockerReachBoundary> =
      prepareWalkRockerReachBoundary(at, span, WALK_LEG_RISE_REACHED);
    const rise: ReturnType<typeof prepareWalkLegRise> = prepareWalkLegRise(
      width,
      true,
    );
    return (
      hip: IAutoMovieVector3,
      pitch: number,
      dorsalAt: number = dorsal,
    ): number =>
      rise(
        (degrees: number): number => {
          // The ankle record is the reader's own, read here before its next pitch.
          const shank: number | undefined = lean(hip, at(degrees));
          return shank === undefined
            ? -Infinity
            : roomValue(shank, degrees, dorsalAt);
        },
        pitch,
        (degrees: number): boolean => AutoMovieEngineVector3.distance(at(degrees), hip) > span,
        (low: number, high: number): number | undefined =>
          entry(hip, low, high),
      );
  };
}

/*
 * The unloaded ankle's clamp of a foot's pitch against its shank's lean,
 * under a prepared heading.
 */
function ankleRangeAt(
  hip: IAutoMovieVector3,
  ankle: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
  direction: IHumanFootHeadingPitch,
  lean: (hip: IAutoMovieVector3, ankle: IAutoMovieVector3) => number,
): IAutoMovieQuaternion {
  const shank: number = lean(hip, ankle);
  const pitch: number = direction.pitch;
  const clamped: number = Math.min(
    -shank + AutoMovieEngineAnkleDorsiflexion.unloaded - WALK_LEG_ANKLE,
    Math.max(-shank - WALK_LEG_PLANTAR + WALK_LEG_ANKLE, pitch),
  );
  return clamped === pitch
    ? rotation
    : HumanFootRotation(direction.heading, clamped);
}

/*
 * The room a planted foot's ankle keeps before its dorsal limit (`dorsal`,
 * less `ANKLE`) at a shank's lean and a pitch, degrees: what `heelRise`
 * keeps.
 */
function roomValue(lean: number, pitch: number, dorsal: number): number {
  return -lean + dorsal - WALK_LEG_ANKLE - pitch;
}
