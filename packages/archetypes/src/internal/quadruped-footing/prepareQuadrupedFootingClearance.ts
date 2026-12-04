import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/AutoMovieArchetypeQuadrupedFooting";
import { QuadrupedRestFloor } from "./QuadrupedRestFloor";

/*
 * The least vertical lift that keeps every solid of a displayed model out of
 * every authored footing plane it overlaps, zero when none enters one.
 *
 * A contact correction applied after an inertialized cut (Holden, Dead
 * Blending, 2023; the engine's `inertializePose` places contact corrections
 * after the blend): the decaying offsets start with a finite acceleration, so a
 * hoof released from a planted stance can dip micrometres into its bed before
 * the target carries it clear. Lifting the whole displayed body by the depth
 * keeps the bed a support, never a solid passed through, and the lift is zero
 * once nothing enters.
 *
 * Each part's horizontal extent and its lowest surface along each overlapping
 * plane's normal are read from its solid (`QuadrupedRestFloor`), as
 * `AutoMovieArchetypeQuadrupedFooting.prepare`'s verification reads them; a
 * separation `d` below a plane of upward normal `n` needs a vertical lift of `d
 * / n_y`.
 * Parameter scene: The authored footing.
 * Parameter source: The rigid source model for the cut.
 * Returns: A reader of the displayed solids and placement, giving a vertical
 * lift in metres, at least zero.
 */
export function prepareQuadrupedFootingClearance(
  scene: AutoMovieArchetypeQuadrupedFooting.IScene,
  source: Pick<AutoMovieArchetype, "parts" | "convexCells" | "spans">,
): (model: Model, placement: IAutoMovieTransform) => number {
  const planes: readonly IPlane[] = scene.planes.map(
    (plane: AutoMovieArchetypeQuadrupedFooting.IPlane): IPlane => {
      const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
        x: -plane.slope.x,
        y: 1,
        z: -plane.slope.z,
      });
      const rotation: IAutoMovieQuaternion = turn(normal, UP);
      return {
        x: plane.x,
        z: plane.z,
        vertical: normal.y,
        frame: {
          rotation,
          translation: AutoMovieEngineQuaternion.rotateVector(
            rotation,
            AutoMovieEngineVector3.scale(plane.origin, -1),
          ),
          scale: AutoMovieArchetypeFrame.UNIT,
        },
      };
    },
  );
  const floors: readonly QuadrupedRestFloor.PartFloor[] = QuadrupedRestFloor.preparePose(
    source,
  );
  return (model: Model, placement: IAutoMovieTransform): number => {
    let lift: number = 0;
    for (const [index, part] of model.parts.entries()) {
      if (part.transform === null)
        throw new RangeError(
          `Footing clearance needs a posed solid ${part.id}`,
        );
      if (part.geometry.type === "primitive" && part.geometry.shape.type === "plane")
        continue;
      const floor: QuadrupedRestFloor.PartFloor = floors[index]!;
      const world: IAutoMovieTransform =
        AutoMovieArchetypeFrame.compose(placement, part.transform);
      const [minX, maxX, minZ, maxZ]: number[] = SIDES.map(
        (frame: IAutoMovieTransform): number =>
          floor(part, AutoMovieArchetypeFrame.compose(frame, world)),
      );
      for (const { x, z, frame, vertical } of planes) {
        if (minX! >= x[1] || -maxX! <= x[0] || minZ! >= z[1] || -maxZ! <= z[0])
          continue;
        const separation: number = floor(
          part,
          AutoMovieArchetypeFrame.compose(frame, world),
        );
        if (separation < 0) lift = Math.max(lift, -separation / vertical);
      }
    }
    return lift;
  };
}

type Model = Pick<AutoMovieArchetype, "parts" | "convexCells">;

interface IPlane {
  x: AutoMovieArchetypeQuadrupedFooting.IPlane["x"];
  z: AutoMovieArchetypeQuadrupedFooting.IPlane["z"];
  vertical: number;
  frame: IAutoMovieTransform;
}

/*
 * World up.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/*
 * Turns that bring world -X, +X, -Z and +Z to world down, so a part's lowest
 * surface in each gives its horizontal extent.
 */
const SIDES: readonly IAutoMovieTransform[] = [
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(90),
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(-90),
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-90),
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90),
].map((rotation: IAutoMovieQuaternion): IAutoMovieTransform => ({
  rotation,
  translation: { x: 0, y: 0, z: 0 },
  scale: AutoMovieArchetypeFrame.UNIT,
}));

/*
 * The rotation taking one unit direction to another.
 */
function turn(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): IAutoMovieQuaternion {
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.cross(from, to);
  return AutoMovieEngineQuaternion.prepareAxisAngle(axis)(
    (Math.atan2(
      AutoMovieEngineVector3.length(axis),
      AutoMovieEngineVector3.dot(from, to),
    ) *
      180) /
      Math.PI,
  );
}
