import type { IAutoMoviePartUse } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { STOCK_ROUGHNESS } from "../authored-measures/STOCK_ROUGHNESS";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import { layeredForm } from "../detail-forms/layeredForm";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { chosenBySize } from "../part-templates/chosenBySize";
import { placedPort } from "../part-templates/placedPort";

/**
 * The fixed stack vanishes when the selector takes the last plate. Its guide remains.
 * Select before binding the solid so an empty guide has neither a zero-height box nor mass.
 */
export function restingStack(
  kg: IStandingBodies.Measure,
  width: IStandingBodies.Measure,
  height: IStandingBodies.Measure,
  depth: IStandingBodies.Measure,
  color: string,
  plates: number,
): IAutoMoviePartUse {
  const mount = placedPort({ accepts: "base" });
  const solid = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width, height, depth },
      weight: { type: "measured", kg: { dimension: "remainingKg" } },
      material: "steel",
      color,
      roughness: STOCK_ROUGHNESS,
    },
    ports: { base: mount },
    drawing: layeredForm(plates, APPARATUS_DRESSES.sheetY),
  });
  return AutoMovieArchetypePart.use(AutoMovieArchetypePart.assemble({
    base: "guide",
    uses: {
      guide: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({ base: mount, seat: placedPort({}) })),
      plates: AutoMovieArchetypePart.use(solid, { when: { axis: "stack", option: "loaded" } }),
    },
    joins: { seat: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("guide", "seat"), AutoMovieArchetypePart.ref("plates", "base")) },
    ports: { base: AutoMovieArchetypePart.ref("guide", "base") },
  }), chosenBySize({
    family: "restingStack",
    axis: "stack",
    zero: "empty",
    more: "loaded",
    dimension: "remainingKg",
    unit: "kg",
    size: kg,
    source: "The selector raises the entire stack, or leaves plates of positive mass.",
  }));
}
