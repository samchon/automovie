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
import { roundPart } from "../device-parts/roundPart";
import type { IWindBuild } from "./IWindBuild";
import { bentTube } from "./bentTube";
import { flareBell } from "./flareBell";
import { hangKey } from "./hangKey";

type Dimension = AutoMovieArchetypeWindInstrument.Dimension;

/** Lays a bent tube in the upright plane: its `+X` up, its `+Z` forward. */
const UPRIGHT = { z: 90 } as const;

const FRONT = { x: 0, z: 1 } as const;
const BACK = { x: 0, z: -1 } as const;
const LEFT = { x: 1, z: 0 } as const;
const RIGHT = { x: -1, z: 0 } as const;

/**
 * The keys round the body's sides and back, each row on a rod of its own. The
 * pads lie beside the rod: to the left of one who looks at it from outside with
 * `up`, else to the right.
 */
const SIDE_ROWS = [
  { id: "leftThumb", out: BACK, up: false, keys: ["leftThumbKey"] },
  {
    id: "leftPalm",
    out: LEFT,
    up: false,
    keys: ["leftPalmKey1", "leftPalmKey2", "leftPalmKey3"],
  },
  {
    id: "rightSide",
    out: RIGHT,
    up: true,
    keys: ["rightSideKey1", "rightSideKey2", "rightSideKey3"],
  },
  {
    id: "leftLittle",
    out: LEFT,
    up: true,
    keys: [
      "leftLittleKey1",
      "leftLittleKey2",
      "leftLittleKey3",
      "leftLittleKey4",
    ],
  },
  {
    id: "rightLittle",
    out: RIGHT,
    up: false,
    keys: ["rightLittleKey1", "rightLittleKey2"],
  },
] as const;

/**
 * A saxophone standing upright facing `+Z`: the body widens downward, the bow
 * turns it back up into the bell at `+Z`, and the neck bends back to the player
 * at `-Z`. The keys stand open on the body's front above the bell, and each
 * turns down on the rod beside them onto its tone hole. The keys of the left
 * thumb, the hands' sides and the little fingers are touches without their pads.
 */
