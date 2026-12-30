import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

type Dimension = AutoMovieArchetypeArmour.Dimension;

/** How many lames each part is made of. A design choice. */
const LAMES = { hand: 3, fingers: 4, thumb: 3 } as const;

/** The back, the mitten and the thumb of a gauntlet as lames, each of which slips under the next one up. */
export function drawGauntlet(): readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, Dimension>[] {
  const wall = { dimension: "thickness" } as const;
  // Half a wall is what one lame lies deeper than the other.
  const section = (inset: IAutoMovieModelDeclaration.IExpression<Dimension>) => {
    const half = [1, scaled<Dimension>(scaled<Dimension>(-1, inset), wall)] as const;
    return {
      type: "rectangle" as const,
      half: [half, half] as const,
      round: scaled<Dimension>(3, wall),
    };
  };
  return Object.entries(LAMES).map((
    [part, count],
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, Dimension> => ({
    part,
    form: {
      type: "finish",
      bodies: [{
        form: {
          type: "drawn",
          axis: "y",
          stations: Array.from({ length: count }, (_, lame) => [
            { at: quotient<Dimension>(lame, count), section: section(0) },
            { at: quotient<Dimension>(sum<Dimension>(lame, 0.92), count), section: section(0.5) },
            {
              at: quotient<Dimension>(sum<Dimension>(lame, 1), count),
              section: section(scaled<Dimension>(0.5, {
                operator: ">", left: count, right: sum<Dimension>(lame, 1),
              })),
            },
          ]).flat(),
          hollows: [{ section: section(1) }],
        },
      }],
    },
  }));
}
