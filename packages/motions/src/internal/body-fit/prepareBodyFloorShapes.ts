import { AutoMovieCorePhysics, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanPoseBones } from "../body-kinematics/IHumanPoseBones";
import type { ICandidate } from "../body-kinematics/prepare-human-floor-reading/ICandidate";
import type { IOfBox } from "../body-kinematics/prepare-human-floor-reading/IOfBox";
import { prepareCandidates } from "../body-kinematics/prepare-human-floor-reading/prepareCandidates";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { readHumanBone } from "../body-kinematics/readHumanBone";
import { HumanColliderBound } from "../collider-placement/bounds/HumanColliderBound";

/**
 * Prepare stage-owned rest collider shape evaluators and kinematics readers
 * once per support plan (`prepareSupportKeySolved`), eliminating repeated
 * `preparePhysicalShapeBoundsFromFrame` and `prepareCandidates` allocations
 * across the keys of a floor plan without any module-level cache.
 */
export function prepareBodyFloorShapes(body: IAutoMovieMotionHumanBody): {
  resolve: ReturnType<typeof prepareResolveHumanPosture>;
  posing: IHumanPoseBones;
  segments: readonly {
    bone: AutoMovieHumanoidBone;
    extent: number;
    shapes: readonly {
      radius: number | undefined;
      transform: IAutoMovieRigidTransform;
      hullCoords: Float64Array | undefined;
      bounds: (
        centre: IAutoMovieVector3,
        rotation: IAutoMovieQuaternion,
        visit?: (point: IAutoMovieVector3) => void,
      ) => IOfBox;
      candidates:
        | ((
            centre: IAutoMovieVector3,
            rotation: IAutoMovieQuaternion,
          ) => readonly ICandidate[])
        | undefined;
    }[];
  }[];
} {
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const posing: IHumanPoseBones = preparePoseBones(body);
  const segments = body.colliders.segments
    .filter(({ bone }): boolean =>
      readHumanBone(body, bone as AutoMovieHumanoidBone) !== undefined,
    )
    .map(({ bone, shapes }) => ({
      bone: bone as AutoMovieHumanoidBone,
      extent: shapes.reduce((
        extent: number,
        shape: IAutoMoviePhysicalShape,
      ): number => {
        const bound: ReturnType<typeof HumanColliderBound> = HumanColliderBound(shape);
        return Math.max(
          extent,
          AutoMovieCoreVector3.length(shape.transform.position) +
            AutoMovieCoreVector3.length(bound.centre) + bound.radius,
        );
      }, 0),
      shapes: shapes.map((shape: IAutoMoviePhysicalShape) => {
        let hullCoords: Float64Array | undefined;
        if (shape.kind === "hull") {
          const pts: readonly IAutoMovieVector3[] = shape.points;
          hullCoords = new Float64Array(pts.length * 3);
          for (let i: number = 0, o: number = 0; i < pts.length; ++i, o += 3) {
            const p: IAutoMovieVector3 = pts[i]!;
            hullCoords[o] = p.x;
            hullCoords[o + 1] = p.y;
            hullCoords[o + 2] = p.z;
          }
        }
        return {
          radius: shape.kind === "sphere" ? shape.radius : undefined,
          transform: shape.transform,
          hullCoords,
          bounds: AutoMovieCorePhysics.preparePhysicalShapeBoundsFromFrame(shape),
          candidates:
            shape.kind === "hull" || shape.kind === "sphere"
              ? undefined
              : prepareCandidates(shape),
        };
      }),
    }));
  return { resolve, posing, segments };
}
