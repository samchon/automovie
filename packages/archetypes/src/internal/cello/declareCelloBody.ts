import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeCello } from "../../models/music/AutoMovieArchetypeCello";
import { chamferedSection } from "../authored-measures/chamferedSection";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { bevelledBlock } from "../device-parts/bevelledBlock";
import { boxPart } from "../device-parts/boxPart";
import { extrudedPart } from "../device-parts/extrudedPart";
import { placeAt } from "../device-parts/placeAt";
import { rodPart } from "../device-parts/rodPart";
import { roundPart } from "../device-parts/roundPart";
import { roundedOutline } from "../device-parts/roundedOutline";
import { CELLO_BUILD } from "./CELLO_BUILD";
import { celloOutline } from "./celloOutline";

type Dimension = AutoMovieArchetypeCello.Dimension;

const VARNISH = "#8a3d12";
const RIB = "#74310d";
const EBONY = "#17110d";
const STEEL = "#b9bcc2";
const STRING = "#d8dbe0";

/** Turns a round part's own `+Y` to the model's `-X`, so it lies across. */
const ACROSS = { z: 90 } as const;

/** Each string by its place across, in spacings from the middle, and its peg's side. */
const STRINGS = [
  { id: "string1", across: 1.5, side: 1 },
  { id: "string2", across: 0.5, side: 1 },
  { id: "string3", across: -0.5, side: -1 },
  { id: "string4", across: -1.5, side: -1 },
] as const;

/**
 * A cello standing on its endpin, belly toward `+Z`, the player behind it. The
 * highest string is on `+X`, the player's left. The strings run from the
 * tailpiece over the bridge and the nut to the pegs. The fingerboard and the
 * neck behind it lean back on one straight line, which runs from the nut to the
 * fingerboard's projection on the bridge. The pegs turn in the pegbox and the
 * endpin slides up into the body.
 */
