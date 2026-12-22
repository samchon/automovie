import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypePaymentHardware } from "../../models/props/instrument/AutoMovieArchetypePaymentHardware";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { cardPart } from "../device-parts/cardPart";
import { extrudedPart } from "../device-parts/extrudedPart";
import { placeAt } from "../device-parts/placeAt";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import { roundedOutline } from "../device-parts/roundedOutline";

type Dimension = AutoMovieArchetypePaymentHardware.Dimension;

/** Lays a plate drawn upright level, its outline's `+Y` toward `+Z`. */
const LEVEL = { x: 90 } as const;

/**
 * A card lying flat with its chip face up and chip end toward `-X`, its
 * magnetic stripe along the far edge of the underside. The chip and the stripe
 * lie flush in the two laminates, so the card is as thick as stated everywhere.
 */
export function declarePaymentCard(
  params: AutoMovieArchetypePaymentHardware.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePaymentHardware.Affordance,
  Dimension
> {
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const thickness = quantity<Dimension>("thickness");
  const film = scaled(0.1, thickness);
  const card = roundedOutline(width, height, scaled(0.06, height));
  const chip = rectangleOutline(scaled(0.14, width), scaled(0.2, height), {
    x: scaled(-0.28, width),
    y: 0,
  });
  const stripeWidth = scaled(0.98, width);
  const stripeHeight = scaled(0.2, height);
  const stripe = rectangleOutline(stripeWidth, stripeHeight, {
    x: 0,
    y: scaled(-0.3, height),
  });
  const front = { y: scaled(0.95, thickness) };
  const back = { y: scaled(0.05, thickness) };
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "paymentCard",
    name: "payment card",
    draw,
    stands: true,
    parts: [
      cardPart("card", width, height, scaled(0.8, thickness), "#2f4f8f"),
      extrudedPart("front", card, film, "#35589e", [chip]),
      extrudedPart("chip", chip, film, "#d4b25c"),
      extrudedPart("back", card, film, "#35589e", [stripe]),
      extrudedPart("magstripe", stripe, film, "#17171a"),
    ],
    connections: [
      placeAt("card", { y: scaled(0.5, thickness) }, undefined, LEVEL),
      placeAt("front", front, undefined, LEVEL),
      placeAt("chip", front, undefined, LEVEL),
      placeAt("back", back, undefined, LEVEL),
      placeAt("magstripe", back, undefined, LEVEL),
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "card",
          align: { x: "max" },
          axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "precision",
        aperture: thickness,
        length: scaled(0.8, height),
      },
      {
        id: "chipEnd",
        kind: "socket",
        direction: "along",
        at: {
          part: "card",
          align: { x: "min" },
          axes: "model",
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "magstripe",
        kind: "surface",
        direction: "normal",
        at: {
          part: null,
          offset: { z: scaled(-0.3, height) },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: stripeWidth,
        depth: stripeHeight,
      },
      {
        id: "tapFace",
        kind: "surface",
        direction: "normal",
        at: {
          part: null,
          offset: { y: thickness },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width,
        depth: height,
      },
    ],
    physics: { mass: quantity<Dimension>("mass"), material: "plastic" },
  };
}
