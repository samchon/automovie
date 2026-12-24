import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeWindInstrument } from "../../models/music/AutoMovieArchetypeWindInstrument";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { placeAt } from "../device-parts/placeAt";
import { rodPart } from "../device-parts/rodPart";
import { roundPart } from "../device-parts/roundPart";
import { hangKey } from "./hangKey";

type Dimension = AutoMovieArchetypeWindInstrument.Dimension;

const BRASS = "#c8a24a";
const PEARL = "#e8e9ec";

/** Lays a bent tube in the upright plane: its `+X` up, its `+Z` forward. */
const UPRIGHT = { z: 90 } as const;

/** Each key's middle, by its share of the body's length from below. */
const KEYS = [
  { id: "leftKey1", share: 0.91 },
  { id: "leftKey2", share: 0.84 },
  { id: "leftKey3", share: 0.77 },
  { id: "rightKey1", share: 0.66 },
  { id: "rightKey2", share: 0.59 },
  { id: "rightKey3", share: 0.52 },
] as const;

/** The posts of the keys' rod, clear of the keys, by the same share. */
const ROD = [0.47, 0.715, 0.95] as const;

/**
 * A saxophone standing upright facing `+Z`: the body widens downward, the bow
 * turns it back up into the bell at `+Z`, and the neck bends back to the player
 * at `-Z`. The keys stand open on the body's front above the bell, and each
 * turns down on the rod beside them onto its tone hole.
 */