export function declareCelloBody(
  params: AutoMovieArchetypeCello.ICelloParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeCello.Affordance, Dimension> {
  const { outline, soundHole, neck, bridge, tailpiece, ...build } = {
    ...CELLO_BUILD,
    ...params.build,
  };
  const strings = STRINGS.map((string, index) => ({
    ...string,
    peg: build.pegs.along[index]!,
  }));
  const bodyLength = quantity<Dimension>("bodyLength");
  const waist = quantity<Dimension>("waist");
  const upperBout = quantity<Dimension>("upperBout");
  const bodyDepth = quantity<Dimension>("bodyDepth");
  const bodyStop = quantity<Dimension>("bodyStop");
  const neckLength = quantity<Dimension>("neckLength");
  const neckWidth = quantity<Dimension>("neckWidth");
  const endpinLength = quantity<Dimension>("endpinLength");
  const bridgeHeight = quantity<Dimension>("bridgeHeight");
  const stringSpacing = quantity<Dimension>("stringSpacing");
  const size = {
    bodyLength,
    lowerBout: quantity<Dimension>("lowerBout"),
    waist,
    upperBout,
  };

  const share = (value: number) => scaled(value, bodyLength);
  const up = (value: number) => sum(endpinLength, share(value));
  const alongNeck = (value: number) => sum(up(1), scaled(value, neckLength));
  const front = scaled(0.5, bodyDepth);
  /** A height off the belly, in bridge heights. */
  const off = (value: number) => sum(front, scaled(value, bridgeHeight));
  const plate = scaled(build.plate, bodyDepth);
  const bridgeY = difference(up(1), bodyStop);
  const stringRadius = scaled(build.strings.thick / 2, stringSpacing);
  const boardThickness = scaled(neck.board, neckWidth);
  const boardLength = quantity<Dimension>("boardLength");
  /** The board's face where it meets the nut. */
  const nutFoot = off(0.1);
  /** How far the board's line rises off the belly for each metre from the nut. */
  const lean = {
    operator: "/",
    left: difference<Dimension>(
      sum<Dimension>(front, quantity<Dimension>("projection")),
      nutFoot,
    ),
    right: sum<Dimension>(bodyStop, neckLength),
  } as const;
  /** The board's face this far below the nut. */
  const face = (below: ReturnType<typeof share>) =>
    sum<Dimension>(nutFoot, { operator: "*", left: lean, right: below });
  const onNeck = (value: number) => scaled(value, neckLength);
  const neckHalf = scaled(neck.depth / 2, neckWidth);
  /** Middle of the neck behind the board, this far below the nut. */
  const neckZ = (below: ReturnType<typeof share>) =>
    difference(face(below), sum(boardThickness, neckHalf));
  const nutTop = off(0.15);
  const nutEnd = sum(alongNeck(1), scaled(0.15, neckWidth));
  /** Middle of the pegbox, which leans back from the nut. */
  const pegboxZ = (value: number) =>
    difference(neckZ(onNeck(0)), onNeck(0.25 * value));
  const level = (
    y: ReturnType<typeof up>,
    halfWidth: ReturnType<typeof share>,
    halfDepth: ReturnType<typeof share>,
    z: ReturnType<typeof up> | ReturnType<typeof neckZ>,
  ) =>
    chamferedSection("xz", y, halfWidth, halfDepth, scaled(0.4, halfDepth), {
      x: 0,
      other: z,
    });
  const boardZ = (below: ReturnType<typeof share>) =>
    difference(face(below), scaled(0.5, boardThickness));
  const upright = (z: ReturnType<typeof off>, wide: number, thick: number) =>
    chamferedSection(
      "xy",
      z,
      scaled(wide / 2, stringSpacing),
      scaled(thick / 2, bridgeHeight),
      scaled(0.15 * thick, bridgeHeight),
      { x: 0, other: bridgeY },
    );
  // The strings lie in the bridge's upper edge.
  const saddle = bridge[bridge.length - 1]!;
  const bridgeTop = difference(off(1), stringRadius);
  const { lower, upper } = tailpiece;
  const opening = (side: 1 | -1) =>
    roundedOutline(
      scaled(soundHole.width, waist),
      share(soundHole.length),
      scaled(0.45 * soundHole.width, waist),
      {
        x: scaled(soundHole.across * side, waist),
        y: difference(bodyLength, bodyStop),
      },
    );
  const pegAt = (value: number, x: ReturnType<typeof share>) => ({
    x,
    y: alongNeck(1 + value),
    z: pegboxZ(value),
  });
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "cello",
    name: "cello",
    draw,
    stands: true,
    parts: [
      extrudedPart(
        "body",
        celloOutline(size, outline, 0.97),
        scaled(0.9, bodyDepth),
        RIB,
        [celloOutline(size, outline, 0.94)],
      ),
      extrudedPart("back", celloOutline(size, outline, 1), plate, VARNISH),
      extrudedPart(
        "belly",
        celloOutline(size, outline, 1),
        plate,
        "#a34e1a",
        [opening(1), opening(-1)],
      ),
      rodPart(
        "endpin",
        scaled(build.endpin.thick / 2, stringSpacing),
        {},
        { y: up(0.03) },
        STEEL,
        false,
      ),
      roundPart(
        "endButton",
        stringSpacing,
        share(0.03),
        EBONY,
        scaled(0.525 * build.endpin.thick, stringSpacing),
      ),
      {
        id: "neckHeel",
        shape: {
          type: "loft",
          outer: [
            level(
              up(0.98),
              scaled(0.5, neckWidth),
              scaled(0.6, bodyDepth),
              scaled(0.1, bodyDepth),
            ),
            level(
              alongNeck(0.06),
              scaled(0.5, neckWidth),
              scaled(0.4, bodyDepth),
              scaled(0.25, bodyDepth),
            ),
            level(
              alongNeck(0.22),
              scaled(0.5, neckWidth),
              neckHalf,
              neckZ(onNeck(0.78)),
            ),
          ],
        },
        color: VARNISH,
      },
      {
        id: "neck",
        shape: {
          type: "loft",
          outer: [
            level(up(1), scaled(0.5, neckWidth), neckHalf, neckZ(onNeck(1))),
            level(alongNeck(1), scaled(0.45, neckWidth), neckHalf, neckZ(onNeck(0))),
          ],
        },
        color: VARNISH,
      },
      {
        id: "fingerboard",
        shape: {
          type: "loft",
          outer: [
            level(
              difference(alongNeck(1), boardLength),
              scaled(neck.flare / 2, neckWidth),
              scaled(0.5, boardThickness),
              boardZ(scaled(1, boardLength)),
            ),
            level(
              alongNeck(1),
              scaled(0.5, neckWidth),
              scaled(0.5, boardThickness),
              boardZ(onNeck(0)),
            ),
          ],
        },
        color: EBONY,
      },
      boxPart(
        "nut",
        neckWidth,
        scaled(0.15, neckWidth),
        sum(boardThickness, scaled(0.05, bridgeHeight)),
        EBONY,
      ),
      {
        id: "pegbox",
        shape: {
          type: "loft",
          outer: [
            level(alongNeck(1), scaled(0.45, neckWidth), neckHalf, neckZ(onNeck(0))),
            level(
              alongNeck(1.4),
              scaled(0.32, neckWidth),
              scaled(0.25, neckWidth),
              pegboxZ(0.4),
            ),
          ],
        },
        color: VARNISH,
      },
      roundPart("scroll", scaled(0.5, neckWidth), scaled(0.7, neckWidth), RIB),
      roundPart("scrollEyes", scaled(0.22, neckWidth), neckWidth, VARNISH),
      {
        id: "bridge",
        shape: {
          type: "loft",
          outer: [
            ...bridge
              .slice(0, -1)
              .map(({ up, wide, thick }) => upright(off(up), wide, thick)),
            upright(bridgeTop, saddle.wide, saddle.thick),
          ],
        },
        color: "#d8b98a",
      },
      {
        id: "tailpiece",
        shape: {
          type: "loft",
          outer: [
            ...[lower, upper].map((end) =>
              level(
                up(end.up),
                scaled(end.wide / 2, stringSpacing),
                plate,
                off(end.off),
              ),
            ),
          ],
        },
        color: EBONY,
      },
      rodPart(
        "tailGut",
        scaled(1.5, stringRadius),
        { y: up(lower.up + 0.01), z: off(lower.off) },
        { y: up(-0.005), z: scaled(1.05, front) },
        EBONY,
        true,
      ),
      rodPart(
        "tailGutEnd",
        scaled(1.5, stringRadius),
        { y: up(-0.005), z: scaled(1.05, front) },
        { y: up(-0.012) },
        EBONY,
        true,
      ),
      ...strings.flatMap(({ id, across, peg, side }) => {
        const wide = scaled(across, stringSpacing);
        const close = scaled(build.strings.nut * across, stringSpacing);
        const nutAt = { x: close, y: nutEnd, z: nutTop };
        const bridgeAt = { x: wide, y: bridgeY, z: off(1) };
        return [
          rodPart<Dimension>(id, stringRadius, bridgeAt, nutAt, STRING, false),
          rodPart<Dimension>(
            `${id}Tail`,
            stringRadius,
            { x: wide, y: up(upper.up - 0.01), z: sum(off(upper.off), plate) },
            bridgeAt,
            STRING,
            false,
          ),
          rodPart<Dimension>(
            `${id}End`,
            stringRadius,
            nutAt,
            {
              x: scaled(0.5, close),
              y: alongNeck(1 + peg),
              z: sum(pegboxZ(peg), scaled(0.26, neckWidth)),
            },
            STRING,
            false,
          ),
          rodPart<Dimension>(
            `${id}Peg`,
            scaled(0.08, neckWidth),
            pegAt(peg, scaled(-0.6 * side, neckWidth)),
            pegAt(peg, scaled(1.2 * side, neckWidth)),
            EBONY,
            false,
          ),
          bevelledBlock<Dimension>(
            `${id}PegHead`,
            {
              x: scaled(0.5, neckWidth),
              y: scaled(0.45, neckWidth),
              z: scaled(0.16, neckWidth),
            },
            scaled(0.035, neckWidth),
            EBONY,
          ),
        ];
      }),
    ],
    connections: [
      placeAt("body", { y: endpinLength }),
      placeAt("back", {
        y: endpinLength,
        z: scaled(-0.475, bodyDepth),
      }),
      placeAt("belly", { y: endpinLength, z: scaled(0.475, bodyDepth) }),
      placeAt("endButton", { y: up(-0.015) }),
      placeAt("nut", { y: alongNeck(1), z: nutTop }, { y: "min", z: "max" }),
      placeAt(
        "scroll",
        {
          y: sum(alongNeck(1.4), scaled(0.35, neckWidth)),
          z: pegboxZ(0.4),
        },
        { y: "center" },
        ACROSS,
      ),
      placeAt(
        "scrollEyes",
        {
          y: sum(alongNeck(1.4), scaled(0.35, neckWidth)),
          z: pegboxZ(0.4),
        },
        { y: "center" },
        ACROSS,
      ),
      ...strings.map(({ id, peg, side }) =>
        placeAt<Dimension>(
          `${id}PegHead`,
          pegAt(peg, scaled(1.4 * side, neckWidth)),
        ),
      ),
    ],
    joints: [
      ...strings.map(({ id, peg, side }) => ({
        // @todo No engine function winds a cord onto a part. Once one can, a turned
        // peg draws its string and tunes it.
        id: `${id}Peg` as const,
        kind: "knob" as const,
        at: {
          part: null,
          offset: pegAt(peg, scaled(0, neckWidth)),
          facing: { out: { x: side, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: build.pegs.turn,
        reverse: build.pegs.turn,
        carries: [`${id}Peg`, `${id}PegHead`],
        rides: null,
      })),
      {
        // @todo No joint can hold another or itself. Once one can, a screw in the
        // button holds the drawn pin.
        id: "endpinDraw",
        kind: "slider",
        at: {
          part: "endpin",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: scaled(build.endpin.draw, endpinLength),
        carries: ["endpin"],
        rides: null,
      },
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
        rides: "endpinDraw",
      },
      ...(
        [
          { id: "upperBoutLeft", side: 1 },
          { id: "upperBoutRight", side: -1 },
        ] as const
      ).map(({ id, side }) => ({
        id,
        kind: "surface" as const,
        direction: "normal" as const,
        at: {
          part: "body",
          offset: { x: scaled(0.5 * side, upperBout), y: share(1 - outline.upper) },
          facing: { out: { x: side, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        width: share(0.15),
        depth: bodyDepth,
      })),
      {
        id: "chestContact",
        kind: "surface",
        direction: "normal",
        at: {
          part: "back",
          align: { z: "min" },
          offset: { y: share(0.9) },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: scaled(0.8, upperBout),
        depth: share(0.15),
      },
      {
        id: "neck",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "neck",
          align: { x: "center", y: "center", z: "center" },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "precision",
        aperture: scaled(0.8, neckWidth),
        length: scaled(0.7, neckLength),
      },
      {
        id: "fingerboard",
        kind: "surface",
        direction: "normal",
        at: {
          part: "fingerboard",
          offset: { y: alongNeck(0.5), z: face(onNeck(0.5)) },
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
          offset: { y: bridgeY, z: bridgeTop },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: scaled(saddle.wide, stringSpacing),
        depth: scaled(saddle.thick, bridgeHeight),
      },
      ...STRINGS.map(({ id }) => ({
        id,
        kind: "bar" as const,
        symmetry: "none" as const,
        at: {
          part: id,
          align: { y: "center" as const },
          axes: "model" as const,
          facing: { out: { x: 0, y: 0, z: 1 }, along: "y" as const },
        },
        grip: "precision" as const,
        aperture: scaled(2, stringRadius),
        length: { part: id },
      })),
    ],
    physics: { mass: quantity<Dimension>("mass"), material: "wood" },
  };
}
