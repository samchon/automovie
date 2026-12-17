import type { IAutoMovieModelCourseOval } from "@automovie/interface";

import { MODEL_CLOSED } from "../MODEL_CLOSED";
import type { IModelCoursePlace } from "./IModelCoursePlace";
import { checkModelCount } from "./checkModelCount";

/**
 * Place copies at a spacing round two equal straights joined by two half
 * circles.
 *
 * The four edges and the circle at no straight are those of `SlotCenterToCenter`
 * of build123d `fce780c8c0` (`src/build123d/objects_sketch.py`). The steps are
 * the "Fixed spacing" of `placements_on_path` of FreeCAD `a0659e0f9d`
 * (`src/Mod/Draft/draftobjects/patharray.py`): the first copy at the start and
 * each next one `spacing` on until the course ends, on the first edge whose
 * cumulative end it does not pass. The end of the lap is its start, so no copy
 * stands there again.
 *
 * @throws {Error} If the radius or spacing is not positive or the lap is shorter
 *   than its two half circles.
 */
export function placeModelOval(
  { lap, radius }: IAutoMovieModelCourseOval,
  spacing: number | undefined,
): IModelCoursePlace[] {
  if (!(radius > 0 && radius < Infinity))
    throw new Error(`its course's radius of ${radius} is no positive length`);
  const turn: number = Math.PI * radius;
  const straight: number = lap / 2 - turn;
  if (!(straight >= 0 && straight < Infinity))
    throw new Error(
      `its course's lap of ${lap} is shorter than the ${2 * turn} of its two turns`,
    );
  if (!(spacing !== undefined && spacing > 0 && spacing < Infinity))
    throw new Error(`its spacing of ${spacing} is no positive length`);
  const count: number = checkModelCount(
    Math.max(1, Math.ceil((lap - MODEL_CLOSED) / spacing)),
  );
  return Array.from({ length: count }, (_: unknown, i: number) => {
    const distance: number = i * spacing;
    const back: boolean = distance > straight + turn;
    const travel: number = back ? distance - straight - turn : distance;
    // The far half of the lap is the near one turned half round the middle.
    const side: number = back ? -1 : 1;
    const angle: number = Math.max(0, travel - straight) / radius;
    return {
      position: {
        x: -side * radius * Math.cos(angle),
        y: 0,
        z:
          side *
          (Math.min(travel, straight) - straight / 2 + radius * Math.sin(angle)),
      },
      heading: (back ? 180 : 0) + (angle * 180) / Math.PI,
    };
  });
}
