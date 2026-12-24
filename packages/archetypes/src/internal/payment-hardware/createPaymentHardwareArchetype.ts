import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePaymentHardware } from "../../models/props/instrument/AutoMovieArchetypePaymentHardware";
import { authoredKindDraw } from "../device-parts/authoredKindDraw";
import { PAYMENT_BUILD } from "./PAYMENT_BUILD";
import { PAYMENT_UNITS } from "./PAYMENT_UNITS";
import { declareCardTerminal } from "./declareCardTerminal";
import { declarePaymentCard } from "./declarePaymentCard";

/** A payment card or a card terminal. */
export function createPaymentHardwareArchetype(
  params: AutoMovieArchetypePaymentHardware.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePaymentHardware.Affordance,
  Dimension
> {
  const {
    location: _location,
    id: _id,
    kind,
    build: stated,
    colors: _colors,
    ...sizes
  } = params;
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
    kind,
    sizes,
    seed,
    [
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
  const build: AutoMovieArchetypePaymentHardware.IBuild = {
    ...PAYMENT_BUILD,
    ...stated,
  };
  return kind === "paymentCard"
    ? declarePaymentCard(params, draw, build)
    : declareCardTerminal(params, draw, build);
}

type Dimension = AutoMovieArchetypePaymentHardware.Dimension;
