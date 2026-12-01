import { AutoMovieEngineDefaultHumanoidRom, AutoMovieEngineMotionSampling, AutoMovieEngineMath } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAngleRange,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { hipJoints } from "../../posture/internal/hipJoints";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareWalkReachSwing } from "./prepareWalkReachSwing";
import { walkHipTwist } from "./walkHipTwist";
import type { IWalkFootEnd } from "./walkFoot";
import { WALK_LEG_ANKLE } from "./walkLeg";
import { WALK_REACH_SHORT_KNEE } from "./walkReachShort";
import { WALK_REACH_STANCE_SIDE } from "./walkReachStance";
import { humanFootHeadingPitch } from "../../posture/internal/humanFootHeadingPitch";
import type { IPrepareWalkReachSwingReached } from "./prepareWalkReachSwing";
import type { IHumanFootHeadingPitch } from "../../posture/internal/IHumanFootHeadingPitch";

/*
 * Makes every foot goal of a stepping gait reachable on the actual pelvis, the
 * footskate cleanup of Kovar, Schreiner and Gleicher (2002): the contacts are
 * enforced by IK, and the root moves so the IK can meet them.
 *
 * `ground` settles the pelvis against the stances. It lowers the root until
 * each stance's ankle is reached with the knee at least `walkReachShort.KNEE`
 * degrees bent and turns the pelvis no further than `TWIST` from each stance's
 * foot (`pelvis`). Each foot claims a lowering (`short`), signed, so a leg with
 * slack claims less than none. A swinging foot claims through the stance it
 * left or the stance it lands in, its claim fading out over the first `FADE` of
 * its swing and in over the last on a minimum-jerk weight (Flash and Hogan
 * 1985), unless the caller names its claim, as a walk does over the second half
 * of a swing (`walkDescent`). The two feet's claims and none at all join in a
 * smooth maximum `CLAIM` wide (the engine's `smoothMinimum`, negated), which
 * never lowers less than either asks, so the pelvis is continuous with its rate
 * through every contact event and where a leg runs out of slack. The stances
 * are placed against the lowered hips, which changes what they claim, so the
 * lowering is the one whose stances claim exactly it, found between none and
 * the first claim by the engine's `bracketedRoot`. Each stance is held by
 * `walkReachStance`: a shank leaning toward the ankle's dorsal limit raises its
 * heel about its ball (`walkLeg.heelRise`, from `walkLeg.ROCKER` of room on),
 * or lowers its toes about its heel in the heel rocker; a thigh that would
 * trail more than `walkReachStance.TRAIL` raises it further; and a foot pivots
 * on its toe pad by the pelvis's turn beyond `TWIST`, in proportion to its
 * heel's rise up to `HEEL_UP`, the pivot of a stepping turn. The hip joints are
 * read from the pelvis posed by the root, the heading and the pelvis joint, so
 * its rotation and list count.
 *
 * `swing` then holds a swinging foot inside the leg's reach, the hip's
 * extension, the hip's rotation and the ankle's range under that pelvis, and
 * off the floor. A turning pelvis can leave a stance outside them (a trailing
 * foot far behind or aside of its hip at toe-off), so a walk passes the swing's
 * share and the clamps come in over its first `FADE` and go over its last, the
 * swing leaving and joining its stances where they stand.
 */

/*
 * A pelvis turned toward its stances, before it is lowered.
 */
export interface IWalkReachPelvis {
  /*
   * The heading, degrees.
   */
  yaw: number;

  /*
   * Each foot's pivot turn on its toe pad, degrees.
   */
  pivots: Record<AutoMovieHumanSide, number>;

  /*
   * The hip joints, world metres.
   */
  hips: Record<AutoMovieHumanSide, IAutoMovieVector3>;
}

/*
 * The pelvis settled against the stances.
 */
export interface IWalkReachGround {
  /*
   * The heading, degrees.
   */
  yaw: number;

  /*
   * The lowered root, world metres.
   */
  root: IAutoMovieVector3;

  /*
   * The hip joints under that root, world metres.
   */
  hips: Record<AutoMovieHumanSide, IAutoMovieVector3>;

  /*
   * Each foot's stance as reached.
   */
  feet: Record<AutoMovieHumanSide, IWalkFootEnd>;

  /*
   * Each stance's contact point in its foot's frame.
   */
  contacts: Record<AutoMovieHumanSide, IAutoMovieVector3>;

  /*
   * Each foot's pitch as its stance rule reached it, degrees negative toes
   * down (`walkReachStance`): what a prepared trajectory of the stance keeps.
   */
  pitches: Record<AutoMovieHumanSide, number>;

  /*
   * The pelvis's world rotation, where the caller tilts it from upright under
   * its heading (a trunk tipped about the hips,
   * `HumanTrunkPose.pivot`), the hip joints then the tilted ones;
   * upright when absent.
   */
  pelvis?: IAutoMovieQuaternion;
}

