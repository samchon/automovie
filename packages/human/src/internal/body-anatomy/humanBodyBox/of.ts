import type { IAutoMovieHumanBodyBox, IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import { LEVELS } from "./LEVELS";
import { FIELDS } from "./FIELDS";
import { range } from "./range";

export function of(
  measures: IAutoMovieHumanBodyMeasures,
): IAutoMovieHumanBodyBox.IBox[] {
  return LEVELS.map(
    (level: IAutoMovieHumanBodyBox.Level): IAutoMovieHumanBodyBox.IBox => {
      const fields: IAutoMovieHumanBodyBox.IFields = FIELDS[level];
      const breadth: number = measures[fields.breadth];
      const depth: number = measures[fields.depth];
      const girth: number = measures[fields.girth];
      const [rhombus, box] = range(breadth, depth);
      const tape: number = Math.min(box, Math.max(rhombus, girth));
      return {
        level,
        breadth,
        depth,
        girth,
        rhombus,
        box,
        tape,
        fullness: (tape - rhombus) / (box - rhombus),
      };
    },
  );
}
