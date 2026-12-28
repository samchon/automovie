import type { IAutoMoviePartUse } from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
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
  const solid = A.leaf({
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
  return A.use(A.assemble({
    base: "guide",
    uses: {
      guide: A.use(A.frame({ base: mount, seat: placedPort({}) })),
      plates: A.use(solid, { when: { axis: "stack", option: "loaded" } }),
    },
    joins: { seat: A.fixed(A.ref("guide", "seat"), A.ref("plates", "base")) },
    ports: { base: A.ref("guide", "base") },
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