/*
 * The share of a swing over which its foot's claim on the pelvis fades out
 * after toe-off and in before heel strike (provisional).
 */
export const WALK_REACH_FADE: number = 0.25;

/*
 * The difference, metres, under which the claims on the root's height blend
 * (provisional); a foot that asks nothing claims this much less than none, so
 * it leaves the blend alone.
 */
export const WALK_REACH_CLAIM: number = 0.01;

/*
 * Both feet.
 */
export const WALK_REACH_SIDES: readonly ["left", "right"] = ["left", "right"];
/*
 * The largest extension, degrees, of a leg's thigh, swinging or planted: the
 * hip's extension in the range table (`AutoMovieEngineDefaultHumanoidRom`, 30° on either
 * hip, the lesser taken), kept inside by the margin a foot keeps inside its
 * ankle's range (`walkLeg.ANKLE`); the ankle trails further by the knee's
 * bend.
 */
export const WALK_REACH_EXTENSION: number =
  Math.min(
    ...(["leftUpperLeg", "rightUpperLeg"] as const).map(
      (bone: "leftUpperLeg" | "rightUpperLeg"): number => {
        const flexion: IAutoMovieAngleRange | null | undefined =
          AutoMovieEngineDefaultHumanoidRom[bone]?.flexion;
        if (flexion === null || flexion === undefined)
          throw new Error(
            `The range-of-motion table gives ${bone} no flexion`,
          );
        return -flexion.min;
      },
    ),
  ) - WALK_LEG_ANKLE;

/*
 * The largest heading, degrees, a foot may keep from the pelvis: the hip's
 * own internal and external rotation (`AutoMovieEngineDefaultHumanoidRom`, 45° either way,
 * `walkHipTwist`); a turn that asks more is taken by spinning on the ball of
 * the foot (a spin turn, Hase and Stein 1999).
 */
export const WALK_REACH_TWIST: number = walkHipTwist(AutoMovieEngineDefaultHumanoidRom);

/*
 * Pitch, degrees toes-down, at which a planted foot's heel is far enough up
 * to take the whole pivot turn on its toe pad (provisional).
 */
export const WALK_REACH_HEEL_UP: number = 30;

/*
 * A scheduled foot's claim on the pelvis.
 * Parameter foot: The foot.
 * Returns: 1 in stance, fading to 0 in mid-swing.
 */
export function walkReachWeight(
  foot: IAutoMovieMotionHumanWalkFoot.IScheduled,
): number {
  if (foot.swing === undefined) return 1;
  const u: number = foot.swing.u;
  return u < 0.5
    ? 1 - AutoMovieEngineMotionSampling.minimumJerkShare(Math.min(1, u / WALK_REACH_FADE))
    : AutoMovieEngineMotionSampling.minimumJerkShare(Math.max(0, (u - (1 - WALK_REACH_FADE)) / WALK_REACH_FADE));
}

/*
 * Turn the pelvis toward its stances: no further than `TWIST` from each
 * claiming foot, a foot with its heel up taking the rest as a pivot turn;
 * feet turned further apart than that, in a stepping turn, hold it between
 * them, each by its claim.
 * Parameter body: The body.
 * Parameter root: The unconstrained root, world metres.
 * Parameter planned: The unconstrained heading, degrees.
 * Parameter hips: The pelvis joint's clinical angles, degrees.
 * Parameter feet: Each foot as scheduled.
 * Parameter resolution: Optional exact FK reader borrowed from this synchronous
 * descent construction; the returned points never retain it.
 * Returns: The heading, the pivots and the hip joints under that root.
 */
export function walkReachPelvis(
  body: IAutoMovieMotionHumanBody,
  root: IAutoMovieVector3,
  planned: number,
  hips: readonly [number, number, number],
  feet: Readonly<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanWalkFoot.IScheduled>
  >,
  resolution?: IAutoMoviePoseResolution,
): IWalkReachPelvis {
  const { yaw, pivots }: Pick<IWalkReachPelvis, "yaw" | "pivots"> = walkReachTurn(planned, feet);
  return {
    yaw,
    pivots,
    hips: hipJoints(
      body,
      root,
      humanPostureHeading({ yaw, pitch: 0, roll: 0 }),
      hips,
      resolution,
    ),
  };
}

/*
 * Read the pelvis heading and stance pivots before any root or hip placement.
 * Parameter planned: The unconstrained heading, degrees.
 * Parameter feet: Each actual scheduled foot and its swing share.
 * Returns: The same heading and toe-pad pivots used by pelvis, in degrees.
 */
