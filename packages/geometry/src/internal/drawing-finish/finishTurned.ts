import type {
  IAutoMovieMesh,
  IAutoMovieModelDrawingFinish,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { ITurnedPoint } from "../form-geometry/ITurnedPoint";
import { creaseMesh } from "../mesh-building/creaseMesh";
import { transformMesh } from "../mesh-building/transformMesh";
import { modelDrawingMesh } from "../model-form/modelDrawingMesh";
import { turnMeridian } from "../model-form/turnMeridian";
import type { IFinishCell } from "./IFinishCell";
import type { IFinishRuler } from "./IFinishRuler";
import type { IRoundWall } from "./IRoundWall";
import { SECTION_AXES } from "./SECTION_AXES";
import { cellWall } from "./cellWall";
import { followRoundWall } from "./followRoundWall";

/** The turns that bring local Y to an axis and local X to the second axis of its sections. */
const TURNS: Readonly<Record<IAutoMovieModelDrawingFinish.Axis, IAutoMovieQuaternion>> = {
  x: { x: -0.5, y: -0.5, z: -0.5, w: 0.5 },
  y: { x: 0, y: 0, z: 0, w: 1 },
  z: { x: 0.5, y: 0.5, z: 0.5, w: 0.5 },
};

/** A meridian about an axis of the body's cell. */
export function finishTurned(
  { axis = "y", meridian, wall, arc: own }: IAutoMovieModelDrawingFinish.ITurned,
  ruler: IFinishRuler,
  cell: IFinishCell,
): IAutoMovieMesh {
  const round: IRoundWall | undefined = wall && axis === "y"
    ? cellWall(cell)
    : undefined;
  const [first, second] = SECTION_AXES[axis];
  const profile: readonly ITurnedPoint[] = round
    ? followRoundWall(round, meridian, ruler, cell.middle.y)
    : meridian.map(([radius, height, flare]): ITurnedPoint => {
      if (flare !== undefined)
        throw new RangeError("Only a meridian told in a wall round the part's own axis follows its flare.");
      const x: number = ruler.across(radius, second);
      return { x, y: ruler.along(height, axis), z: x * (ruler.half[first] / ruler.half[second]) };
    });
  const mesh: IAutoMovieMesh = creaseMesh(
    modelDrawingMesh({
      type: "mesh",
      mesh: turnMeridian(
        wall ? openedAtAxis(profile) : profile,
        own ?? round?.arc,
      ),
    }),
  );
  return axis === "y" ? mesh : transformMesh(mesh, { rotation: TURNS[axis] });
}

/** A ring whose inside lies on the axis is a solid that runs from the axis back to it. */
function openedAtAxis(
  profile: readonly ITurnedPoint[],
): readonly ITurnedPoint[] {
  const [first, last] = [profile[0]!, profile.at(-1)!];
  if (first.x !== last.x || first.y !== last.y) return profile;
  const ring: readonly ITurnedPoint[] = profile.slice(1);
  const start: number = ring.findIndex(
    ({ x }, k) => x === 0 && ring.at(k - 1)!.x === 0,
  );
  return start < 0 ? profile : [...ring.slice(start), ...ring.slice(0, start)];
}
