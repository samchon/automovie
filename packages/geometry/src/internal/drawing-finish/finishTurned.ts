import type {
  IAutoMovieMesh,
  IAutoMovieModelDrawingFinish,
  IAutoMovieModelShapeTube,
  IAutoMovieQuaternion,
  IAutoMovieVector2,
} from "@automovie/interface";

import { transformMesh } from "../mesh-building/transformMesh";
import { modelDrawingMesh } from "../model-form/modelDrawingMesh";
import type { IFinishCell } from "./IFinishCell";
import type { IFinishRuler } from "./IFinishRuler";
import { SECTION_AXES } from "./SECTION_AXES";
import { tubeRound } from "./tubeRound";
import { tubeWallAt } from "./tubeWallAt";

/** The turns that bring local Y to an axis and local X to the second axis of its sections. */
const TURNS: Readonly<Record<IAutoMovieModelDrawingFinish.Axis, IAutoMovieQuaternion>> = {
  x: { x: -0.5, y: -0.5, z: -0.5, w: 0.5 },
  y: { x: 0, y: 0, z: 0, w: 1 },
  z: { x: 0.5, y: 0.5, z: 0.5, w: 0.5 },
};

/** A meridian about an axis of the body's cell. */
export function finishTurned(
  { axis = "y", meridian, wall, arc }: IAutoMovieModelDrawingFinish.ITurned,
  ruler: IFinishRuler,
  cell: IFinishCell,
): IAutoMovieMesh {
  const tube: IAutoMovieModelShapeTube | undefined = wall && axis === "y" ? tubeRound(cell) : undefined;
  if (wall && !tube) throw new RangeError("Only a finish round the Y of a whole tube reads its wall.");
  const [first, second] = SECTION_AXES[axis];
  const profile = meridian.map(([radius, height, flare]): IAutoMovieVector2 => {
    const y: number = ruler.along(height, axis);
    if (!tube) {
      if (flare !== undefined) throw new RangeError("Only a meridian told in the wall of a tube follows its flare.");
      return { x: ruler.across(radius, second), y };
    }
    const { inner, outer } = tubeWallAt(tube, cell.middle.y + y, flare);
    const [share, units] = typeof radius === "number" ? [radius, 0] : radius;
    return { x: inner + share * (outer - inner) + units * ruler.unit, y };
  });
  const mesh: IAutoMovieMesh = modelDrawingMesh({ type: "revolve", profile, ...(arc && { arc }) });
  const oval: number = wall ? 1 : ruler.half[first] / ruler.half[second];
  return axis === "y" && oval === 1 ? mesh
    : transformMesh(mesh, { rotation: TURNS[axis], scale: { x: 1, y: 1, z: oval } });
}
