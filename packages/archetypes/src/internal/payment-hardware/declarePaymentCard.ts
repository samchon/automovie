import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypePaymentHardware } from "../../models/props/instrument/AutoMovieArchetypePaymentHardware";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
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
  build: AutoMovieArchetypePaymentHardware.IBuild,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePaymentHardware.Affordance,
  Dimension
> {
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const thickness = quantity<Dimension>("thickness");
  const film = scaled(build.film, thickness);
  const card = roundedOutline(width, height, scaled(build.corner, height));
  const patch = (on: AutoMovieArchetypePaymentHardware.IPatch) =>
    rectangleOutline<Dimension>(
      scaled(on.width, width),
      scaled(on.height, height),
      {
        x: scaled(on.x, width),
        y: scaled(on.y, height),
      },
    );
  const chip = patch(build.chip);
  const stripe = patch(build.stripe);
  const front = { y: scaled(1 - build.film / 2, thickness) };
  const back = { y: scaled(build.film / 2, thickness) };
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "paymentCard",
    name: "payment card",
    draw,
    stands: true,
    parts: [
      extrudedPart(
        "card",
        card,
        scaled(1 - 2 * build.film, thickness),
        "#2f4f8f",
      ),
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
    sites: touching([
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
          offset: {
            x: scaled(build.stripe.x, width),
            z: scaled(build.stripe.y, height),
          },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: scaled(build.stripe.width, width),
        depth: scaled(build.stripe.height, height),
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
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "plastic" },
  };
}