export function declareSaxophone(
  params: AutoMovieArchetypeWindInstrument.IParams,
  build: IWindBuild.ISaxophone,
  colors: AutoMovieArchetypeWindInstrument.IColors["saxophone"],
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
  /** The body's wall on one of its sides at a height. */
  const wall = (y: ReturnType<typeof up>, out: Side) =>
    ({
      part: "body",
      cast: {
        from: {
          part: null,
          offset: {
            x: scaled(out.x, bodyDiameter),
            y,
            z: scaled(out.z, bodyDiameter),
          },
        },
        toward: { x: -out.x, y: 0, z: -out.z },
      },
      axes: "model",
    }) as const;
  const wallAt = (share: number, out: Side) => wall(up(share), out);
  /** What is rooted in the wall ends half as deep as it is thick at its thinnest. */
  const rooted = (out: Side) => ({
    x: scaled<Dimension>(scaled<never>(scaled<never>(-0.25, difference<never>(1, bore)), out.x), neckDiameter),
    z: scaled<Dimension>(scaled<never>(scaled<never>(-0.25, difference<never>(1, bore)), out.z), neckDiameter),
  });
  const braceY = sum<Dimension>(bodyY, scaled(brace.at, bellLength));
  const bend = scaled(build.neck.bend, neckLength);
  const neckTop = sum(up(1), bend);
  const strapRadius = scaled(strap.radius, neckDiameter);
  const bow = bentTube<Dimension>({
    id: "bow",
    from: { y: bodyY },
    middle: { x: 0, y: 0, z: 1 },
    side: { x: -1, y: 0, z: 0 },
    radius: bowRadius,
    turn: 180,
    tube: scaled(0.5, bodyDiameter),
    bore,
    // An even count puts one corner at the lowest place, on the floor.
    segments: 12,
    color: colors.body,
  });
  const neckBend = bentTube<Dimension>({
    id: "neckBend",
    from: { y: up(1) },
    middle: { x: 0, y: 0, z: -1 },
    side: { x: -1, y: 0, z: 0 },
    radius: bend,
    turn: 90,
    tube: scaled(0.5, neckDiameter),
    bore,
    color: colors.body,
  });
  const rodAt = (share: number) => ({
    ...wallAt(share, FRONT),
    offset: {
      x: scaled(key.reach, keyDiameter),
      z: scaled(pad.out, keyDiameter),
    },
  });
  const frontKeys = rows.map(({ id, share }) =>
    hangKey({
      id,
      build: key,
      // The rod leans back with the wall as the body narrows.
      rod: {
        ...rodAt(share),
        facing: { out: { x: 0, y: 0, z: 1 }, along: { to: rodAt(posts.at[2]) } },
      },
      diameter: keyDiameter,
      thickness: scaled(pad.thickness, keyDiameter),
      travel: quantity<Dimension>("keyTravel"),
      drop: scaled(pad.drop, keyDiameter),
      color: colors.key,
      hole: { depth: scaled(pad.depth, keyDiameter), color: colors.body },
      across: { x: -1, y: 0, z: 0 },
    }),
  );
  /** The axis of a side row's rod, straight out of the wall. */
  const sideRodAt = (share: number, out: Side) => ({
    ...wallAt(share, out),
    offset: {
      x: scaled(scaled<never>(pad.out, out.x), keyDiameter),
      z: scaled(scaled<never>(pad.out, out.z), keyDiameter),
    },
  });
  const sideKeys = SIDE_ROWS.flatMap((row) =>
    row.keys.map((id) =>
      hangKey({
        id,
        build: key,
        rod: {
          ...sideRodAt(build.sideKeys[id], row.out),
          facing: {
            out: { x: row.out.x, y: 0, z: row.out.z },
            along: {
              to: sideRodAt(build.sidePosts[row.id][row.up ? 1 : 0], row.out),
            },
          },
        },
        diameter: keyDiameter,
        thickness: scaled(pad.thickness, keyDiameter),
        travel: quantity<Dimension>("keyTravel"),
        drop: scaled(pad.drop, keyDiameter),
        color: colors.key,
        across: { x: -1, y: 0, z: 0 },
      }),
    ),
  );
  const keys = [...frontKeys, ...sideKeys];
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
              inner: scaled(scaled<never>(0.5, bore), bodyDiameter),
            },
            {
              y: bodyLength,
              outer: scaled(0.5, neckDiameter),
              inner: scaled(scaled<never>(0.5, bore), neckDiameter),
            },
          ],
        },
        color: colors.body,
      },
      bow.part,
      flareBell({
        flare: build.bell,
        foot: bodyDiameter,
        rim: bellDiameter,
        length: bellLength,
        bore,
        color: colors.bell,
      }),
      {
        // From the body's wall to the middle of the bell's.
        id: "bellBrace",
        shape: {
          type: "strut",
          radius: scaled(scaled<never>(0.5, brace.width), neckDiameter),
          from: { ...wall(braceY, FRONT), offset: rooted(FRONT) },
          to: {
            part: null,
            offset: {
              y: braceY,
              z: sum(bellZ, scaled(scaled<never>(-0.25, sum<never>(1, bore)), bodyDiameter)),
            },
          },
        },
        color: colors.body,
      },
      roundPart(
        "neckCollar",
        scaled(scaled<never>(0.5, collar.width), neckDiameter),
        scaled(collar.length, neckDiameter),
        colors.body,
        scaled(0.5, neckDiameter),
      ),
      neckBend.part,
      roundPart(
        "neck",
        scaled(0.5, neckDiameter),
        scaled(difference<never>(1, build.neck.bend), neckLength),
        colors.body,
        scaled(scaled<never>(0.5, bore), neckDiameter),
      ),
      {
        id: "mouthpiece",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: scaled(scaled<never>(0.5, mouthpiece.width), neckDiameter) },
            {
              y: scaled(mouthpiece.shoulder, neckLength),
              outer: scaled(scaled<never>(0.5, mouthpiece.width), neckDiameter),
            },
            {
              y: scaled(mouthpiece.length, neckLength),
              outer: scaled(scaled<never>(0.5, mouthpiece.tip), neckDiameter),
            },
          ],
        },
        color: colors.mouthpiece,
      },
      {
        id: "strapRing",
        shape: {
          type: "torus",
          radius: strapRadius,
          tube: scaled(strap.wire, neckDiameter),
        },
        color: colors.body,
      },
      ...keys.flatMap(({ parts }) => parts),
      {
        id: "keyRod",
        shape: {
          type: "strut",
          radius: scaled(scaled<never>(0.5, key.rod), keyDiameter),
          from: rodAt(posts.at[0]),
          to: rodAt(posts.at[2]),
          round: true,
        },
        color: colors.body,
      },
      ...posts.at.map((share, index) => ({
        id: `keyPost${index}`,
        shape: {
          type: "strut" as const,
          radius: scaled(scaled<never>(0.5, posts.width), keyDiameter),
          from: { ...wallAt(share, FRONT), offset: rooted(FRONT) },
          to: rodAt(share),
        },
        color: colors.body,
      })),
      ...SIDE_ROWS.flatMap(({ id, out }) => {
        const [low, high] = build.sidePosts[id];
        return [
          {
            id: `${id}Rod`,
            shape: {
              type: "strut" as const,
              radius: scaled<Dimension>(scaled<never>(0.5, key.rod), keyDiameter),
              from: sideRodAt(low, out),
              to: sideRodAt(high, out),
              round: true,
            },
            color: colors.body,
          },
          ...[low, high].map((share, index) => ({
            id: `${id}Post${index}`,
            shape: {
              type: "strut" as const,
              radius: scaled<Dimension>(scaled<never>(0.5, posts.width), keyDiameter),
              from: { ...wallAt(share, out), offset: rooted(out) },
              to: sideRodAt(share, out),
            },
            color: colors.body,
          })),
        ];
      }),
    ],
    connections: [
      placeAt("body", { y: bodyY }),
      bow.connection,
      placeAt("bell", { y: bodyY, z: bellZ }),
      placeAt("neckCollar", { y: sum(up(1), scaled(scaled<never>(-1, collar.over), neckDiameter)) }),
      neckBend.connection,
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
          ...wallAt(strap.at, BACK),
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
      ...SIDE_ROWS.map(({ id, keys: things }) => ({
        type: "apart" as const,
        things,
        from: [...things, `${id}Post0`, `${id}Post1`, "bell"],
      })),
    ],
    fits: [
      {
        parts: ["bellBrace", "body", "bell"],
        depth: scaled(scaled<never>(0.5, brace.width), neckDiameter),
      },
      {
        parts: ["body", "keyPost0", "keyPost1", "keyPost2"],
        depth: scaled(scaled<never>(0.5, posts.width), keyDiameter),
      },
      {
        parts: ["keyRod", "keyPost0", "keyPost1", "keyPost2"],
        depth: larger(scaled(scaled<never>(0.5, posts.width), keyDiameter), scaled(scaled<never>(0.5, key.rod), keyDiameter)),
      },
      ...SIDE_ROWS.flatMap(({ id }) => [
        {
          parts: ["body", `${id}Post0`, `${id}Post1`],
          depth: scaled(scaled<never>(0.5, posts.width), keyDiameter),
        },
        {
          parts: [`${id}Rod`, `${id}Post0`, `${id}Post1`],
          depth: larger(scaled(scaled<never>(0.5, posts.width), keyDiameter), scaled(scaled<never>(0.5, key.rod), keyDiameter)),
        },
      ]),
      {
        parts: ["body", ...rows.map(({ id }) => `${id}Hole`)],
        depth: scaled(scaled<never>(0.5, difference<never>(1, bore)), bodyDiameter),
      },
      {
        parts: ["neckCollar", "neckBend"],
        depth: scaled(scaled<never>(0.5, difference<never>(collar.width, 1)), neckDiameter),
      },
      { parts: ["body", "strapRing"], depth: scaled(strap.wire, neckDiameter) },
    ],
    joints: keys.map(({ joint }) => joint),
    sites: touching([
      {
        id: "mouthpiece",
        at: {
          part: "mouthpiece",
          axes: "model",
          align: { y: "max" },
          facing: back,
        },
      },
      {
        id: "neckStrapRing",
        at: { part: "strapRing", axes: "model", facing: back },
      },
      ...(
        [
          { id: "leftKeys", middle: "leftKey2", ends: ["leftKey1", "leftKey3"] },
          { id: "rightKeys", middle: "rightKey2", ends: ["rightKey1", "rightKey3"] },
        ] as const
      ).map(({ id, middle, ends: [first, last] }) => ({
        id,
        at: {
          part: middle,
          axes: "model" as const,
          align: { y: "max" as const },
          facing: front,
        },
        rides: null,
        width: keyDiameter,
        depth: sum<Dimension>(
          scaled(larger<never>(
            difference<never>(build.keys[first], build.keys[last]),
            difference<never>(build.keys[last], build.keys[first]),
          ), bodyLength),
          keyDiameter,
        ),
      })),
      ...keys.map(({ site }) => site),
      {
        id: "bell",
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

/** A way out of the body, one long. */
interface Side {
  readonly x: number;
  readonly z: number;
}
