import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeFoldingKnife } from "../../models/props/tool/AutoMovieArchetypeFoldingKnife";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { sectionedForm } from "../detail-forms/sectionedForm";
import { FOLDING_KNIFE_SHAPE } from "./FOLDING_KNIFE_SHAPE";

/** The flat-ground blade of a folding knife. */
export function detailFoldingKnife(
  stated: AutoMovieArchetypeFoldingKnife.IParams["shape"],
): AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"] {
  const { shoulder, spine, edge, tip, blunt, grind } = {
    ...FOLDING_KNIFE_SHAPE,
    ...stated,
  };
  const quantityOf = quantity<Dimension>;
  const [blade, half] = [
    quantityOf("blade"),
    scaled(0.5, quantityOf("bladeWidth")),
  ];
  const [ricasso, point] = [quantityOf("ricasso"), quantityOf("pointLength")];
  const [body, keen] = [
    scaled(0.5, quantityOf("bladeThickness")),
    scaled(0.5, quantityOf("edgeThickness")),
  ];
  /** One section of the blade, its lower side `front` thick and ground from above its middle. */
  const row = (y: Length, high: Length, low: Length, front: Length) => {
    const z = (share: number) => scaled(sum(low, scaled(share, difference(high, low))), half);
    const x = (side: 1 | -1, width: Length) => scaled(side, width);
    return {
      y,
      corners: [
        [x(-1, front), z(0)], [x(1, front), z(0)], [x(1, body), z(0.62)], [x(1, body), z(0.9)],
        [x(1, scaled(0.6, body)), z(1)], [x(-1, scaled(0.6, body)), z(1)], [x(-1, body), z(0.9)], [x(-1, body), z(0.62)],
      ] as const,
    };
  };
  const nose = (share: number) => difference(blade, scaled(difference<Dimension>(1, share), point));
  return [
    {
      part: "blade",
      form: sectionedForm<Dimension>([
        row(0, 1, -1, body),
        row(ricasso, 1, -1, body),
        row(sum(ricasso, scaled(grind, ricasso)), 1, -1, keen),
        row(nose(0), 1, -1, keen),
        row(nose(shoulder), spine, scaled<Dimension>(-1, edge), keen),
        row(blade, sum<Dimension>(tip, blunt), difference<Dimension>(tip, blunt), keen),
      ]),
    },
  ];
}
type Dimension = AutoMovieArchetypeFoldingKnife.Dimension;

type Length = IDetailForm.Length<Dimension>;
