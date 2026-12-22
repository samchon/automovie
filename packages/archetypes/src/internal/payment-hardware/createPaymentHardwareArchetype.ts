import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePaymentHardware } from "../../models/props/instrument/AutoMovieArchetypePaymentHardware";
import { authoredKindDraw } from "../device-parts/authoredKindDraw";
import { declareCardTerminal } from "./declareCardTerminal";
import { declarePaymentCard } from "./declarePaymentCard";
import { PAYMENT_UNITS } from "./PAYMENT_UNITS";

type Dimension = AutoMovieArchetypePaymentHardware.Dimension;

/** A payment card or a card terminal. */
export function createPaymentHardwareArchetype(
  params: AutoMovieArchetypePaymentHardware.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePaymentHardware.Affordance,
  Dimension
> {
  const draw = authoredKindDraw<Dimension, AutoMovieArchetypePaymentHardware.Kind>(
    "paymentHardware",
    PAYMENT_UNITS,
    {
      paymentCard: ["width", "height", "thickness", "mass"],
      cardTerminal: ["width", "depth", "height", "keySize", "keyPitch", "travel", "slotWidth", "mass"],
    },
    params.kind,
    params,
    seed,
    params.kind === "cardTerminal"
      ? [
          { terms: { keyPitch: 1, keySize: -1 }, minimum: 0, reason: "Neighbouring keys do not overlap." },
          { terms: { width: 1, keyPitch: -2, keySize: -1 }, minimum: 0, reason: "Three columns of keys fit the body." },
          { terms: { depth: 0.63, keyPitch: -4, keySize: -0.5 }, minimum: 0, reason: "Four rows of keys fit in front of the screen." },
          { terms: { width: 1, slotWidth: -1 }, minimum: 0, reason: "The card slots fit the body." },
        ]
      : [],
  );
  return params.kind === "paymentCard"
    ? declarePaymentCard(params, draw)
    : declareCardTerminal(params, draw);
}
