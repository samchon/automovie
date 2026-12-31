import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawingFinish,
} from "@automovie/interface";

import type { AutoMovieArchetypeClinicalMedical } from "../../../../../templates/props/AutoMovieArchetypeClinicalMedical";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

type Share = IAutoMovieModelDeclaration.IExpression<never>;

const scale = scaled<never>;
const subtract = difference<never>;
const add = sum<never>;

/** The turned wall starts above the diaphragm and ends at the mouth of the bell. */
export function clinicalChestDrawing(
  { neck, bell, cup, heights: { disc, rim, waist, bell: top } }: AutoMovieArchetypeClinicalMedical.IChestpiece,
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawingFinish, never> {
  const at = (height: Share): Share => ({
    operator: "/",
    left: subtract(height, disc),
    right: subtract(top, disc),
  });
  const shoulder = add(scale(0.6, rim), scale(0.4, waist[0]));
  const flare = add(scale(0.6, waist[1]), scale(0.4, top));
  return {
    type: "finish",
    unit: "x",
    bodies: [{
      form: {
        type: "turned",
        axis: "y",
        meridian: [
          [0.96, 0],
          [1, 0.04],
          [1, subtract(at(rim), 0.05)],
          [0.95, at(rim)],
          [add(neck, scale(0.2, subtract(1, neck))), at(shoulder)],
          [neck, at(waist[0])],
          [neck, at(waist[1])],
          [add(scale(0.4, neck), scale(0.6, bell)), at(flare)],
          [bell, 0.92],
          [scale(0.98, bell), 1],
          [scale(1.02, cup), 1],
          [cup, 0.96],
          [scale(0.6, cup), at(scale(0.5, add(waist[1], top)))],
          [scale(0.2, cup), at(waist[1])],
          [0, at(waist[1])],
        ],
      },
    }],
  };
}
