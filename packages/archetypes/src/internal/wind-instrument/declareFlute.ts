import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeWindInstrument } from "../../models/music/AutoMovieArchetypeWindInstrument";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { placeAt } from "../device-parts/placeAt";
import { rodPart } from "../device-parts/rodPart";
import { roundPart } from "../device-parts/roundPart";
import { hangKey } from "./hangKey";

type Dimension = AutoMovieArchetypeWindInstrument.Dimension;

const SILVER = "#d8dbe0";
const KEY = "#c3c7cd";

/** Turns a round part's own `+Y` to the model's `+X`. */
const ALONG = { z: -90 } as const;

const UP = {
  out: { x: 0, y: 1, z: 0 },
  along: { x: 1, y: 0, z: 0 },
} as const;

/** Each key's middle, by its share of the length from the flute's middle. */
const KEYS = [
  { id: "leftKey1", share: 0.13 },
  { id: "leftKey2", share: 0.06 },
  { id: "leftKey3", share: -0.01 },
  { id: "rightKey1", share: -0.14 },
  { id: "rightKey2", share: -0.21 },
  { id: "rightKey3", share: -0.28 },
  { id: "rightLittleKey", share: -0.37 },
] as const;

/** Rods the keys turn on, by the shares their ends stand at. */
const RODS = [
  { id: "leftKeyRod", from: -0.05, to: 0.17 },
  { id: "rightKeyRod", from: -0.41, to: -0.1 },
] as const;

/** Rings over the tube's joints, by the share of the length they lie at. */
const RINGS = [
  { id: "headRing", share: 0.18 },
  { id: "footRing", share: -0.33 },
  { id: "crown", share: 0.48 },
] as const;

/**
 * A transverse flute lying along `X` on its joint rings, keys up, with its
 * embouchure hole near the `+X` end, the player's left.
 *
 * The keys stand open and each turns down on its hand's rod onto its tone hole.
 * The right little finger's is a touch: its pad lies out of sight.
 */
export function declareFlute(
  params: AutoMovieArchetypeWindInstrument.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWindInstrument.Affordance,
  Dimension
> {
  const length = quantity<Dimension>("length");
  const diameter = quantity<Dimension>("diameter");
  const keyDiameter = quantity<Dimension>("keyDiameter");
  const axisY = scaled(0.56, diameter);
  const top = scaled(1.06, diameter);
  /** The rims the keys close on, a little above the tube. */
  const seat = scaled(1.12, diameter);
  const rodRadius = scaled(0.1, keyDiameter);
  const rodAt = (share: number) => ({
    x: scaled(share, length),
    y: sum(top, scaled(0.12, diameter)),
    z: scaled(-0.6, keyDiameter),
  });
  const keys = KEYS.map(({ id, share }) =>
    hangKey({
      id,
      rod: {
        part: null,
        offset: rodAt(share),
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: -1, y: 0, z: 0 } },
      },
      diameter: keyDiameter,
      thickness: scaled(0.25, diameter),
      travel: quantity<Dimension>("keyTravel"),
      drop: difference(rodAt(share).y, seat),
      color: KEY,
      hole: id === "rightLittleKey" ? undefined : { depth: scaled(0.26, diameter), color: SILVER },
      across: { x: 0, y: 0, z: -1 },
    }),
  );
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "flute",
    name: "flute",
    draw,
    stands: true,
    parts: [
      roundPart(
        "tube",
        scaled(0.5, diameter),
        length,
        SILVER,
        scaled(0.45, diameter),
      ),
      ...RINGS.map(({ id }) =>
        roundPart<Dimension>(
          id,
          scaled(0.56, diameter),
          scaled(0.02, length),
          SILVER,
          scaled(0.5, diameter),
        ),
      ),
      roundPart("stopper", scaled(0.45, diameter), scaled(0.02, length), KEY),
      roundPart(
        "lipPlate",
        scaled(0.6, diameter),
        scaled(0.15, diameter),
        SILVER,
        scaled(0.2, diameter),
      ),
      roundPart(
        "embouchureHole",
        scaled(0.2, diameter),
        scaled(0.03, diameter),
        "#17171a",
      ),
      ...keys.flatMap(({ parts }) => parts),
      ...RODS.flatMap(({ id, from, to }) => [
        rodPart<Dimension>(id, rodRadius, rodAt(from), rodAt(to), KEY, false),
        ...[from, to].map((share, index) => ({
          id: `${id}Post${index}`,
          shape: {
            type: "strut" as const,
            radius: rodRadius,
            from: {
              part: null,
              offset: {
                x: scaled(share, length),
                y: sum(axisY, scaled(0.3, diameter)),
                z: scaled(-0.36, diameter),
              },
            },
            to: { part: null, offset: rodAt(share) },
            round: true,
          },
          color: KEY,
        })),
      ]),
    ],
    connections: [
      placeAt("tube", { x: scaled(-0.5, length), y: axisY }, undefined, ALONG),
      ...RINGS.map(({ id, share }) =>
        placeAt<Dimension>(
          id,
          { x: scaled(share, length), y: axisY },
          undefined,
          ALONG,
        ),
      ),
      placeAt(
        "stopper",
        { x: scaled(0.48, length), y: axisY },
        undefined,
        ALONG,
      ),
      placeAt("lipPlate", { x: scaled(0.3, length), y: top }),
      placeAt("embouchureHole", { x: scaled(0.3, length), y: top }),
      ...keys.flatMap(({ connections }) => connections),
    ],
    relations: [
      {
        type: "apart",
        things: KEYS.map(({ id }) => id),
        from: [
          ...KEYS.map(({ id }) => id),
          ...RINGS.map(({ id }) => id),
          ...RODS.flatMap(({ id }) => [`${id}Post0`, `${id}Post1`]),
        ],
      },
    ],
    joints: keys.map(({ joint }) => joint),
    sites: touching([
      {
        id: "embouchure",
        kind: "surface",
        direction: "normal",
        at: { part: "lipPlate", align: { y: "max" }, facing: UP },
        width: scaled(0.4, diameter),
        depth: scaled(0.4, diameter),
      },
      ...(
        [
          { id: "leftKeyRow", key: "leftKey2" },
          { id: "rightKeyRow", key: "rightKey2" },
        ] as const
      ).map(({ id, key }) => ({
        id,
        kind: "surface" as const,
        direction: "normal" as const,
        at: {
          part: key,
          axes: "model" as const,
          align: { y: "max" as const },
          facing: UP,
        },
        rides: null,
        width: sum<Dimension>(scaled(0.14, length), keyDiameter),
        depth: keyDiameter,
      })),
      ...keys.map(({ site }) => site),
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "steel" },
  };
}
