import type { IAutoMovieStagingResult, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IFramePlace } from "./IFramePlace";
import type { IFrameScene } from "./IFrameScene";
import { massGroup } from "./massGroup";
import { refuseFrame } from "./refuseFrame";

/** Place a frame on the common mass of some bodies and of all that they carry. */
export function placeMass(scene: IFrameScene, bodies: Int32Array): IAutoMovieStagingResult<IFramePlace> {
  let total: number = 0;
  const centre: Float64Array = new Float64Array(3);
  const masses: { readonly body: number; readonly mass: number }[] = [];
  for (const body of massGroup(scene.relations, bodies)) {
    const swept: AutoMovieKinematicsTreeSweep.IMass | null = scene.links[body]?.mass ?? null;
    if (swept === null) {
      const { id, links } = scene.bodies[body]!.rig.rig;
      const bare: readonly string[] = links.flatMap((link): readonly string[] => (link.mass === null ? [link.id] : []));
      return refuseFrame(
        "missing", null, `The mass of the body ${id}`,
        `A frame lies on a common mass to which ${id} belongs, and its mass is not known.${bare.length > 0 ? ` It states none for ${bare.join(", ")}.` : ""}`,
        "State the mass of each of its links, or name bodies that have one.",
      );
    }
    const at: IAutoMovieVector3 = swept.centre;
    centre[0] = centre[0]! + swept.mass * at.x;
    centre[1] = centre[1]! + swept.mass * at.y;
    centre[2] = centre[2]! + swept.mass * at.z;
    total += swept.mass;
    masses.push({ body, mass: swept.mass });
  }
  return {
    success: true,
    value: {
      at: { position: { x: centre[0]! / total, y: centre[1]! / total, z: centre[2]! / total }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      sources: masses.map(({ body, mass }): IFramePlace.ISource => {
        const matrix: Float64Array = new Float64Array(36);
        for (let axis: number = 0; axis < 3; ++axis) matrix[7 * axis] = mass / total;
        return { body, link: -1, matrix };
      }),
      given: new Float64Array(6),
    },
  };
}
