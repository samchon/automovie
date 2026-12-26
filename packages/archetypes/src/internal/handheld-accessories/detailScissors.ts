import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeScissors } from "../../models/props/tool/AutoMovieArchetypeScissors";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { extrudedForm } from "../detail-forms/extrudedForm";

type Dimension = AutoMovieArchetypeScissors.Dimension;

/**
 * The way in from each corner of the half whose ring lies toward `+X`: the shank, the ground
 * edge, the point and the back.
 */
const INWARD: readonly (readonly [x: number, y: number])[] =
  [[0.3, 0.1], [-0.3, 0.1], [-0.4, 0], [-1.2, 0], [-0.5, -1], [0.2, -1], [0.4, 0]];

/** The ground blades and the round finger rings of a pair of scissors. */
export function detailScissors(
  { parts }: IAutoMovieModelDeclaration<AutoMovieArchetypeScissors.Affordance, Dimension>,
): AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"] {
  const overlap = quantity<Dimension>("overlap");
  const ring = quantity<Dimension>("ring");
  const outer = sum(ring, scaled(2, quantity<Dimension>("bow")));
  const bow = Sketch.group<Dimension>([{
    form: ROUND_DRESSES.ring<Dimension>({
      size: { x: outer, y: quantity("bowHeight"), z: outer },
      bore: scaled(0.5, ring),
    }) as IDetailForm.Body<Dimension>["form"],
    turn: { x: 90 },
  }]);
  return parts.flatMap((part) => {
    if (part.id.startsWith("ring-")) return [{ part: part.id, form: bow }];
    // Each half is flat on the side of the other one, and its outer side is ground.
    const form = part.id === "blade-lower"
      ? extrudedForm<Dimension>(part, INWARD, overlap, [[0, 0], [0.45, 0], [1, 0.3]])
      : part.id === "blade-upper"
        ? extrudedForm<Dimension>(
            part, INWARD.map(([x, y]) => [-x, y] as const).reverse(), overlap, [[0, 0.3], [0.55, 0], [1, 0]],
          )
        : undefined;
    return form ? [{ part: part.id, form }] : [];
  });
}
