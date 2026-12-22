import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePaymentHardware } from "../../models/props/instrument/AutoMovieArchetypePaymentHardware";
import { authoredKindDraw } from "../device-parts/authoredKindDraw";
import { PAYMENT_UNITS } from "./PAYMENT_UNITS";
import { declareCardTerminal } from "./declareCardTerminal";
import { declarePaymentCard } from "./declarePaymentCard";

type Dimension = AutoMovieArchetypePaymentHardware.Dimension;

/** A payment card or a card terminal. */
export function createPaymentHardwareArchetype(
  params: AutoMovieArchetypePaymentHardware.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePaymentHardware.Affordance,
  Dimension
> {
  const draw = authoredKindDraw<
    Dimension,
    AutoMovieArchetypePaymentHardware.Kind
  >(
    "paymentHardware",
    PAYMENT_UNITS,
    {
      paymentCard: ["width", "height", "thickness", "mass"],
      cardTerminal: [
        "width",
        "depth",
        "height",
        "keySize",
        "keyPitch",
        "travel",
        "slotWidth",
        "mass",
      ],
    },
    params.kind,
    params,
    seed,
    [
      {
        terms: { keyPitch: 1, keySize: -1.1 },
        minimum: 0,
        reason: "Neighbouring keys stand apart.",
      },
      {
        terms: { width: 0.88, keyPitch: -2, keySize: -1 },
        minimum: 0,
        reason: "Three columns of keys fit beside the swipe slot.",
      },
      {
        terms: { depth: 0.5, keyPitch: -4, keySize: -0.5 },
        minimum: 0,
        reason: "Four rows of keys fit in front of the screen.",
      },
      {
        terms: { width: 1, slotWidth: -1.1 },
        minimum: 0,
        reason: "The chip slot has a wall on each side.",
      },
      {
        terms: { slotWidth: 1 },
        // The height ISO/IEC 7810 gives an ID-1 card.
        minimum: 0.05398,
        reason: "A card's short side enters the chip slot.",
      },
    ],
  );
  return params.kind === "paymentCard"
    ? declarePaymentCard(params, draw)
    : declareCardTerminal(params, draw);
}
