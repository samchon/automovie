import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeScissors } from "../../models/props/tool/AutoMovieArchetypeScissors";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";

/** The round finger rings of a pair of scissors. */
export function detailScissors(): Drawings {
  const wire = scaled(0.5, quantity<Dimension>("bow"));
  const middle = [1, scaled(-1, wire)] as const;
  // A round wire bent to a ring about Z, as wide as the bow. Lengths beside the shares are metres.
  const bow: Drawings[number]["form"] = {
    type: "finish",
    bodies: [
      {
        form: {
          type: "swept",
          spine: {
            type: "arc",
            axis: "z",
            from: 0,
            to: 360,
            half: [middle, middle],
          },
          stations: [
            {
              at: 0,
              section: {
                type: "ellipse",
                half: [
                  [0, scaled(0.5, quantity<Dimension>("bowHeight"))],
                  [0, wire],
                ],
              },
            },
          ],
        },
      },
    ],
  };
  return [
    { part: "ring-finger", form: bow },
    { part: "ring-thumb", form: bow },
  ];
}
type Dimension = AutoMovieArchetypeScissors.Dimension;

type Drawings = AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"];
