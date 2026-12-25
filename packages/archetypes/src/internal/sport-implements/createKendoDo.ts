import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeKendoDo } from "../../models/sport/equipment/AutoMovieArchetypeKendoDo";
import { angleLimit } from "../authored-measures/angleLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { withReference } from "../authored-measures/withReference";
import { KENDO_DO_REFERENCE } from "./KENDO_DO_REFERENCE";
import { KENDO_DO_UNITS } from "./KENDO_DO_UNITS";
import { declareKendoDo } from "./declareKendoDo";
import { kendoRoom } from "./kendoRoom";

type Dimension = AutoMovieArchetypeKendoDo.Dimension;

const width = quantity<Dimension>("width");
const height = quantity<Dimension>("height");

/**
 * The do, the breastplate of kendo armour, with the padded chest that stands on its plate.
 *
 * Its lesser sizes are authored shares of its outer ones where the author gives none:
 * no source read measures them.
 */
export function createKendoDo(
  params: AutoMovieArchetypeKendoDo.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeKendoDo.Affordance, Dimension> {
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "kendoDo",
    name: "kendo do",
    draw: withReference<Dimension>({
      family: "kendoDo",
      units: KENDO_DO_UNITS,
      seed,
      fixed: params,
      limits: {
        ...authoredLimits<Dimension>(KENDO_DO_UNITS, {
          width: "The trunk goes in from flank to flank.",
          height: "The breastplate covers the belly and the chest.",
          depth: "The front stands before the trunk.",
          padThickness: "The plate has a thickness.",
          plateHeight: "The plate covers the belly.",
          wrap: "The sides reach round the flanks.",
          mass: "Weigh the breastplate.",
        }),
        chestArc: angleLimit(1, 180, "The chest covers a part of the plate's half round."),
      },
      // Estimates, which stand until the author states the sizes.
      laws: {
        plateHeight: scaled(0.62, height),
        wrap: scaled(0.45, width),
      },
      constraints: [
        kendoRoom({ width: 1, padThickness: -2 }, "the trunk's breadth"),
        kendoRoom({ wrap: 1, padThickness: -1 }, "the trunk's front"),
        {
          terms: { height: 1, plateHeight: -1 },
          minimum: 0,
          reason: "The chest stands on the plate.",
        },
      ],
    }, KENDO_DO_REFERENCE),
    ...declareKendoDo(params),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "soft",
    },
  };
}
