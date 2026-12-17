import {
  AutoMovieCorePhysics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMoviePhysicalShapeNearest,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { reference } from "../../body-kinematics/auto-movie-motion-human-audit-tangle-model/reference";
import { prepareHumanColliderPlacementPlace } from "../../collider-placement/prepareHumanColliderPlacementPlace";
import type { IHumanFitPairsGap } from "./IHumanFitPairsGap";
import type { IHumanFitPairsPair } from "./IHumanFitPairsPair";

/**
 * Keep the neutral overlap of joined segments. The audit compares each probe
 * with its own reference depth. Differentiate the same signed distance using
 * the relative velocity at the probe, reversing the normal for probes of B.
 */
export function prepareHumanFitProbe(
  body: IAutoMovieMotionHumanBody,
  pair: IHumanFitPairsPair,
): IHumanFitPairsPair["probe"] {
  const { parts } = body.tangle;
  const i: number = parts.findIndex(({ bone }) => bone === pair.a.bone);
  const j: number = parts.findIndex(({ bone }) => bone === pair.b.bone);
  if (i < 0 || j < 0) return undefined;
  const place = prepareHumanColliderPlacementPlace([
    body.colliders.segments[i]!,
    body.colliders.segments[j]!,
  ]);
  const forward = direction(i, j, 1);
  const backward = direction(j, i, -1);
  return (
    bones: IAutoMovieResolvedBones,
    gap: IHumanFitPairsGap,
  ): IHumanFitPairsGap => {
    const [a, b] = place(bones);
    return backward(b!.pose, a!.pose, forward(a!.pose, b!.pose, gap));
  };

  function direction(from: number, to: number, sign: number) {
    const depths: Float64Array = reference(body.tangle, from, to);
    const probes = parts[from]!.probes.flatMap((point, k) =>
      Number.isFinite(depths[k]!) ? [{ point, depth: depths[k]! }] : [],
    );
    const shapes = parts[to]!.shapes.map((shape) =>
      AutoMovieCorePhysics.preparePhysicalShapeNearest(shape),
    );
    return (
      source: IAutoMovieRigidTransform,
      target: IAutoMovieRigidTransform,
      best: IHumanFitPairsGap,
    ): IHumanFitPairsGap => {
      for (const { point, depth } of probes) {
        const at: IAutoMovieVector3 = AutoMovieCoreVector3.add(
          source.position,
          AutoMovieCoreQuaternion.rotateVector(source.rotation, point),
        );
        for (const nearest of shapes) {
          const hit: IAutoMoviePhysicalShapeNearest.IResult = nearest(
            target,
            at,
            at,
          );
          const distance: number = hit.distance + depth;
          if (distance < best.distance)
            best =
              { distance, a: at, b: at, normal: AutoMovieCoreVector3.scale(hit.normal, sign) };
        }
      }
      return best;
    };
  }
}
