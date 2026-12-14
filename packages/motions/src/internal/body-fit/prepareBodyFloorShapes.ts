import { AutoMovieEnginePhysics } from "@automovie/engine";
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
    shapes: readonly {
      sphere: boolean;
      transform: IAutoMovieRigidTransform;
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
      shapes: shapes.map((shape: IAutoMoviePhysicalShape) => ({
        sphere: shape.kind === "sphere",
        transform: shape.transform,
        bounds: AutoMovieEnginePhysics.preparePhysicalShapeBoundsFromFrame(shape),
        candidates:
          shape.kind === "hull" ? undefined : prepareCandidates(shape),
      })),
    }));
  return { resolve, posing, segments };
}