export function walkReachTurn(
  planned: number,
  feet: Readonly<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanWalkFoot.IScheduled>
  >,
): Pick<IWalkReachPelvis, "yaw" | "pivots"> {
  const pivots: Record<AutoMovieHumanSide, number> = { left: 0, right: 0 };
  let yaw: number = planned;
  // Each claiming foot's band: its pivoted heading, near the planned one,
  // give or take `TWIST` over its claim.
  type IBand = { centre: number; half: number };
  const bands: IBand[] = [];
  for (const side of WALK_REACH_SIDES) {
    const w: number = walkReachWeight(feet[side]);
    if (w <= 0) continue;
    const rotation: IAutoMovieQuaternion = feet[side].placement.rotation;
    const direction: IHumanFootHeadingPitch =
      humanFootHeadingPitch(rotation);
    const heading: number = direction.heading;
    pivots[side] = pivot(planned, direction);
    bands.push({
      centre: planned + AutoMovieEngineMath.wrapDegrees(heading + pivots[side] - planned),
      half: WALK_REACH_TWIST / w,
    });
    const turned: number = AutoMovieEngineMath.wrapDegrees(yaw - (heading + pivots[side]));
    if (Math.abs(turned) > WALK_REACH_TWIST / w)
      yaw -= turned - (Math.sign(turned) * WALK_REACH_TWIST) / w;
  }
  // Disjoint stance bands hold the pelvis at the nearest heading in their gap.
  if (bands.length === 2) {
    const a: IBand =
      bands[0]!.centre <= bands[1]!.centre ? bands[0]! : bands[1]!;
    const b: IBand = a === bands[0] ? bands[1]! : bands[0]!;
    const upper: number = a.centre + a.half;
    const lower: number = b.centre - b.half;
    if (upper < lower) yaw = Math.min(lower, Math.max(upper, planned));
  }
  return { yaw, pivots };
}

/*
 * One scheduled foot's toe pivot, in degrees. Contact classification only
 * needs this foot, whereas pelvis heading depends on both stance bands.
 */
export function walkReachFootPivot(
  planned: number,
  foot: IAutoMovieMotionHumanWalkFoot.IScheduled,
): number {
  return walkReachWeight(foot) > 0
    ? pivot(planned, humanFootHeadingPitch(foot.placement.rotation))
    : 0;
}

/*
 * Hold a swinging foot inside its leg's ranges under a settled pelvis: the
 * ankle within reach and no further behind the hip than a thigh `EXTENSION`
 * degrees back and the knee's bend carry it (an ankle past that turns forward
 * onto that boundary at the same hip-to-ankle distance and knee angle), the
 * heading within `TWIST` of the pelvis, the pitch inside the ankle's range,
 * and neither toe nor heel nearer the floor than the swing carried them.
 * Parameter body: The body.
 * Parameter side: The foot.
 * Parameter settled: The pelvis.
 * Parameter foot: The swinging foot.
 * Parameter share: The share of the swing, when the caller's stances may stand
 * outside these ranges (a foot rolled onto its edge, a stance far behind
 * the hip): the ranges then come in over the first `FADE` of the swing and
 * go over its last, so the swing leaves and joins its stances where they
 * stand. Held throughout when absent.
 * Returns: The foot as reached.
 */
export function walkReachSwing(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  settled: IWalkReachGround,
  foot: IAutoMovieMotionHumanWalkFoot.IFoot,
  share?: number,
): IWalkFootEnd {
  return walkReachPrepareSwing(body, side)(settled, foot, share);
}

/*
 * Prepare fixed body and foot geometry for repeated swing-range reads.
 * Parameter body: The action's unchanged body.
 * Parameter side: The swinging foot.
 * Returns: This law's same swing constraints with its fixed bounds prepared.
 */
export function walkReachPrepareSwing(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  settled: IWalkReachGround,
  foot: IAutoMovieMotionHumanWalkFoot.IFoot,
  share?: number,
  leaving?: IAutoMovieVector3,
  given?: number,
  flexion?: number,
) => IPrepareWalkReachSwingReached {
  return prepareWalkReachSwing(body, side, {
    knee: WALK_REACH_SHORT_KNEE,
    extension: WALK_REACH_EXTENSION,
    side: WALK_REACH_STANCE_SIDE,
    twist: WALK_REACH_TWIST,
    fade: WALK_REACH_FADE,
  });
}

/*
 * The requested toe rotation after consuming the available hip twist.
 */
function pivot(
  planned: number,
  direction: IHumanFootHeadingPitch,
): number {
  const off: number = AutoMovieEngineMath.wrapDegrees(planned - direction.heading);
  const excess: number =
    Math.abs(off) > WALK_REACH_TWIST ? off - Math.sign(off) * WALK_REACH_TWIST : 0;
  return excess * Math.min(1, Math.max(0, -direction.pitch / WALK_REACH_HEEL_UP));
}
