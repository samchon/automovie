import { AutoMovieEngineHingedArmSwivel } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieSwivelNear,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { prepareHumanColliderMinima } from "../../posture/internal/prepareHumanColliderMinima";
import type { IPrepareSupportHeldFramesHeldFrames } from "./prepareSupportHeldFrames";

/*
 * A reader of the lowest collider of a support interval's held legs as their
 * goals fit them, reading only their chains (`prepareSupportInterval`), with
 * the legs' seeds at a posture and their swivels carried between two seeds.
 * Moved unchanged out of `prepareSupportInterval` to keep that file under the
 * repository's 500-line limit.
 * Parameter body: The unchanged body.
 * Parameter frames: The interval's held-limb frames.
 * Returns: The reader; null where no leg is held.
 */
export function prepareSupportHeldLegs(
  body: IAutoMovieMotionHumanBody,
  frames: readonly IPrepareSupportHeldFramesHeldFrames[],
): IPrepareSupportHeldLegsReader | null {
  const left: boolean = frames.some(
    ({ limb }: IPrepareSupportHeldFramesHeldFrames): boolean =>
      limb.limb === "leftLeg",
  );
  const right: boolean = frames.some(
    ({ limb }: IPrepareSupportHeldFramesHeldFrames): boolean =>
      limb.limb === "rightLeg",
  );
  const requested: readonly AutoMovieHumanoidBone[] = [
    ...(left ? LEFT : []),
    ...(right ? RIGHT : []),
  ];
  if (requested.length === 0) return null;
  const placed: IHumanPoseBones = preparePoseBones(body, requested);
  const minimum: (bones: IAutoMovieResolvedBones) => number[] =
    prepareHumanColliderMinima(body, [requested]);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body, requested);
  const leftOf: (seeds: Seeds) => IAutoMovieSwivelNear | undefined = left
    ? ({ leftLeg }) => near(leftLeg)
    : () => undefined;
  const rightOf: (seeds: Seeds) => IAutoMovieSwivelNear | undefined = right
    ? ({ rightLeg }) => near(rightLeg)
    : () => undefined;
  return {
    lowest: (
      posture: IAutoMovieMotionHumanPosture,
      near?: IAutoMovieMotionHumanResolveHumanPosture.INear,
    ): number => minimum(placed(resolve(posture, { near }).pose))[0]!,
    seeds: (
      posture: IAutoMovieMotionHumanPosture,
    ): IAutoMovieMotionHumanResolveHumanPosture.INear => {
      const { seeds } = resolve(posture);
      const leftLeg: IAutoMovieSwivelNear | undefined = leftOf(seeds);
      const rightLeg: IAutoMovieSwivelNear | undefined = rightOf(seeds);
      return {
        ...(leftLeg === undefined ? {} : { leftLeg }),
        ...(rightLeg === undefined ? {} : { rightLeg }),
      };
    },
    prepareBetween: (a, b) => {
      const leftLeg: Between = left
        ? prepareTurned(a.leftLeg, b.leftLeg)
        : undefined;
      const rightLeg: Between = right
        ? prepareTurned(a.rightLeg, b.rightLeg)
        : undefined;
      return (w: number): IAutoMovieMotionHumanResolveHumanPosture.INear => ({
        ...(leftLeg === undefined ? {} : { leftLeg: leftLeg(w) }),
        ...(rightLeg === undefined ? {} : { rightLeg: rightLeg(w) }),
      });
    },
  };
}
/*
 * The limbs' seeds a resolve reports.
 */
type Seeds = IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"];

/*
 * A leg's bones, whose colliders its floor lift clears.
 */
const LEFT: readonly AutoMovieHumanoidBone[] = [
  "leftUpperLeg",
  "leftLowerLeg",
  "leftFoot",
  "leftToes",
];
const RIGHT: readonly AutoMovieHumanoidBone[] = [
  "rightUpperLeg",
  "rightLowerLeg",
  "rightFoot",
  "rightToes",
];

/*
 * The continuation of a leg's seed.
 */
function near(
  seed: IAutoMovieSwivelSeed | null | undefined,
): IAutoMovieSwivelNear | undefined {
  return seed === null || seed === undefined
    ? undefined
    : {
        branch: seed.branch,
        swivel: seed.swivel,
        tolerance: AutoMovieEngineHingedArmSwivel.RESOLUTION,
      };
}

/*
 * A leg's swivel the shorter way round on its ends' common branch; a leg whose
 * ends differ in branch, or lack a seed, is swept as before.
 */
type Between = ((w: number) => IAutoMovieSwivelNear) | undefined;

function prepareTurned(
  from: IAutoMovieSwivelNear | undefined,
  to: IAutoMovieSwivelNear | undefined,
): Between {
  if (from === undefined || to === undefined || from.branch !== to.branch)
    return undefined;
  const { branch, swivel } = from;
  const turn: number = to.swivel - swivel;
  const delta: number = turn - 360 * Math.round(turn / 360);
  return (w: number): IAutoMovieSwivelNear => ({
    branch,
    swivel: swivel + w * delta,
    tolerance: AutoMovieEngineHingedArmSwivel.RESOLUTION,
  });
}

/*
 * Companion types of prepareSupportHeldLegs.
 */

/*
 * A held leg's limb goal name: the legs are the limbs a floor lift clears.
 */
export type PrepareSupportHeldLegsHeldLeg = `${AutoMovieHumanSide}Leg`;

/*
 * The held legs' readers.
 */
export interface IPrepareSupportHeldLegsReader {
  /*
   * The lowest collider of the held legs fitted on a posture, world metres.
   */
  lowest(
    posture: IAutoMovieMotionHumanPosture,
    near?: IAutoMovieMotionHumanResolveHumanPosture.INear,
  ): number;

  /*
   * The held legs' seeds as the resolver fits them on a posture.
   */
  seeds(
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanResolveHumanPosture.INear;

  /*
   * Two seeds' swivels carried at a ratio, the shorter way round on a common
   * branch.
   */
  prepareBetween(
    a: IAutoMovieMotionHumanResolveHumanPosture.INear,
    b: IAutoMovieMotionHumanResolveHumanPosture.INear,
  ): (w: number) => IAutoMovieMotionHumanResolveHumanPosture.INear;
}
