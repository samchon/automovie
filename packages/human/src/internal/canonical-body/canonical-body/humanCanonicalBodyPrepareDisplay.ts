import type {
  IAutoMovieHumanBindBone,
  IAutoMovieHumanBonePlacement,
  IAutoMovieHumanCanonicalBody,
  IAutoMoviePose,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { humanCanonicalBodyFlip } from "./humanCanonicalBodyFlip";
import { humanCanonicalBodyPlacer } from "./humanCanonicalBodyPlacer";
import { humanCanonicalBodyReflectRotation } from "./humanCanonicalBodyReflectRotation";

/** Prepare one body's repeated placements in Human's registered frame. */
export function humanCanonicalBodyPrepareDisplay(
  body: IAutoMovieHumanCanonicalBody.IBody,
): IAutoMovieHumanCanonicalBody.IDisplay {
  const bones: IAutoMovieHumanBindBone[] = body.joints.map(
    (j: IAutoMovieHumanCanonicalBody.IJoint): IAutoMovieHumanBindBone => ({
      bone: j.bone,
      parent: j.parent,
      position: humanCanonicalBodyFlip(j.position),
      tip: j.tip === null ? null : humanCanonicalBodyFlip(j.tip),
      radius: j.radius,
      ...(j.heel === undefined ? {} : { heel: humanCanonicalBodyFlip(j.heel) }),
    }),
  );
  const placed: (
    pose: IAutoMoviePose,
  ) => IAutoMovieHumanCanonicalBody.IPlacement[] = humanCanonicalBodyPlacer(
    body,
  );
  return {
    bones,
    posed: (pose: IAutoMoviePose): IAutoMovieHumanBonePlacement[] =>
      placed(pose).map(
        (
          p: IAutoMovieHumanCanonicalBody.IPlacement,
        ): IAutoMovieHumanBonePlacement => {
          const q: IAutoMovieQuaternion = humanCanonicalBodyReflectRotation(p.rotation);
          return {
            bone: p.bone,
            position: humanCanonicalBodyFlip([p.position.x, p.position.y, p.position.z]),
            rotation: [q.x, q.y, q.z, q.w],
          };
        },
      ),
  };
}
