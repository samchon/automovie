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
import type { IWindBuild } from "./IWindBuild";
import { flareBell } from "./flareBell";
import { hangKey } from "./hangKey";

type Dimension = AutoMovieArchetypeWindInstrument.Dimension;

/** Lays a bent tube in the upright plane: its `+X` up, its `+Z` forward. */
const UPRIGHT = { z: 90 } as const;

/**
 * A saxophone standing upright facing `+Z`: the body widens downward, the bow
 * turns it back up into the bell at `+Z`, and the neck bends back to the player
 * at `-Z`. The keys stand open on the body's front above the bell, and each
 * turns down on the rod beside them onto its tone hole. The keys under the
 * palms and the little fingers are not here.
 */
export function declareSaxophone(
  params: AutoMovieArchetypeWindInstrument.IParams,
  build: IWindBuild.ISaxophone,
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
  const { bore, brace, mouthpiece, strap, key, pad, posts } = build;
  const { collar } = build.neck;
  const rows = [
    { id: "leftKey1", share: build.keys.leftKey1 },
    { id: "leftKey2", share: build.keys.leftKey2 },
    { id: "leftKey3", share: build.keys.leftKey3 },
    { id: "rightKey1", share: build.keys.rightKey1 },
    { id: "rightKey2", share: build.keys.rightKey2 },
    { id: "rightKey3", share: build.keys.rightKey3 },
  ] as const;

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
  const bend = scaled(build.neck.bend, neckLength);
  const neckTop = sum(up(1), bend);
  const strapRadius = scaled(strap.radius, neckDiameter);
  const rodAt = (share: number) => ({
    ...wallAt(share, 1),
    offset: {
      x: scaled(key.reach, keyDiameter),
      z: scaled(pad.out, keyDiameter),
    },
  });
  const keys = rows.map(({ id, share }) =>
    hangKey({
      id,
      build: key,
      // The rod leans back with the wall as the body narrows.
      rod: {
        ...rodAt(share),
        facing: { out: { x: 0, y: 0, z: 1 }, along: { to: rodAt(share + 0.03) } },
      },
      diameter: keyDiameter,
      thickness: scaled(pad.thickness, keyDiameter),
      travel: quantity<Dimension>("keyTravel"),
      drop: scaled(pad.drop, keyDiameter),
      color: build.keyColor,
      hole: { depth: scaled(pad.depth, keyDiameter), color: build.bodyColor },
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
            {
              y: 0,
              outer: scaled(0.5, bodyDiameter),
              inner: scaled(0.5 * bore, bodyDiameter),
            },
            {
              y: bodyLength,
              outer: scaled(0.5, neckDiameter),
              inner: scaled(0.5 * bore, neckDiameter),
            },
          ],
        },
        color: build.bodyColor,
      },
      // @todo No engine function sweeps a hollow section along a curve. Once one
      // can, the bow and the neck's bend are as hollow as what they join; a torus
      // is a solid bar.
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
        color: build.bodyColor,
      },
      flareBell({
        flare: build.bell,
        foot: bodyDiameter,
        rim: bellDiameter,
        length: bellLength,
        bore,
        color: build.bellColor,
      }),
      rodPart(
        "bellBrace",
        scaled(0.5 * brace.width, neckDiameter),
        {
          y: sum(bodyY, scaled(brace.at, bellLength)),
          z: scaled(0.3, bodyDiameter),
        },
        {
          y: sum(bodyY, scaled(brace.at, bellLength)),
          z: sum(bellZ, scaled(-0.25 * (1 + bore), bodyDiameter)),
        },
        build.bodyColor,
        false,
      ),
      roundPart(
        "neckCollar",
        scaled(0.5 * collar.width, neckDiameter),
        scaled(collar.length, neckDiameter),
        build.bodyColor,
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
        color: build.bodyColor,
      },
      roundPart(
        "neck",
        scaled(0.5, neckDiameter),
        scaled(1 - build.neck.bend, neckLength),
        build.bodyColor,
        scaled(0.5 * bore, neckDiameter),
      ),
      {
        id: "mouthpiece",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: scaled(0.5 * mouthpiece.width, neckDiameter) },
            {
              y: scaled(mouthpiece.shoulder, neckLength),
              outer: scaled(0.5 * mouthpiece.width, neckDiameter),
            },
            {
              y: scaled(mouthpiece.length, neckLength),
              outer: scaled(0.5 * mouthpiece.tip, neckDiameter),
            },
          ],
        },
        color: build.mouthpieceColor,
      },
      {
        id: "strapRing",
        shape: {
          type: "torus",
          radius: strapRadius,
          tube: scaled(strap.wire, neckDiameter),
        },
        color: build.bodyColor,
      },
      ...keys.flatMap(({ parts }) => parts),
      {
        id: "keyRod",
        shape: {
          type: "strut",
          radius: scaled(0.5 * key.rod, keyDiameter),
          from: rodAt(posts.at[0]),
          to: rodAt(posts.at[2]),
          round: true,
        },
        color: build.bodyColor,
      },
      ...posts.at.map((share, index) => ({
        id: `keyPost${index}`,
        shape: {
          type: "strut" as const,
          radius: scaled(0.5 * posts.width, keyDiameter),
          // Rooted in the wall, half as deep as it is thick at its thinnest.
          from: {
            ...wallAt(share, 1),
            offset: { z: scaled(-0.25 * (1 - bore), neckDiameter) },
          },
          to: rodAt(share),
        },
        color: build.bodyColor,
      })),
    ],
    connections: [
      placeAt("body", { y: bodyY }),
      placeAt("bow", { y: bodyY, z: bowRadius }, undefined, UPRIGHT),
      placeAt("bell", { y: bodyY, z: bellZ }),
      placeAt("neckCollar", { y: sum(up(1), scaled(-collar.over, neckDiameter)) }),
      placeAt(
        "neckBend",
        { y: up(1), z: scaled(-1, bend) },
        undefined,
        UPRIGHT,
      ),
      placeAt(
        "neck",
        { y: neckTop, z: scaled(-1, bend) },
        undefined,
        { x: -90 },
      ),
      placeAt(
        "mouthpiece",
        { y: neckTop, z: scaled(-1, neckLength) },
        undefined,
        { x: -90 },
      ),
      {
        parent: {
          ...wallAt(strap.at, -1),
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
        things: rows.map(({ id }) => id),
        from: [
          ...rows.map(({ id }) => id),
          ...posts.at.map((_, index) => `keyPost${index}`),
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
          { id: "leftKeys", middle: "leftKey2", ends: ["leftKey1", "leftKey3"] },
          { id: "rightKeys", middle: "rightKey2", ends: ["rightKey1", "rightKey3"] },
        ] as const
      ).map(({ id, middle, ends: [first, last] }) => ({
        id,
        kind: "surface" as const,
        direction: "normal" as const,
        at: {
          part: middle,
          axes: "model" as const,
          align: { y: "max" as const },
          facing: front,
        },
        rides: null,
        width: keyDiameter,
        depth: sum<Dimension>(
          scaled(Math.abs(build.keys[first] - build.keys[last]), bodyLength),
          keyDiameter,
        ),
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
