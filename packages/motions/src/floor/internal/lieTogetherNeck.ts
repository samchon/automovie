import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanHeadShare } from "../../compose/internal/prepareHumanHeadShare";
import { prepareHumanTrunkRegion } from "../../compose/internal/prepareHumanTrunkRegion";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * The neck's lift of a cheek onto a partner's chest, lying with the head on the
 * chest: the neck's side bend and flexion, solved on a coarse grid refined by
 * degrees, a miss over `NEAR` refused, and added over a posture's own at a
 * share.
 */
export namespace lieTogetherNeck {
  /*
   * The neck's added flexion and side bend, degrees.
   */
  export interface INeck {
    /*
     * Flexion, degrees.
     */
    flexion: number;

    /*
     * Side bend, degrees.
     */
    tilt: number;
  }

  /*
   * No lift.
   */
  export const NONE: INeck = { flexion: 0, tilt: 0 };

  /*
   * Prepare the neck's side bend and flexion at a ratio, added over a
   * posture's own.
   * Parameter n: The lift.
   * Returns: A reader of the posture with the lift added, from the posture and
   * the ratio.
   */
  export function prepareApply(
    n: INeck,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
  ) => IAutoMovieMotionHumanPosture {
    const flex = prepareHumanHeadShare(0);
    const tilt = prepareHumanHeadShare(1);
    return (
      posture: IAutoMovieMotionHumanPosture,
      ratio: number,
    ): IAutoMovieMotionHumanPosture => {
      const flexion: IAutoMovieMotionHumanJoints.Angles = flex(n.flexion * ratio);
      const bend: IAutoMovieMotionHumanJoints.Angles = tilt(n.tilt * ratio);
      function added(bone: NeckBone): readonly [number, number, number] {
        const held: readonly [number, number, number] = posture.joints[
          bone
        ] ?? [0, 0, 0];
        return [
          held[0] + flexion[bone]![0],
          held[1] + bend[bone]![1],
          held[2],
        ];
      }
      return {
        ...posture,
        joints: { ...posture.joints, neck: added("neck"), head: added("head") },
      };
    };
  }

  /*
   * The neck's side bend and flexion that bring a head region nearest a point,
   * or the refusal.
   * Parameter body: The body.
   * Parameter posture: The posture the neck bends from.
   * Parameter own: The head region.
   * Parameter target: The point, world metres.
   * Returns: The lift.
   * When the nearest lift misses the point by more than
   * `NEAR`.
   */
  export function lift(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    own: AutoMovieHumanoidRegion,
    target: IAutoMovieVector3,
  ): INeck {
    const region = prepareHumanTrunkRegion({ body, region: own });
    function miss(n: INeck): number {
      return AutoMovieEngineVector3.distance(
        region(prepareApply(n)(posture, 1)).point,
        target,
      );
    }
    // The candidate nearest the point, a first candidate kept over any later
    // one as near.
    function nearest(
      candidates: readonly INeck[],
      held: INearest,
    ): INearest {
      let best: INearest = held;
      for (const n of candidates) {
        const m: number = miss(n);
        if (m < best.miss) best = { n, miss: m };
      }
      return best;
    }
    const coarseGrid: INeck[] = [];
    for (let flexion: number = -30; flexion <= 45; flexion += 5)
      for (let tilt: number = -40; tilt <= 40; tilt += 4)
        coarseGrid.push({ flexion, tilt });
    const coarse: INearest = nearest(coarseGrid, {
      n: NONE,
      miss: miss(NONE),
    });
    const fineGrid: INeck[] = [];
    for (
      let flexion: number = Math.max(-30, coarse.n.flexion - 4);
      flexion <= Math.min(45, coarse.n.flexion + 4);
      ++flexion
    )
      for (
        let tilt: number = Math.max(-40, coarse.n.tilt - 3);
        tilt <= Math.min(40, coarse.n.tilt + 3);
        ++tilt
      )
        fineGrid.push({ flexion, tilt });
    const found: INearest = nearest(fineGrid, coarse);
    if (found.miss > NEAR)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "way",
        value: "chest",
        feasible: { kind: "range", minimum: null, maximum: NEAR, unit: "m" },
        reason: `the ${own} stays ${(found.miss * 1000).toFixed(0)} mm from the partner's chest with the neck flexed ${found.n.flexion} and bent ${found.n.tilt} degrees`,
        fix: "lie nearer the partner's chest, or spoon instead",
      });
    return found.n;
  }
}

/*
 * The miss under which the cheek rests on the chest, metres (provisional: a
 * skin contact, as `headRest`'s).
 */
const NEAR: number = 0.01;

/*
 * A candidate lift and its miss of the point, metres.
 */
interface INearest {
  n: lieTogetherNeck.INeck;
  miss: number;
}

/*
 * The neck's two bones a resting head bends over.
 */
type NeckBone = "neck" | "head";
