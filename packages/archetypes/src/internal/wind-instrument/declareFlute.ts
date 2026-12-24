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
 * The right little finger's is a touch: its pad lies out of sight. Beside the
 * seven keys under the fingers a flute has more, which are not here.
 */
export function declareFlute(
  params: AutoMovieArchetypeWindInstrument.IParams,
  build: IWindBuild.IFlute,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWindInstrument.Affordance,
  Dimension
> {
  const length = quantity<Dimension>("length");
  const diameter = quantity<Dimension>("diameter");
  const keyDiameter = quantity<Dimension>("keyDiameter");
  const { bore, ring, lip, key, pad, posts } = build;
  const rings = [
    { id: "headRing", share: ring.head },
    { id: "footRing", share: ring.foot },
    { id: "crown", share: ring.crown },
  ] as const;
  const rows = [
    { id: "leftKey1", share: build.keys.leftKey1 },
    { id: "leftKey2", share: build.keys.leftKey2 },
    { id: "leftKey3", share: build.keys.leftKey3 },
    { id: "rightKey1", share: build.keys.rightKey1 },
    { id: "rightKey2", share: build.keys.rightKey2 },
    { id: "rightKey3", share: build.keys.rightKey3 },
    { id: "rightLittleKey", share: build.keys.rightLittleKey },
  ] as const;
  const rods = [
    { id: "leftKeyRod", ends: build.rods.left },
    { id: "rightKeyRod", ends: build.rods.right },
  ] as const;
  // It lies on its rings.
  const axisY = scaled(0.5 * ring.width, diameter);
  const top = scaled(0.5 * ring.width + 0.5, diameter);
  /** The rims the keys close on, a little above the tube. */
  const seat = scaled(0.5 * ring.width + 0.5 + pad.rim, diameter);
  const rodRadius = scaled(0.5 * key.rod, keyDiameter);
  const rodAt = (share: number) => ({
    x: scaled(share, length),
    y: sum(top, scaled(posts.over, diameter)),
    z: scaled(-key.reach, keyDiameter),
  });
  const keys = rows.map(({ id, share }) =>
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
      color: build.keyColor,
      hole:
        id === "rightLittleKey"
          ? undefined
          : { depth: scaled(pad.depth, diameter), color: build.tubeColor },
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
        build.tubeColor,
        scaled(0.5 * bore, diameter),
      ),
      ...rings.map(({ id }) =>
        roundPart<Dimension>(
          id,
          scaled(0.5 * ring.width, diameter),
          scaled(ring.length, length),
          build.tubeColor,
          scaled(0.5, diameter),
        ),
      ),
      roundPart(
        "stopper",
        scaled(0.5 * bore, diameter),
        scaled(ring.length, length),
        build.keyColor,
      ),
      roundPart(
        "lipPlate",
        scaled(0.5 * lip.width, diameter),
        scaled(lip.height, diameter),
        build.tubeColor,
        scaled(0.5 * lip.hole, diameter),
      ),
      roundPart(
        "embouchureHole",
        scaled(0.5 * lip.hole, diameter),
        scaled(lip.depth, diameter),
        build.holeColor,
      ),
      ...keys.flatMap(({ parts }) => parts),
      ...rods.flatMap(({ id, ends: [from, to] }) => [
        rodPart<Dimension>(id, rodRadius, rodAt(from), rodAt(to), build.keyColor, false),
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
                z: scaled(-posts.beside, diameter),
              },
            },
            to: { part: null, offset: rodAt(share) },
            round: true,
          },
          color: build.keyColor,
        })),
      ]),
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
    ],
    joints: keys.map(({ joint }) => joint),
    sites: touching([
      {
        id: "embouchure",
        kind: "surface",
        direction: "normal",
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
        kind: "surface" as const,
        direction: "normal" as const,
        at: {
          part: middle,
          axes: "model" as const,
          align: { y: "max" as const },
          facing: UP,
        },
        rides: null,
        width: sum<Dimension>(
          scaled(Math.abs(build.keys[first] - build.keys[last]), length),
          keyDiameter,
        ),
        depth: keyDiameter,
      })),
      ...keys.map(({ site }) => site),
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "steel" },
  };
}