export function declareSaxophone(
  params: AutoMovieArchetypeWindInstrument.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWindInstrument.Affordance,
  Dimension
> {
  const bodyLength = quantity<Dimension>("bodyLength");
  const bodyDiameter = quantity<Dimension>("bodyDiameter");
  const neckDiameter = quantity<Dimension>("neckDiameter");
  const neckLength = quantity<Dimension>("neckLength");
  const bellDiameter = quantity<Dimension>("bellDiameter");
  const bellLength = quantity<Dimension>("bellLength");
  const keyDiameter = quantity<Dimension>("keyDiameter");

  const bowRadius = scaled(0.25, sum(bodyDiameter, bellDiameter));
  const bellZ = scaled(2, bowRadius);
  const bodyY = sum(bowRadius, scaled(0.5, bodyDiameter));
  const up = (share: number) => sum(bodyY, scaled(share, bodyLength));
  /** The body's front (1) or rear (-1) wall at a share of its length. */
  const wallAt = (share: number, side: 1 | -1) =>
    ({
      part: "body",
      cast: {
        from: {
          part: null,
          offset: { y: up(share), z: scaled(side, bodyDiameter) },
        },
        toward: { x: 0, y: 0, z: -side },
      },
      axes: "model",
    }) as const;
  const bend = scaled(0.3, neckLength);
  const neckTop = sum(up(1), bend);
  const strapRadius = scaled(0.4, neckDiameter);
  const rodAt = (share: number) => ({
    ...wallAt(share, 1),
    offset: { x: scaled(0.6, keyDiameter), z: scaled(0.2, keyDiameter) },
  });
  const keys = KEYS.map(({ id, share }) =>
    hangKey({
      id,
      // The rod leans back with the wall as the body narrows.
      rod: {
        ...rodAt(share),
        facing: { out: { x: 0, y: 0, z: 1 }, along: { to: rodAt(share + 0.03) } },
      },
      diameter: keyDiameter,
      thickness: scaled(0.4, keyDiameter),
      travel: quantity<Dimension>("keyTravel"),
      drop: scaled(0.1, keyDiameter),
      color: PEARL,
      hole: { depth: scaled(0.35, keyDiameter), color: BRASS },
      across: { x: -1, y: 0, z: 0 },
    }),
  );
  const front = {
    out: { x: 0, y: 0, z: 1 },
    along: { x: 1, y: 0, z: 0 },
  } as const;
  const back = {
    out: { x: 0, y: 0, z: -1 },
    along: { x: 1, y: 0, z: 0 },
  } as const;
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
          stations: [
            { y: 0, outer: scaled(0.5, bodyDiameter) },
            { y: bodyLength, outer: scaled(0.5, neckDiameter) },
          ],
        },
        color: BRASS,
      },
      {
        id: "bow",
        shape: {
          type: "torus",
          radius: bowRadius,
          tube: scaled(0.5, bodyDiameter),
          arc: { from: 90, to: 270 },
          // An even count puts one corner at the lowest place, on the floor.
          segments: 12,
          round: true,
        },
        color: BRASS,
      },
      {
        id: "bell",
        shape: {
          type: "tube",
          stations: [
            {
              y: 0,
              outer: scaled(0.5, bodyDiameter),
              inner: scaled(0.46, bodyDiameter),
            },
            {
              y: scaled(0.6, bellLength),
              outer: scaled(0.5, bodyDiameter),
              inner: scaled(0.46, bodyDiameter),
            },
            {
              y: scaled(0.85, bellLength),
              outer: scaled(0.25, sum(bodyDiameter, bellDiameter)),
              inner: scaled(0.235, sum(bodyDiameter, bellDiameter)),
            },
            {
              y: bellLength,
              outer: scaled(0.5, bellDiameter),
              inner: scaled(0.48, bellDiameter),
            },
          ],
        },
        color: "#d7b566",
      },
      rodPart(
        "bellBrace",
        scaled(0.12, neckDiameter),
        {
          y: sum(bodyY, scaled(0.5, bellLength)),
          z: scaled(0.3, bodyDiameter),
        },
        {
          y: sum(bodyY, scaled(0.5, bellLength)),
          z: sum(bellZ, scaled(-0.48, bodyDiameter)),
        },
        BRASS,
        false,
      ),
      roundPart(
        "neckCollar",
        scaled(0.62, neckDiameter),
        scaled(0.4, neckDiameter),
        BRASS,
        scaled(0.5, neckDiameter),
      ),
      {
        id: "neckBend",
        shape: {
          type: "torus",
          radius: bend,
          tube: scaled(0.5, neckDiameter),
          arc: { from: 0, to: 90 },
          round: true,
        },
        color: BRASS,
      },
      rodPart(
        "neck",
        scaled(0.5, neckDiameter),
        { y: neckTop, z: scaled(-1, bend) },
        { y: neckTop, z: scaled(-1, neckLength) },
        BRASS,
        false,
      ),
      {
        id: "mouthpiece",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: scaled(0.6, neckDiameter) },
            { y: scaled(0.2, neckLength), outer: scaled(0.6, neckDiameter) },
            { y: scaled(0.5, neckLength), outer: scaled(0.25, neckDiameter) },
          ],
        },
        color: "#17171a",
      },
      {
        id: "strapRing",
        shape: {
          type: "torus",
          radius: strapRadius,
          tube: scaled(0.08, neckDiameter),
        },
        color: BRASS,
      },
      ...keys.flatMap(({ parts }) => parts),
      {
        id: "keyRod",
        shape: {
          type: "strut",
          radius: scaled(0.1, keyDiameter),
          from: rodAt(ROD[0]),
          to: rodAt(ROD[2]),
          round: true,
        },
        color: BRASS,
      },
      ...ROD.map((share, index) => ({
        id: `keyPost${index}`,
        shape: {
          type: "strut" as const,
          radius: scaled(0.08, keyDiameter),
          // Rooted inside the wall.
          from: {
            ...wallAt(share, 1),
            offset: { z: scaled(-0.2, neckDiameter) },
          },
          to: rodAt(share),
        },
        color: BRASS,
      })),
    ],
    connections: [
      placeAt("body", { y: bodyY }),
      placeAt("bow", { y: bodyY, z: bowRadius }, undefined, UPRIGHT),
      placeAt("bell", { y: bodyY, z: bellZ }),
      placeAt("neckCollar", { y: sum(up(1), scaled(-0.2, neckDiameter)) }),
      placeAt(
        "neckBend",
        { y: up(1), z: scaled(-1, bend) },
        undefined,
        UPRIGHT,
      ),
      placeAt(
        "mouthpiece",
        { y: neckTop, z: scaled(-1, neckLength) },
        undefined,
        { x: -90 },
      ),
      {
        parent: {
          ...wallAt(0.6, -1),
          offset: { z: scaled(-1, strapRadius) },
          turn: UPRIGHT,
        },
        child: { part: "strapRing" },
      },
      ...keys.flatMap(({ connections }) => connections),
    ],
    relations: [
      {
        type: "apart",
        things: KEYS.map(({ id }) => id),
        from: [
          ...KEYS.map(({ id }) => id),
          ...ROD.map((_, index) => `keyPost${index}`),
          "bell",
        ],
      },
    ],
    joints: keys.map(({ joint }) => joint),
    sites: touching([
      {
        id: "mouthpiece",
        kind: "socket",
        direction: "along",
        at: {
          part: "mouthpiece",
          axes: "model",
          align: { y: "max" },
          facing: back,
        },
      },
      {
        id: "neckStrapRing",
        kind: "hook",
        at: { part: "strapRing", axes: "model", facing: back },
      },
      ...(
        [
          { id: "leftKeys", key: "leftKey2" },
          { id: "rightKeys", key: "rightKey2" },
        ] as const
      ).map(({ id, key }) => ({
        id,
        kind: "surface" as const,
        direction: "normal" as const,
        at: {
          part: key,
          axes: "model" as const,
          align: { y: "max" as const },
          facing: front,
        },
        rides: null,
        width: keyDiameter,
        depth: sum<Dimension>(scaled(0.14, bodyLength), keyDiameter),
      })),
      ...keys.map(({ site }) => site),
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
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "steel" },
  };
}
