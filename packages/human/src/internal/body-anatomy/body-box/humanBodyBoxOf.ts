import type {
  IAutoMovieHumanBodyBox,
  IAutoMovieHumanBodyMeasures,
} from "@automovie/interface";

import { HUMAN_BODY_BOX_FIELDS } from "./HUMAN_BODY_BOX_FIELDS";
import { HUMAN_BODY_BOX_LEVELS } from "./HUMAN_BODY_BOX_LEVELS";
import { humanBodyBoxRange } from "./humanBodyBoxRange";

/**
 * Each level's box from resolved measures.
 *
 * @param measures A person's resolved measures.
 */
export function humanBodyBoxOf(
  measures: IAutoMovieHumanBodyMeasures,
): IAutoMovieHumanBodyBox.IBox[] {
  return HUMAN_BODY_BOX_LEVELS.map(
    (level: IAutoMovieHumanBodyBox.Level): IAutoMovieHumanBodyBox.IBox => {
      const fields: IAutoMovieHumanBodyBox.IFields = HUMAN_BODY_BOX_FIELDS[level];
      const breadth: number = measures[fields.breadth];
      const depth: number = measures[fields.depth];
      const girth: number = measures[fields.girth];
      const [rhombus, box] = humanBodyBoxRange(breadth, depth);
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
