import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeCello } from "../../models/music/AutoMovieArchetypeCello";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import { add, mul, sub } from "../hobby-geometry/hobbyGeometry";

type Dimension = AutoMovieArchetypeCello.Dimension;

/**
 * A cello standing on its endpin, belly toward `+Z`, the player behind it. The
 * highest string is on `+X`, the player's left.
 */
export function declareCelloBody(
  params: AutoMovieArchetypeCello.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeCello.Affordance, Dimension> {
  const bodyLength = { dimension: "bodyLength" } as const;
  const lowerBout = { dimension: "lowerBout" } as const;
  const waist = { dimension: "waist" } as const;
  const upperBout = { dimension: "upperBout" } as const;
  const bodyDepth = { dimension: "bodyDepth" } as const;
  const neckLength = { dimension: "neckLength" } as const;
  const neckWidth = { dimension: "neckWidth" } as const;
  const endpinLength = { dimension: "endpinLength" } as const;
  const bridgeHeight = { dimension: "bridgeHeight" } as const;
  const stringSpacing = { dimension: "stringSpacing" } as const;
  const mass = { dimension: "mass" } as const;
  const halfLower = mul(0.5, lowerBout);
  const halfUpper = mul(0.5, upperBout);
  const halfWaist = mul(0.5, waist);
  const up = (share: number) => mul<Dimension>(share, bodyLength);
  const right = (x: ReturnType<typeof mul<Dimension>>, share: number) => ({ x, y: up(share) });
  const left = (x: ReturnType<typeof mul<Dimension>>, share: number) => ({ x: mul<Dimension>(-1, x), y: up(share) });
  const thin = mul(0.05, bodyDepth);
  const front = mul(0.5, bodyDepth);
  const bodyTop = add(endpinLength, bodyLength);
  const nut = add(bodyTop, neckLength);
  const bridgeY = add(endpinLength, up(0.4));
  const stringZ = add(front, bridgeHeight);
  const stringRadius = mul(0.08, stringSpacing);
  const strings = [
    { id: "string1", x: mul(1.5, stringSpacing) },
    { id: "string2", x: mul(0.5, stringSpacing) },
    { id: "string3", x: mul(-0.5, stringSpacing) },
    { id: "string4", x: mul(-1.5, stringSpacing) },
  ] as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "cello",
    name: "cello",
    draw,
    stands: true,
    parts: [
      {
        id: "body",
        shape: {
          type: "extrusion",
          outer: [
            right(mul(0.6, halfLower), 0),
            right(halfLower, 0.22),
            right(halfWaist, 0.44),
            right(halfWaist, 0.56),
            right(halfUpper, 0.78),
            right(mul(0.55, halfUpper), 1),
            left(mul(0.55, halfUpper), 1),
            left(halfUpper, 0.78),
            left(halfWaist, 0.56),
            left(halfWaist, 0.44),
            left(halfLower, 0.22),
            left(mul(0.6, halfLower), 0),
          ],
          depth: bodyDepth,
        },
        color: "#8a3d12",
      },
      boxPart("neck", neckWidth, neckLength, mul(0.3, neckWidth), "#8a3d12"),
      boxPart("scroll", neckWidth, neckWidth, neckWidth, "#5a2809"),
      boxPart("fingerboard", neckWidth, add(neckLength, up(0.45)), thin, "#17110d"),
      boxPart("bridge", mul(5, stringSpacing), mul(0.6, bridgeHeight), mul(0.3, bridgeHeight), "#d8b98a"),
      boxPart("tailpiece", mul(4, stringSpacing), up(0.2), thin, "#17110d"),
      {
        id: "endpin",
        shape: {
          type: "strut",
          radius: mul(0.2, stringSpacing),
          from: { part: null, offset: {} },
          to: { part: null, offset: { y: endpinLength } },
        },
        color: "#b9bcc2",
      },
      ...strings.map(({ id, x }) => ({
        id,
        shape: {
          type: "strut" as const,
          radius: stringRadius,
          from: { part: null, offset: { x, y: add(endpinLength, up(0.3)), z: stringZ } },
          to: { part: null, offset: { x, y: nut, z: stringZ } },
        },
        color: "#d8dbe0",
      })),
    ],
    connections: [
      placeAt("body", { y: endpinLength }, { y: "min", z: "center" }),
      placeAt("neck", { y: bodyTop, z: mul(0.25, bodyDepth) }, { y: "min" }),
      placeAt("scroll", { y: nut, z: mul(0.25, bodyDepth) }, { y: "min" }),
      placeAt("fingerboard", { y: nut, z: add(front, mul(0.5, bridgeHeight)) }, { y: "max" }),
      placeAt("bridge", { y: bridgeY, z: add(front, mul(0.5, mul(0.6, bridgeHeight))) }),
      placeAt("tailpiece", { y: add(endpinLength, up(0.1)), z: add(front, mul(0.5, thin)) }, { y: "min" }),
    ],
    sites: [
      {
        id: "endpin",
        kind: "socket",
        direction: "along",
        at: {
          part: "endpin",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      ...([
        { id: "upperBoutLeft", x: halfUpper, out: 1 },
        { id: "upperBoutRight", x: sub(0, halfUpper), out: -1 },
      ] as const).map(({ id, x, out }) => ({
        id,
        kind: "surface" as const,
        direction: "normal" as const,
        at: {
          part: "body",
          offset: { x, y: up(0.78) },
          facing: { out: { x: out, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        width: up(0.15),
        depth: bodyDepth,
      })),
      {
        id: "chestContact",
        kind: "surface",
        direction: "normal",
        at: {
          part: "body",
          offset: { y: up(0.9), z: sub(0, front) },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: upperBout,
        depth: up(0.15),
      },
      {
        id: "neck",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "neck",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "precision",
        aperture: neckWidth,
        length: neckLength,
      },
      {
        id: "fingerboard",
        kind: "surface",
        direction: "normal",
        at: {
          part: "fingerboard",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: neckWidth,
        depth: neckLength,
      },
      {
        id: "bridge",
        kind: "surface",
        direction: "normal",
        at: {
          part: "bridge",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: mul(5, stringSpacing),
        depth: mul(0.6, bridgeHeight),
      },
      ...strings.map(({ id }) => ({
        id,
        kind: "bar" as const,
        symmetry: "none" as const,
        at: {
          part: id,
          axes: "model" as const,
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "precision" as const,
        aperture: mul<Dimension>(2, stringRadius),
        length: add(up(0.6), neckLength),
      })),
    ],
    physics: { mass, material: "wood" },
  };
}
