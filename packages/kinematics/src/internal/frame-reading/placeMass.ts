import type {
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IFramePlace } from "./IFramePlace";
import type { IFrameScene } from "./IFrameScene";
import { massGroup } from "./massGroup";
import { refuseFrame } from "./refuseFrame";

/**
 * Place a frame on the common mass of some bodies and of all that they carry. Bodies that
 * weigh nothing together count alike.
 */
export function placeMass(
  scene: IFrameScene,
  bodies: Int32Array,
): IAutoMovieStagingResult<IFramePlace> {
  const weighed: { readonly body: number; readonly mass: number; readonly at: IAutoMovieVector3 }[] = [];
  for (const body of massGroup(scene.relations, bodies)) {
    const swept: AutoMovieKinematicsTreeSweep.IMass | null = scene.links[body]?.mass ??
      null;
    if (swept === null) {
      const { id } = scene.bodies[body]!.rig.rig;
      return refuseFrame(
        "missing",
        null,
        `The mass of the body ${id}`,
        `A frame lies on a common mass to which ${id} belongs, and nobody weighed it here.`,
        "Ask at a second at which the body exists, or name another one.",
      );
    }
    weighed.push({ body, mass: swept.mass, at: swept.centre });
  }
  const masses: typeof weighed = weighed.every(({ mass }) => mass === 0)
    ? weighed.map((one) => ({ ...one, mass: 1 }))
    : weighed;
  const total: number = masses.reduce((sum, { mass }) => sum + mass, 0);
  const sum = (axis: "x" | "y" | "z"): number => masses.reduce(
    (moment, { mass, at }) => moment + mass * at[axis],
    0,
  );
  return {
    success: true,
    value: {
      at: {
        position: {
          x: sum("x") / total,
          y: sum("y") / total,
          z: sum("z") / total,
        },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      sources: masses.map(({ body, mass }): IFramePlace.ISource => {
        const matrix: Float64Array = new Float64Array(36);
        for (let axis: number = 0; axis < 3; ++axis)
          matrix[7 * axis] = mass / total;
        return { body, link: -1, matrix };
      }),
      given: new Float64Array(6),
    },
  };
}
