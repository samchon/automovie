import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypePaymentHardware } from "../../models/props/instrument/AutoMovieArchetypePaymentHardware";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import { mul, sub } from "../hobby-geometry/hobbyGeometry";

type Dimension = AutoMovieArchetypePaymentHardware.Dimension;

/**
 * A card lying flat with its chip face up and chip end toward `-X`, its
 * magnetic stripe along the far edge of the underside.
 */
export function declarePaymentCard(
  params: AutoMovieArchetypePaymentHardware.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePaymentHardware.Affordance,
  Dimension
> {
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const thickness = { dimension: "thickness" } as const;
  const mass = { dimension: "mass" } as const;
  const film = mul(0.1, thickness);
  const stripe = mul(0.16, height);
  const stripeZ = mul(-0.25, height);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "paymentCard",
    name: "payment card",
    draw,
    stands: true,
    parts: [
      boxPart("card", width, thickness, height, "#2f4f8f"),
      boxPart("chip", mul(0.14, width), film, mul(0.2, height), "#d4b25c"),
      boxPart("magstripe", width, film, stripe, "#17171a"),
    ],
    connections: [
      placeAt("card", {}, { y: "min" }),
      placeAt("chip", { x: mul(-0.28, width), y: thickness }, { y: "min" }),
      placeAt("magstripe", { z: stripeZ }, { y: "max" }),
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "card",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: thickness,
        length: height,
      },
      {
        id: "chipEnd",
        kind: "socket",
        direction: "along",
        at: {
          part: "card",
          align: { x: "min" },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "magstripe",
        kind: "surface",
        direction: "normal",
        at: {
          part: "magstripe",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width,
        depth: stripe,
      },
      {
        id: "tapFace",
        kind: "surface",
        direction: "normal",
        at: {
          part: "card",
          align: { y: "max" },
          offset: { x: sub(0, mul(0.05, width)) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width,
        depth: height,
      },
    ],
    physics: { mass, material: "plastic" },
  };
}
