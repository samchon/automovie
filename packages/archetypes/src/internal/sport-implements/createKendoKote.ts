import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeKendoKote } from "../../models/sport/equipment/AutoMovieArchetypeKendoKote";
import { angleLimit } from "../authored-measures/angleLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { withReference } from "../authored-measures/withReference";
import { KENDO_KOTE_REFERENCE } from "./KENDO_KOTE_REFERENCE";
import { KENDO_KOTE_UNITS } from "./KENDO_KOTE_UNITS";
import { declareKendoKote } from "./declareKendoKote";
import { kendoRoom } from "./kendoRoom";

type Dimension = AutoMovieArchetypeKendoKote.Dimension;

const height = quantity<Dimension>("height");
const depth = quantity<Dimension>("depth");

/**
 * The kote, the padded gauntlet of kendo armour, which bends at the wrist.
 *
 * Its lesser sizes are estimated shares of its outer ones where the author
 * gives none: no source read measures them.
 */
export function createKendoKote(
  params: AutoMovieArchetypeKendoKote.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeKendoKote.Affordance, Dimension> {
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "kendoKote",
    name: "kendo kote",
    draw: withReference<Dimension>({
      family: "kendoKote",
      units: KENDO_KOTE_UNITS,
      seed,
      fixed: params,
      limits: {
        ...authoredLimits<Dimension>(KENDO_KOTE_UNITS, {
          width: "The hand goes in from side to side.",
          height: "The gauntlet reaches from the forearm to the fingertips.",
          depth: "The hand goes in from back to palm.",
          padThickness: "The gauntlet is quilted.",
          cuffLength: "The cuff covers the forearm.",
          cuffDiameter: "The forearm goes through the cuff.",
          wearReach: "The hand lies beyond the wrist.",
          strikeReach: "A strike lands before the wrist.",
          thumbDiameter: "The thumb is a tube.",
          thumbLength: "The thumb stands out of the mitten.",
          mass: "Weigh one gauntlet.",
        }),
        thumbSpread: angleLimit(0, 90, "The thumb points between the fingers' way and square to it."),
        thumbGap: angleLimit(1, 179, "The thumb's opening takes less than half the mitten."),
      },
      // Estimates, which stand until the author states the sizes.
      laws: {
        cuffLength: scaled(0.5, height),
        cuffDiameter: scaled(1.1, depth),
        wearReach: scaled(1 / 6, height),
        strikeReach: scaled(0.15, height),
        thumbDiameter: scaled(0.55, depth),
        thumbLength: scaled(0.25, height),
      },
      constraints: [
        kendoRoom({ width: 1, padThickness: -2 }, "the hand's breadth"),
        kendoRoom({ depth: 1, padThickness: -2 }, "the hand's thickness"),
        kendoRoom({ cuffDiameter: 1, padThickness: -2 }, "the forearm"),
        kendoRoom({ thumbDiameter: 1, padThickness: -2 }, "the thumb"),
        kendoRoom({ thumbLength: 1, padThickness: -1 }, "the thumb's length"),
        {
          terms: { height: 1, cuffLength: -1, thumbDiameter: -1, padThickness: -1 },
          minimum: 0,
          reason: "The mitten closes over the fingers above the thumb's opening.",
        },
        {
          terms: { cuffLength: 1, strikeReach: -1 },
          minimum: 0,
          reason: "The struck wrist lies on the cuff.",
        },
      ],
    }, KENDO_KOTE_REFERENCE),
    ...declareKendoKote(params),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "soft",
    },
  };
}
