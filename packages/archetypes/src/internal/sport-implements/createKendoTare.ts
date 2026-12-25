import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeKendoTare } from "../../models/sport/equipment/AutoMovieArchetypeKendoTare";
import { angleLimit } from "../authored-measures/angleLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { withReference } from "../authored-measures/withReference";
import { KENDO_TARE_REFERENCE } from "./KENDO_TARE_REFERENCE";
import { KENDO_TARE_UNITS } from "./KENDO_TARE_UNITS";
import { declareKendoTare } from "./declareKendoTare";
import { kendoRoom } from "./kendoRoom";

type Dimension = AutoMovieArchetypeKendoTare.Dimension;

const width = quantity<Dimension>("width");
const height = quantity<Dimension>("height");

/**
 * The tare, the waist guard of kendo armour: a belt with three front flaps and two behind their gaps.
 *
 * Its lesser sizes are authored shares of its outer ones where the author gives none:
 * no source read measures them.
 */
export function createKendoTare(
  params: AutoMovieArchetypeKendoTare.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeKendoTare.Affordance, Dimension> {
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "kendoTare",
    name: "kendo tare",
    draw: withReference<Dimension>({
      family: "kendoTare",
      units: KENDO_TARE_UNITS,
      seed,
      fixed: params,
      limits: {
        ...authoredLimits<Dimension>(KENDO_TARE_UNITS, {
          width: "The belt goes round the abdomen.",
          height: "The flaps hang over the thighs.",
          depth: "The belt is quilted.",
          padThickness: "A flap is quilted.",
          beltHeight: "The belt has a height.",
          flapWidth: "A flap covers a thigh.",
          rearFlapWidth: "A rear flap covers the gap before it.",
          rearFlapHeight: "A rear flap hangs from the belt.",
          mass: "Weigh the waist guard.",
        }),
        beltTurn: angleLimit(0, 90, "A side of the belt turns at most back along the hip."),
      },
      // Estimates, which stand until the author states the sizes.
      laws: {
        beltHeight: scaled(0.2, height),
        flapWidth: scaled(0.3, width),
        rearFlapWidth: scaled(0.25, width),
        rearFlapHeight: scaled(0.8, height),
      },
      constraints: [
        kendoRoom({ depth: 1, padThickness: -1 }, "the abdomen behind the rear flaps"),
        {
          terms: { width: 1, flapWidth: -3 },
          minimum: 0,
          reason: "The three front flaps hang side by side along the belt.",
        },
      ],
    }, KENDO_TARE_REFERENCE),
    ...declareKendoTare(params),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "soft",
    },
  };
}
