import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeWindInstrument } from "../../models/music/AutoMovieArchetypeWindInstrument";
import { difference } from "../authored-measures/difference";
import { larger } from "../authored-measures/larger";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { placeAt } from "../device-parts/placeAt";
import { rodPart } from "../device-parts/rodPart";
import { roundPart } from "../device-parts/roundPart";
import type { IWindBuild } from "./IWindBuild";
import { hangKey } from "./hangKey";

type Dimension = AutoMovieArchetypeWindInstrument.Dimension;

/** Turns a round part's own `+Y` to the model's `+X`. */
const ALONG = { z: -90 } as const;

const UP = {
  out: { x: 0, y: 1, z: 0 },
  along: { x: 1, y: 0, z: 0 },
} as const;

/**
 * A transverse flute lying along `X` on its joint rings, keys up, with its
 * embouchure hole near the `+X` end, the player's left.
 *
 * The keys stand open and each turns down on its hand's rod onto its tone hole.
 * The trill keys and the little fingers' are touches on the same rods, without
 * their pads. The left thumb's key hangs below on the player's side.
 */
export function declareFlute(
  params: AutoMovieArchetypeWindInstrument.IParams,
  build: IWindBuild.IFlute,
  colors: AutoMovieArchetypeWindInstrument.IColors["flute"],
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWindInstrument.Affordance,
  Dimension
> {
  const length = quantity<Dimension>("length");
  const diameter = quantity<Dimension>("diameter");
  const keyDiameter = quantity<Dimension>("keyDiameter");
  const { bore, ring, lip, key, pad, posts, thumb } = build;
  const rings = [
    { id: "headRing", share: ring.head },
    { id: "footRing", share: ring.foot },
    { id: "crown", share: ring.crown },
  ] as const;
  const rows = [
    { id: "leftKey1", share: build.keys.leftKey1, covers: true },
    { id: "leftKey2", share: build.keys.leftKey2, covers: true },
    { id: "leftKey3", share: build.keys.leftKey3, covers: true },
    { id: "leftLittleKey1", share: build.keys.leftLittleKey1, covers: false },
    { id: "rightKey1", share: build.keys.rightKey1, covers: true },
    { id: "rightTrillKey1", share: build.keys.rightTrillKey1, covers: false },
    { id: "rightKey2", share: build.keys.rightKey2, covers: true },
    { id: "rightTrillKey2", share: build.keys.rightTrillKey2, covers: false },
    { id: "rightKey3", share: build.keys.rightKey3, covers: true },
    { id: "rightLittleKey1", share: build.keys.rightLittleKey1, covers: false },
    { id: "rightLittleKey2", share: build.keys.rightLittleKey2, covers: false },
    { id: "rightLittleKey3", share: build.keys.rightLittleKey3, covers: false },
  ] as const;
  const rods = [
    { id: "leftKeyRod", ends: build.rods.left },
    { id: "rightKeyRod", ends: build.rods.right },
  ] as const;
  // It lies on its rings.
  const axisY = scaled(scaled<never>(0.5, ring.width), diameter);
  const top = scaled(sum<never>(scaled<never>(0.5, ring.width), 0.5), diameter);
  /** The rims the keys close on, a little above the tube. */
  const seat = scaled(sum<never>(sum<never>(scaled<never>(0.5, ring.width), 0.5), pad.rim), diameter);
  const rodRadius = scaled(scaled<never>(0.5, key.rod), keyDiameter);
  const rodAt = (share: number) => ({
    x: scaled(share, length),
    y: sum(top, scaled(posts.over, diameter)),
    z: scaled(scaled<never>(-1, key.reach), keyDiameter),
  });
  const hole = {
    depth: scaled<Dimension>(pad.depth, diameter),
    color: colors.tube,
  };
  const thumbDiameter = scaled(thumb.width, keyDiameter);
  const thumbRodRadius = scaled(scaled<never>(scaled<never>(0.5, key.rod), thumb.width), keyDiameter);
  const thumbRodAt = (share: number) => ({
    x: scaled(share, length),
    y: difference(axisY, scaled(scaled<never>(key.reach, thumb.width), keyDiameter)),
    z: scaled(difference<never>(-0.5, posts.over), diameter),
  });
  const thumbKey = hangKey({
    id: "leftThumbKey",
    build: key,
    rod: {
      part: null,
      offset: thumbRodAt(thumb.at),
      facing: { out: { x: 0, y: 0, z: -1 }, along: { x: -1, y: 0, z: 0 } },
    },
    diameter: thumbDiameter,
    thickness: scaled(pad.thickness, diameter),
    travel: quantity<Dimension>("keyTravel"),
    drop: scaled(difference<never>(posts.over, pad.rim), diameter),
    color: colors.key,
    hole,
    across: { x: 0, y: 0, z: -1 },
  });
  const rowKeys = rows.map(({ id, share, covers }) =>
    hangKey({
      id,
      build: key,
      rod: {
        part: null,
        offset: rodAt(share),
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: -1, y: 0, z: 0 } },
      },
      diameter: keyDiameter,
      thickness: scaled(pad.thickness, diameter),
      travel: quantity<Dimension>("keyTravel"),
      drop: difference(rodAt(share).y, seat),
      color: colors.key,
      hole: covers ? hole : undefined,
      across: { x: 0, y: 0, z: -1 },
    }),
  );
  const keys = [...rowKeys, thumbKey];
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
        colors.tube,
        scaled(scaled<never>(0.5, bore), diameter),
      ),
      ...rings.map(({ id }) =>
        roundPart<Dimension>(
          id,
          scaled(scaled<never>(0.5, ring.width), diameter),
          scaled(ring.length, length),
          colors.tube,
          scaled(0.5, diameter),
        ),
      ),
      roundPart(
        "stopper",
        scaled(scaled<never>(0.5, bore), diameter),
        scaled(ring.length, length),
        colors.key,
      ),
      roundPart(
        "lipPlate",
        scaled(scaled<never>(0.5, lip.width), diameter),
        scaled(lip.height, diameter),
        colors.tube,
        scaled(scaled<never>(0.5, lip.hole), diameter),
      ),
      roundPart(
        "embouchureHole",
        scaled(scaled<never>(0.5, lip.hole), diameter),
        scaled(lip.depth, diameter),
        colors.hole,
      ),
      ...keys.flatMap(({ parts }) => parts),
      ...rods.flatMap(({ id, ends: [from, to] }) => [
        rodPart<Dimension>(id, rodRadius, rodAt(from), rodAt(to), colors.key, false),
        ...[from, to].map((share, index) => ({
          id: `${id}Post${index}`,
          shape: {
            type: "strut" as const,
            radius: rodRadius,
            from: {
              part: null,
              offset: {
                x: scaled(share, length),
                y: sum(axisY, scaled(posts.up, diameter)),
                z: scaled(scaled<never>(-1, posts.beside), diameter),
              },
            },
            to: { part: null, offset: rodAt(share) },
            round: true,
          },
          color: colors.key,
        })),
      ]),
      rodPart<Dimension>(
        "leftThumbKeyRod",
        thumbRodRadius,
        thumbRodAt(thumb.rod[0]),
        thumbRodAt(thumb.rod[1]),
        colors.key,
        false,
      ),
      ...thumb.rod.map((share, index) =>
        rodPart<Dimension>(
          `leftThumbKeyRodPost${index}`,
          thumbRodRadius,
          {
            x: scaled(share, length),
            y: difference(axisY, scaled(posts.beside, diameter)),
            z: scaled(scaled<never>(-1, posts.up), diameter),
          },
          thumbRodAt(share),
          colors.key,
          true,
        ),
      ),
    ],
    connections: [
      placeAt("tube", { x: scaled(-0.5, length), y: axisY }, undefined, ALONG),
      ...rings.map(({ id, share }) =>
        placeAt<Dimension>(
          id,
          { x: scaled(share, length), y: axisY },
          undefined,
          ALONG,
        ),
      ),
      placeAt(
        "stopper",
        { x: scaled(ring.crown, length), y: axisY },
        undefined,
        ALONG,
      ),
      placeAt("lipPlate", { x: scaled(lip.at, length), y: top }),
      placeAt("embouchureHole", { x: scaled(lip.at, length), y: top }),
      ...keys.flatMap(({ connections }) => connections),
    ],
    relations: [
      {
        type: "apart",
        things: rows.map(({ id }) => id),
        from: [
          ...rows.map(({ id }) => id),
          ...rings.map(({ id }) => id),
          ...rods.flatMap(({ id }) => [`${id}Post0`, `${id}Post1`]),
        ],
      },
      {
        type: "apart",
        things: ["leftThumbKey"],
        from: [
          "leftThumbKeyRodPost0",
          "leftThumbKeyRodPost1",
          ...rows.map(({ id }) => id),
        ],
      },
    ],
    fits: [
      {
        parts: [
          "tube",
          ...rows.filter(({ covers }) => covers).map(({ id }) => `${id}Hole`),
          "leftThumbKeyHole",
        ],
        depth: scaled(scaled<never>(0.5, difference<never>(1, bore)), diameter),
      },
      ...rods.flatMap(({ id }) => [
        { parts: ["tube", `${id}Post0`, `${id}Post1`], depth: rodRadius },
        { parts: [id, `${id}Post0`, `${id}Post1`], depth: rodRadius },
      ]),
      {
        parts: ["tube", "leftThumbKeyRodPost0", "leftThumbKeyRodPost1"],
        depth: thumbRodRadius,
      },
      {
        parts: ["leftThumbKeyRod", "leftThumbKeyRodPost0", "leftThumbKeyRodPost1"],
        depth: thumbRodRadius,
      },
    ],
    joints: keys.map(({ joint }) => joint),
    sites: touching([
      {
        id: "embouchure",
        at: { part: "lipPlate", align: { y: "max" }, facing: UP },
        width: scaled(lip.hole, diameter),
        depth: scaled(lip.hole, diameter),
      },
      ...(
        [
          { id: "leftKeyRow", middle: "leftKey2", ends: ["leftKey1", "leftKey3"] },
          { id: "rightKeyRow", middle: "rightKey2", ends: ["rightKey1", "rightKey3"] },
        ] as const
      ).map(({ id, middle, ends: [first, last] }) => ({
        id,
        at: {
          part: middle,
          axes: "model" as const,
          align: { y: "max" as const },
          facing: UP,
        },
        rides: null,
        width: sum<Dimension>(
          scaled(larger<never>(
            difference<never>(build.keys[first], build.keys[last]),
            difference<never>(build.keys[last], build.keys[first]),
          ), length),
          keyDiameter,
        ),
        depth: keyDiameter,
      })),
      ...keys.map(({ site }) => site),
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "steel" },
  };
}
