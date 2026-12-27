import type {
  IAutoMovieMesh,
  IAutoMovieModelDrawingFinish,
  IAutoMovieVector3,
} from "@automovie/interface";

import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";
import { CREATE_CONSTRUCTION_PROFILE_GRID_CELLS } from "../construction-profile/CREATE_CONSTRUCTION_PROFILE_GRID_CELLS";
import { modelDrawingMesh } from "../model-form/modelDrawingMesh";
import type { IFinishRuler } from "./IFinishRuler";
import { SECTION_AXES } from "./SECTION_AXES";

/** A wire wound evenly from the lower to the upper end of a cell. */
export function finishCoil(
  { axis = "y", turns, wire }: IAutoMovieModelDrawingFinish.ICoil,
  { half, unit }: IFinishRuler,
): IAutoMovieMesh {
  if (turns <= 0)
    throw new RangeError("A coil needs a positive count of turns.");
  if (turns * POINTS > CREATE_CONSTRUCTION_PROFILE_GRID_CELLS)
    throw new RangeError("A coil has too many turns to draw.");
  const [first, second] = SECTION_AXES[axis];
  const radius: number = wire === undefined
    ? half[axis] / (turns + 1)
    : wire * unit;
  const [wide, deep, high] = [
    half[first] - radius,
    half[second] - radius,
    half[axis] - radius,
  ];
  if (radius <= 0 || Math.min(wide, deep) <= 0 || high < 0)
    throw new RangeError("The wire of a coil must be thinner than half its cell.");
  const steps: number = Math.ceil(turns * POINTS);
  const points: IAutoMovieVector3[] = Array.from(
    { length: steps + 1 },
    (_, k) => {
      const angle: number = 2 * Math.PI * turns * (k / steps);
      const point: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      point[first] = wide * cosBinary64(angle);
      point[second] = deep * sinBinary64(angle);
      point[axis] = high * ((2 * k) / steps - 1);
      return point;
    },
  );
  const normal: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  normal[first] = 1;
  return modelDrawingMesh({
    type: "sweep",
    sweep: {
      spine: { points, normal },
      stations: [
        {
          at: 0,
          section: {
            type: "superellipse",
            right: radius,
            up: radius,
            left: radius,
            down: radius,
            exponents: {
              upperRight: 2,
              upperLeft: 2,
              lowerLeft: 2,
              lowerRight: 2,
            },
          },
        },
      ],
    },
  });
}

/** Points of the wire's line in one turn. The curve through them leaves the circle by less than a thousandth of its radius. */
const POINTS: number = 16;
