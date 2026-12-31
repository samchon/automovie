import { AutoMovieGeometryFrameRuleOperations } from "@automovie/geometry";
import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IFrameScene } from "./IFrameScene";
import { massGroup } from "./massGroup";
import { refuseFrame } from "./refuseFrame";
import { tellRuled } from "./tellRuled";

/** Place a frame on the common mass of some bodies and of all that they carry. */
export function placeMass(
  scene: IFrameScene,
  bodies: Int32Array,
  velocityOnly: boolean = false,
): IAutoMovieStagingResult<AutoMovieGeometryFrameRuleOperations.IFramePlace> {
  const centres: AutoMovieGeometryFrameRuleOperations.IFramePlace[] = [];
  const masses: number[] = [];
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
    if (velocityOnly) {
      const v = scene.links[body]!.velocities === null ? null : swept.velocity;
      centres.push({
        at: { position: swept.centre, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        sources: [],
        given: v === null ? null : Float64Array.of(v.x, v.y, v.z, 0, 0, 0),
      });
      masses.push(swept.mass);
      continue;
    }
    const matrix: Float64Array = new Float64Array(36);
    for (let axis: number = 0; axis < 3; ++axis) matrix[7 * axis] = 1;
    centres.push({
      at: { position: swept.centre, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      sources: [{ body, link: -1, matrix }],
      given: new Float64Array(6),
    });
    masses.push(swept.mass);
  }
  return tellRuled(AutoMovieGeometryFrameRuleOperations.placeMass(centres, masses));
}
