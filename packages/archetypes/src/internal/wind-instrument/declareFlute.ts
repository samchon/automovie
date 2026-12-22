import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeWindInstrument } from "../../models/music/AutoMovieArchetypeWindInstrument";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { add, mul } from "../hobby-geometry/hobbyGeometry";

type Dimension = AutoMovieArchetypeWindInstrument.Dimension;

/**
 * A transverse flute lying along `X` with its keys up and its embouchure hole
 * near the `+X` end, the player's left.
 */
export function declareFlute(
  params: AutoMovieArchetypeWindInstrument.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWindInstrument.Affordance,
  Dimension
> {
  const length = { dimension: "length" } as const;
  const diameter = { dimension: "diameter" } as const;
  const keyDiameter = { dimension: "keyDiameter" } as const;
  const mass = { dimension: "mass" } as const;
  const keys = [
    { id: "leftKey1", share: 0.13 },
    { id: "leftKey2", share: 0.06 },
    { id: "leftKey3", share: -0.01 },
    { id: "rightKey1", share: -0.14 },
    { id: "rightKey2", share: -0.21 },
    { id: "rightKey3", share: -0.28 },
  ] as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "flute",
    name: "flute",
    draw,
    stands: true,
    parts: [
      roundPart("tube", mul(0.5, diameter), length, "#d8dbe0"),
      roundPart("lipPlate", mul(0.6, diameter), mul(0.15, diameter), "#d8dbe0", mul(0.2, diameter)),
      ...keys.map(({ id }) =>
        roundPart<Dimension>(id, mul(0.5, keyDiameter), mul(0.25, diameter), "#b9bcc2"),
      ),
    ],
    connections: [
      placeAt("tube", { x: mul(-0.5, length) }, undefined, { z: -90 }),
      placeAt("lipPlate", { x: mul(0.3, length), y: mul(0.5, diameter) }),
      ...keys.map(({ id, share }) =>
        placeAt<Dimension>(id, { x: mul(share, length), y: mul(0.5, diameter) }),
      ),
    ],
    sites: [
      {
        id: "embouchure",
        kind: "surface",
        direction: "normal",
        at: {
          part: "lipPlate",
          align: { y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: mul(0.4, diameter),
        depth: mul(0.4, diameter),
      },
      {
        id: "leftKeyRow",
        kind: "surface",
        direction: "normal",
        at: {
          part: "leftKey2",
          align: { y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: add(mul(0.14, length), keyDiameter),
        depth: keyDiameter,
      },
      {
        id: "rightKeyRow",
        kind: "surface",
        direction: "normal",
        at: {
          part: "rightKey2",
          align: { y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: add(mul(0.14, length), keyDiameter),
        depth: keyDiameter,
      },
    ],
    physics: { mass, material: "steel" },
  };
}
