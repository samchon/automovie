import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeKendoMen } from "../../models/sport/equipment/AutoMovieArchetypeKendoMen";
import { angleLimit } from "../authored-measures/angleLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { withReference } from "../authored-measures/withReference";
import { KENDO_MEN_REFERENCE } from "./KENDO_MEN_REFERENCE";
import { KENDO_MEN_UNITS } from "./KENDO_MEN_UNITS";
import { declareKendoMen } from "./declareKendoMen";
import { kendoRoom } from "./kendoRoom";

type Dimension = AutoMovieArchetypeKendoMen.Dimension;

const width = quantity<Dimension>("width");
const height = quantity<Dimension>("height");
const depth = quantity<Dimension>("depth");

/**
 * The men, the helmet of kendo armour, with its grille, shoulder flaps and throat flap.
 *
 * Its lesser sizes are authored shares of its outer ones where the author gives none:
 * no source read measures them.
 */
export function createKendoMen(
  params: AutoMovieArchetypeKendoMen.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeKendoMen.Affordance, Dimension> {
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "kendoMen",
    name: "kendo men",
    draw: withReference<Dimension>({
      family: "kendoMen",
      units: KENDO_MEN_UNITS,
      seed,
      fixed: params,
      limits: {
        ...authoredLimits<Dimension>(KENDO_MEN_UNITS, {
          width: "The head goes in from ear to ear.",
          height: "The helmet reaches from the throat to the crown.",
          depth: "The head goes in from brow to nape.",
          padThickness: "The shell is quilted.",
          crownHeight: "The shell covers the head above the brow.",
          grilleHeight: "The grille covers the face.",
          grilleBulge: "The grille stands clear of the face.",
          throatWidth: "The flap covers the throat.",
          shoulderLength: "A flap hangs over the shoulder.",
          shoulderDepth: "A flap covers the shoulder.",
          mass: "Weigh the helmet.",
        }),
        shoulderSpread: angleLimit(0, 90, "A shoulder flap hangs between straight down and level."),
      },
      laws: {
        crownHeight: scaled(0.4, height),
        grilleHeight: scaled(0.4, height),
        grilleBulge: scaled(0.15, depth),
        throatWidth: scaled(0.4, width),
        shoulderLength: scaled(2 / 3, height),
        shoulderDepth: scaled(0.4, depth),
      },
      constraints: [
        kendoRoom({ width: 1, padThickness: -2 }, "the head's breadth"),
        kendoRoom({ depth: 1, grilleBulge: -1, padThickness: -2 }, "the head's length"),
        {
          terms: { height: 1, crownHeight: -1, grilleHeight: -1, barDiameter: -0.5 },
          minimum: 0,
          reason: "The throat flap hangs below the grille.",
        },
        {
          terms: { shoulderSpread: 1, shoulderSwing: 1 },
          maximum: 90,
          reason: "A shoulder flap lifts until it is level.",
        },
      ],
    }, KENDO_MEN_REFERENCE),
    ...declareKendoMen(params),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "soft",
    },
  };
}
