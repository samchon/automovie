import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeWindInstrument } from "../../models/music/AutoMovieArchetypeWindInstrument";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { add, mul, sub } from "../hobby-geometry/hobbyGeometry";

type Dimension = AutoMovieArchetypeWindInstrument.Dimension;

/**
 * A saxophone held upright facing `+Z`: the body widens downward, the bow turns
 * it back up into the bell at `+Z`, and the neck reaches back to the player at
 * `-Z`.
 */
export function declareSaxophone(
  params: AutoMovieArchetypeWindInstrument.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWindInstrument.Affordance,
  Dimension
> {
  const bodyLength = { dimension: "bodyLength" } as const;
  const bodyDiameter = { dimension: "bodyDiameter" } as const;
  const neckDiameter = { dimension: "neckDiameter" } as const;
  const neckLength = { dimension: "neckLength" } as const;
  const bellDiameter = { dimension: "bellDiameter" } as const;
  const bellLength = { dimension: "bellLength" } as const;
  const keyDiameter = { dimension: "keyDiameter" } as const;
  const mass = { dimension: "mass" } as const;
  const bellZ = add(mul(0.5, bodyDiameter), mul(0.5, bellDiameter));
  const neckEnd = sub(0, neckLength);
  const neckTop = add(bodyLength, mul(0.3, neckLength));
  const keyZ = mul(0.5, bodyDiameter);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "saxophone",
    name: "saxophone",
    draw,
    stands: true,
    parts: [
      {
        id: "body",
        shape: {
          type: "tube",
          segments: 24,
          stations: [
            { y: 0, outer: mul(0.5, bodyDiameter) },
            { y: bodyLength, outer: mul(0.5, neckDiameter) },
          ],
        },
        color: "#c8a24a",
      },
      {
        id: "bow",
        shape: {
          type: "strut",
          radius: mul(0.5, bodyDiameter),
          from: { part: null, offset: { y: 0 } },
          to: { part: null, offset: { y: 0, z: bellZ } },
          round: true,
        },
        color: "#c8a24a",
      },
      {
        id: "bell",
        shape: {
          type: "tube",
          segments: 32,
          stations: [
            { y: 0, outer: mul(0.5, bodyDiameter), inner: mul(0.45, bodyDiameter) },
            { y: bellLength, outer: mul(0.5, bellDiameter), inner: mul(0.47, bellDiameter) },
          ],
        },
        color: "#d7b566",
      },
      {
        id: "neck",
        shape: {
          type: "strut",
          radius: mul(0.5, neckDiameter),
          from: { part: null, offset: { y: bodyLength } },
          to: { part: null, offset: { y: neckTop, z: neckEnd } },
          round: true,
        },
        color: "#c8a24a",
      },
      roundPart("mouthpiece", mul(0.6, neckDiameter), mul(0.25, neckLength), "#17171a"),
      roundPart("leftKeys", mul(0.5, keyDiameter), mul(0.4, keyDiameter), "#e8e9ec"),
      roundPart("rightKeys", mul(0.5, keyDiameter), mul(0.4, keyDiameter), "#e8e9ec"),
    ],
    connections: [
      placeAt("body", {}, { y: "min" }),
      placeAt("bell", { z: bellZ }, { y: "min" }),
      placeAt("mouthpiece", { y: neckTop, z: neckEnd }, undefined, { x: -90 }),
      placeAt("leftKeys", { y: mul(0.68, bodyLength), z: keyZ }, undefined, { x: 90 }),
      placeAt("rightKeys", { y: mul(0.35, bodyLength), z: keyZ }, undefined, { x: 90 }),
    ],
    sites: [
      {
        id: "mouthpiece",
        kind: "socket",
        direction: "along",
        at: {
          part: "mouthpiece",
          axes: "model",
          align: { y: "max" },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      {
        id: "neckStrapRing",
        kind: "hook",
        at: {
          part: "body",
          offset: { z: mul(-0.35, bodyDiameter), y: mul(0.2, bodyLength) },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      ...(["leftKeys", "rightKeys"] as const).map((id) => ({
        id,
        kind: "surface" as const,
        direction: "normal" as const,
        at: {
          part: id,
          axes: "model" as const,
          align: { y: "max" as const },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: keyDiameter,
        depth: keyDiameter,
      })),
      {
        id: "bell",
        kind: "socket",
        direction: "along",
        at: {
          part: "bell",
          align: { y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
    ],
    physics: { mass, material: "steel" },
  };
}
