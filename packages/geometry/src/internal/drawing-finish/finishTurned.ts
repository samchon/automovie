import type {
  IAutoMovieMesh,
  IAutoMovieModelDrawingFinish,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { DRAWN_DEVIATION } from "../drawn-deviation/DRAWN_DEVIATION";
import type { ITurnedPoint } from "../form-geometry/ITurnedPoint";
import { creaseMesh } from "../mesh-building/creaseMesh";
import { transformMesh } from "../mesh-building/transformMesh";
import { drawingBudget } from "../model-form/drawingBudget";
import { ellipsePoints } from "../model-form/ellipsePoints";
import { modelDrawingMesh } from "../model-form/modelDrawingMesh";
import { roundSegments } from "../model-form/roundSegments";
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
  // What the edges along an arc miss adds to what those round the axis miss.
  const within: number = meridian.some((item) => "center" in item && item.segments === undefined)
    ? DRAWN_DEVIATION / 2
    : DRAWN_DEVIATION;
  const points = meridianPoints(meridian, ruler.unit, within);
  const profile: readonly ITurnedPoint[] = round
    ? followRoundWall(round, points, ruler, cell.middle.y)
    : points.map(([radius, height, flare]): ITurnedPoint => {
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
        false,
        within,
      ),
    }),
  );
  return axis === "y" ? mesh : transformMesh(mesh, { rotation: TURNS[axis] });
}

/** Resolve both coordinates in the same unit before following a varying wall. */
function meridianPoints(
  meridian: IAutoMovieModelDrawingFinish.ITurned["meridian"],
  unit: number,
  within: number,
): readonly IAutoMovieModelDrawingFinish.IMeridianPoint[] {
  type Point = IAutoMovieModelDrawingFinish.IMeridianPoint;
  if (meridian.every((item): item is Point => !("center" in item))) return meridian;
  const points: Point[] = [];
  for (const item of meridian) {
    if (!("center" in item)) {
      points.push(item);
      continue;
    }
    const { radius, from, to, flare, center } = item;
    const span = Math.abs(to - from);
    if (radius <= 0 || span === 0 || span >= 360)
      throw new RangeError("A meridian arc requires a positive radius and part of one turn.");
    const segments = item.segments ?? roundSegments(radius * unit, span, { from: Math.min(from, to), within });
    drawingBudget(points.length + segments + 1);
    const radii = { x: radius, y: radius };
    const arc = { center: { x: 0, y: 0 }, radii, from, to, segments };
    for (const { x, y } of ellipsePoints(arc, radii, segments)) {
      const r = offset(center[0], x);
      const h = offset(center[1], y);
      points.push(flare === undefined ? [r, h] : [r, h, flare]);
    }
  }
  return points;
}

function offset(
  measure: IAutoMovieModelDrawingFinish.Measure,
  units: number,
): IAutoMovieModelDrawingFinish.Measure {
  return typeof measure === "number" ? [measure, units] : [measure[0], measure[1] + units];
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
