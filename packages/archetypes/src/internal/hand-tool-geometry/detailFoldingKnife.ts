import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeFoldingKnife } from "../../models/props/tool/AutoMovieArchetypeFoldingKnife";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { extrudedForm } from "../detail-forms/extrudedForm";
import { sectionedForm } from "../detail-forms/sectionedForm";
import { FOLDING_KNIFE_SHAPE } from "./FOLDING_KNIFE_SHAPE";

type Dimension = AutoMovieArchetypeFoldingKnife.Dimension;
type Length = IDetailForm.Length<Dimension>;

/** The way in from each corner of a scale's outline. */
const INWARD: readonly (readonly [x: number, y: number])[] =
  [[1, 1], [-1, 1], [-1, -1], [0.4, -1], [-0.6, -1], [1, -1]];

/** The rounded scales of a folding knife and its flat-ground blade. */
export function detailFoldingKnife(
  { parts }: IAutoMovieModelDeclaration<AutoMovieArchetypeFoldingKnife.Affordance, Dimension>,
  stated: AutoMovieArchetypeFoldingKnife.IParams["shape"],
): AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"] {
  const { shoulder, spine, edge, tip, blunt, grind } = { ...FOLDING_KNIFE_SHAPE, ...stated };
  const quantityOf = quantity<Dimension>;
  const [blade, half] = [quantityOf("blade"), scaled(0.5, quantityOf("bladeWidth"))];
  const [ricasso, point] = [quantityOf("ricasso"), quantityOf("pointLength")];
  const [body, keen] = [scaled(0.5, quantityOf("bladeThickness")), scaled(0.5, quantityOf("edgeThickness"))];
  /** One section of the blade, its lower side `front` thick and ground from above its middle. */
  const row = (y: Length, high: number, low: number, front: Length) => {
    const z = (share: number) => scaled(low + share * (high - low), half);
    const x = (side: 1 | -1, width: Length) => scaled(side, width);
    return {
      y,
      corners: [
        [x(-1, front), z(0)], [x(1, front), z(0)], [x(1, body), z(0.62)], [x(1, body), z(0.9)],
        [x(1, scaled(0.6, body)), z(1)], [x(-1, scaled(0.6, body)), z(1)], [x(-1, body), z(0.9)], [x(-1, body), z(0.62)],
      ] as const,
    };
  };
  const nose = (share: number) => difference(blade, scaled(1 - share, point));
  return [
    ...parts.flatMap((part) => {
      const side = part.id === "scaleLeft" ? 1 : part.id === "scaleRight" ? -1 : 0;
      if (side === 0) return [];
      // The left scale's outer face lies at its lower end along the outline's own Z.
      const worked = [[0, 0.3], [0.12, 0.14], [0.35, 0.03], [0.6, 0], [1, 0]] as const;
      const form = extrudedForm<Dimension>(
        part, INWARD, scaled(0.5, quantityOf("thickness")),
        side === 1 ? worked : worked.map(([at, inset]) => [1 - at, inset] as const).reverse(),
        0.12,
      );
      return form ? [{ part: part.id, form }] : [];
    }),
    {
      part: "blade",
      form: sectionedForm<Dimension>([
        row(0, 1, -1, body),
        row(ricasso, 1, -1, body),
        row(sum(ricasso, scaled(grind, ricasso)), 1, -1, keen),
        row(nose(0), 1, -1, keen),
        row(nose(shoulder), spine, -edge, keen),
        row(blade, tip + blunt, tip - blunt, keen),
      ]),
    },
  ];
}
