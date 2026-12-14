import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { CAR_BANDS_DATA_SHARED } from "./CAR_BANDS_DATA_SHARED";
import { CAR_RECIPE_BACK_DEPTH } from "./CAR_RECIPE_BACK_DEPTH";
import { CAR_RECIPE_BACK_HEIGHT } from "./CAR_RECIPE_BACK_HEIGHT";
import { CAR_RECIPE_BACK_OFFSET } from "./CAR_RECIPE_BACK_OFFSET";
import { CAR_RECIPE_PARTITION } from "./CAR_RECIPE_PARTITION";

/**
 * Last seating reference ahead of the partition's load face in metres.
 *
 * The upper rear corner reaches farthest aft at 30 degrees, since the
 * reach increases up to atan(height / depth). Reserve the whole band
 * plus 10 mm of running clearance even with a fixed upright back.
 */
export const CAR_RECIPE_PARTITION_SEAT: number =
  CAR_RECIPE_PARTITION + CAR_RECIPE_BACK_OFFSET + 0.01 +
  CAR_RECIPE_BACK_HEIGHT * Math.sin(CAR_BANDS_DATA_SHARED.recline.maximum * AutoMovieArchetypeUnits.DEGREE) +
  CAR_RECIPE_BACK_DEPTH * Math.cos(CAR_BANDS_DATA_SHARED.recline.maximum * AutoMovieArchetypeUnits.DEGREE);
