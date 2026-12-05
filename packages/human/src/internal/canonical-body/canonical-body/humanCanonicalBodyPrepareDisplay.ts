import type { IAutoMovieHumanBindBone, IAutoMovieHumanBonePlacement, IAutoMovieHumanCanonicalBody, IAutoMoviePose, IAutoMovieQuaternion } from "@automovie/interface";

import { humanCanonicalBodyPlacer } from "./humanCanonicalBodyPlacer";

/** Prepare one body's repeated placements in Human's registered frame. */
export function humanCanonicalBodyPrepareDisplay(
  body: IAutoMovieHumanCanonicalBody.IBody,
): IAutoMovieHumanCanonicalBody.IDisplay {
  const bones: IAutoMovieHumanBindBone[] = body.joints.map(
    (j: IAutoMovieHumanCanonicalBody.IJoint): IAutoMovieHumanBindBone => ({
      bone: j.bone,
      parent: j.parent,
      position: flip(j.position),
      tip: j.tip === null ? null : flip(j.tip),
      radius: j.radius,
      ...(j.heel === undefined ? {} : { heel: flip(j.heel) }),
    }),
  );
  const placed: (
    pose: IAutoMoviePose,
  ) => IAutoMovieHumanCanonicalBody.IPlacement[] = humanCanonicalBodyPlacer(body);
  return {
    bones,
    posed: (pose: IAutoMoviePose): IAutoMovieHumanBonePlacement[] =>
      placed(pose).map(
        (
          p: IAutoMovieHumanCanonicalBody.IPlacement,
        ): IAutoMovieHumanBonePlacement => {
          const q: IAutoMovieQuaternion = reflectRotation(p.rotation);
          return {
            bone: p.bone,
            position: flip([p.position.x, p.position.y, p.position.z]),
            rotation: [q.x, q.y, q.z, q.w],
          };
        },
      ),
  };
}

/** Swap a point between Human's frame and the canonical one. */
function flip(p: readonly number[]): [number, number, number] {
  return [p[2]!, p[1]!, p[0]!];
}

/**
 * A rotation conjugated by the reflection: its axis reflects and its sense reverses.
 */
function reflectRotation(q: IAutoMovieQuaternion): IAutoMovieQuaternion {
  return { x: -q.z, y: -q.y, z: -q.x, w: q.w };
}
