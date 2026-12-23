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
import { celloOutline } from "./celloOutline";

type Dimension = AutoMovieArchetypeCello.Dimension;

const VARNISH = "#8a3d12";
const RIB = "#74310d";
const EBONY = "#17110d";
const STEEL = "#b9bcc2";
const STRING = "#d8dbe0";

/** Where the bridge stands up the body, as an authored share of its length. */
const BRIDGE: number = 0.4;

/** Turns a round part's own `+Y` to the model's `-X`, so it lies across. */
const ACROSS = { z: 90 } as const;

/** Each string by its place across, in spacings from the middle. */
const STRINGS = [
  { id: "string1", across: 1.5, peg: 0.32, side: 1 },
  { id: "string2", across: 0.5, peg: 0.16, side: 1 },
  { id: "string3", across: -0.5, peg: 0.08, side: -1 },
  { id: "string4", across: -1.5, peg: 0.24, side: -1 },
] as const;

/**
 * A cello standing on its endpin, belly toward `+Z`, the player behind it. The
 * highest string is on `+X`, the player's left. The strings run from the
 * tailpiece over the bridge and the nut to the pegs. The fingerboard and the
 * neck behind it lean back on one straight line, which runs from the nut to the
 * fingerboard's projection on the bridge.
 */
export function declareCelloBody(
  params: AutoMovieArchetypeCello.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeCello.Affordance, Dimension> {
  const bodyLength = quantity<Dimension>("bodyLength");
  const waist = quantity<Dimension>("waist");
  const upperBout = quantity<Dimension>("upperBout");
  const bodyDepth = quantity<Dimension>("bodyDepth");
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
  const plate = scaled(0.05, bodyDepth);
  const bridgeY = up(BRIDGE);
  const stringRadius = scaled(0.08, stringSpacing);
  const boardThickness = scaled(0.2, neckWidth);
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
    right: sum<Dimension>(share(1 - BRIDGE), neckLength),
  } as const;
  /** The board's face this far below the nut. */
  const face = (below: ReturnType<typeof share>) =>
    sum<Dimension>(nutFoot, { operator: "*", left: lean, right: below });
  const onNeck = (value: number) => scaled(value, neckLength);
  const neckHalf = scaled(0.3, neckWidth);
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
      scaled(wide, stringSpacing),
      scaled(thick, bridgeHeight),
      scaled(0.3 * thick, bridgeHeight),
      { x: 0, other: bridgeY },
    );
  const bridgeTop = difference(off(1), stringRadius);
  const soundHole = (side: 1 | -1) =>
    roundedOutline(
      scaled(0.04, waist),
      share(0.17),
      scaled(0.018, waist),
      { x: scaled(0.32 * side, waist), y: share(BRIDGE) },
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
        celloOutline(size, 0.97),
        scaled(0.9, bodyDepth),
        RIB,
        [celloOutline(size, 0.94)],
      ),
      extrudedPart("back", celloOutline(size, 1), plate, VARNISH),
      extrudedPart("belly", celloOutline(size, 1), plate, "#a34e1a", [
        soundHole(1),
        soundHole(-1),
      ]),
      rodPart(
        "endpin",
        scaled(0.2, stringSpacing),
        {},
        { y: up(0.03) },
        STEEL,
        false,
      ),
      roundPart("endButton", stringSpacing, share(0.03), EBONY),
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
              scaled(0.68, neckWidth),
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
            upright(front, 3.75, 0.07),
            upright(off(0.35), 2.6, 0.06),
            upright(bridgeTop, 2, 0.03),
          ],
        },
        color: "#d8b98a",
      },
      {
        id: "tailpiece",
        shape: {
          type: "loft",
          outer: [
            level(up(0.05), scaled(1.1, stringSpacing), plate, off(0.15)),
            level(up(0.3), scaled(2.2, stringSpacing), plate, off(0.42)),
          ],
        },
        color: EBONY,
      },
      rodPart(
        "tailGut",
        scaled(1.5, stringRadius),
        { y: up(0.06), z: off(0.15) },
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
      ...STRINGS.flatMap(({ id, across, peg, side }) => {
        const wide = scaled(across, stringSpacing);
        const close = scaled(0.65 * across, stringSpacing);
        const nutAt = { x: close, y: nutEnd, z: nutTop };
        const bridgeAt = { x: wide, y: bridgeY, z: off(1) };
        return [
          rodPart<Dimension>(id, stringRadius, bridgeAt, nutAt, STRING, false),
          rodPart<Dimension>(
            `${id}Tail`,
            stringRadius,
            { x: wide, y: up(0.29), z: sum(off(0.42), plate) },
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
      ...STRINGS.map(({ id, peg, side }) =>
        placeAt<Dimension>(
          `${id}PegHead`,
          pegAt(peg, scaled(1.4 * side, neckWidth)),
        ),
      ),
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
          offset: { x: scaled(0.5 * side, upperBout), y: share(0.79) },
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
        width: scaled(4, stringSpacing),
        depth: scaled(0.06, bridgeHeight),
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
