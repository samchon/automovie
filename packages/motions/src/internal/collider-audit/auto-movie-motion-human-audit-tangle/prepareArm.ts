import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3, AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, AutoMovieHumanSide, IAutoMovieMotionHumanAuditTangle, IAutoMovieResolvedBones, IAutoMovieMotionHumanColliders, IAutoMovieMotionHumanAuditTangleModel, IAutoMovieVector3, IAutoMovieRigidTransform } from "@automovie/interface";
import { prepareHumanColliderPlacement } from "../../collider-placement/prepareHumanColliderPlacement";

import type { IArmPair } from "./IArmPair";
import { armPairs } from "./armPairs";
import type { IArmPart } from "./IArmPart";

/**
 * How far one arm's segments (the upper arm, the forearm, the hand and its
 * fingers) pass into the rest of the same body beyond their reference depths,
 * as degrees of turn at the shoulder: each probe's excess depth over its
 * distance from the shoulder joint. The reading the tangle audit makes of the
 * arm, in the unit a range of motion overshoot has, so a law that keeps an
 * arm clear keeps it clear by this audit's measure.
 * Parameter body: The body.
 * Parameter side: The arm.
 * Parameter among: Which of the arm's segments are read, against which of the
 * body's, and the depth past the reference each probe is allowed
 * (`IAmong`); every segment of the arm against the rest of the body, with
 * none allowed, when absent.
 * Returns: The reader on the body's posed bones, their placement in the
 * profile's order, made there when absent, and a monotone predicate for an
 * optional lower-bound decision, every part scored for the maximum when
 * absent: degrees; 0 when no probe of the arm lies deeper than at rest or in
 * the quiet stance, by more than `among`'s allowance.
 *
 * The reading's broad phase: a pair whose parts' bounding spheres
 * (`IPart.radius` about `centre`) do not meet is read as clear without its
 * probes, and only a pair whose spheres meet has its probes read. A part's
 * sphere bounds its shapes, so two parts whose spheres do not meet touch
 * nowhere, and no corner probe of either lies in the other, while a corner's
 * reference depth is never below 0. The sphere test therefore proves a pair
 * clear and never refuses one; the probes alone refuse.
 */
export function prepareArm(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  among?: IAutoMovieMotionHumanAuditTangle.IAmong,
): (
  bones: IAutoMovieResolvedBones,
  placed?: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  exceeded?: (degrees: number) => boolean,
) => number {
  const allowance: number = among?.allowance ?? 0;
  const m: IAutoMovieMotionHumanAuditTangleModel.IModel = body.tangle;
  const upper: number =
    side === "left"
      ? AutoMovieEngineBoneIndex.leftUpperArm
      : AutoMovieEngineBoneIndex.rightUpperArm;

  // The pairs the reading visits, in the order it visits them.
  const pairs: readonly IArmPair[] = armPairs(m, side, among);
  const place: ReturnType<typeof prepareHumanColliderPlacement> =
    prepareHumanColliderPlacement(body);
  return (
    bones: IAutoMovieResolvedBones,
    placement?: readonly IAutoMovieMotionHumanColliders.IPlaced[],
    exceeded?: (degrees: number) => boolean,
  ): number => {
    const placed: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
      placement ?? place(bones);
    const shoulder: IAutoMovieVector3 = bones[upper]!.worldPosition;

    // A positive depth measures and clamps its lever.
    function lever(part: number, probe: IAutoMovieVector3): number {
      const { position, rotation }: IAutoMovieRigidTransform =
        placed[part]!.pose;
      return Math.max(
        1e-3,
        AutoMovieEngineVector3.distance(
          AutoMovieEngineVector3.add(
            position,
            AutoMovieEngineQuaternion.rotateVector(rotation, probe),
          ),
          shoulder,
        ),
      );
    }
    // Each placed part's depths, staged once for this placement on the first
    // pair that reads them.
    const staged: (ReturnType<IArmPart["depths"]> | undefined)[] = [];
    function depthsOf(
      part: IArmPart,
      k: number,
    ): ReturnType<IArmPart["depths"]> {
      return (staged[k] ??= part.depths(placed[k]!));
    }
    let worst: number = 0;
    for (const pair of pairs) {
      const { i, j, mine, theirs }: IArmPair = pair;
      if (
        AutoMovieEngineVector3.distance(
          mine.centre(placed[i]!),
          theirs.centre(placed[j]!),
        ) >= pair.reach
      )
        continue;
      const over: Float64Array = pair.over(placed[i]!, depthsOf(theirs, j));
      for (let k: number = 0; k < over.length; k++) {
        const excess: number = over[k]! - allowance;
        if (excess <= 0) continue;
        const radius: number = lever(i, mine.probes[k]!);
        worst = Math.max(worst, ((excess / radius) * 180) / Math.PI);
        if (exceeded?.(worst)) return worst;
      }

      // The other part's probes inside the arm's part: a corner of the
      // belly lying in the forearm is the same tangle read from the other
      // side, and `preparePose` takes the deeper of the two, so an arm is
      // clear only when neither direction reads a depth.
      const under: Float64Array = pair.under(placed[j]!, depthsOf(mine, i));
      for (let k: number = 0; k < under.length; k++) {
        const excess: number = under[k]! - allowance;
        if (excess <= 0) continue;
        const radius: number = lever(j, theirs.probes[k]!);
        worst = Math.max(worst, ((excess / radius) * 180) / Math.PI);
        if (exceeded?.(worst)) return worst;
      }
    }
    return worst;
  };
}
