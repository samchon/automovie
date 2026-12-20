import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelLimit,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeScenicShip } from "../../models/vehicles/water/AutoMovieArchetypeScenicShip";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { SCENIC_SHIP_PASSAGE } from "./SCENIC_SHIP_PASSAGE";
import { SCENIC_SHIP_PROFILES } from "./SCENIC_SHIP_PROFILES";
import { SCENIC_SHIP_UNITS } from "./SCENIC_SHIP_UNITS";
import { declareShipOars } from "./declareShipOars";
import { declareShipSails } from "./declareShipSails";

type Affordance = AutoMovieArchetypeScenicShip.Affordance;
type Dimension = AutoMovieArchetypeScenicShip.Dimension;
type Kind = AutoMovieArchetypeScenicShip.Kind;
type Expr =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;
type BoundVector3 = IAutoMovieModelDeclaration.IBind<
  IAutoMovieVector3,
  Dimension
>;
type ShipBoxRow = IAutoMovieModelDeclaration.IBind<IBoxRow, Dimension>;

const scale = (factor: number, right: Expr): Expr => ({
  operator: "*",
  left: factor,
  right,
});

const add = (left: Expr, right: Expr): Expr => ({
  operator: "+",
  left,
  right,
});

const NAMES: Readonly<Record<Kind, string>> = {
  oared: "oared ship",
  squareSail: "square-rigged ship",
  wheelhouse: "wheelhouse vessel",
};

function shipLimits(
  source: string,
): Readonly<Record<Dimension, IAutoMovieModelLimit<Dimension>>> {
  const positive = (unit: "m" | "kg"): IAutoMovieModelLimit<Dimension> => ({
    minimum: 0,
    maximum: null,
    open: "minimum",
    required: true,
    unit,
    source,
  });
  return {
    length: positive("m"),
    beam: positive("m"),
    draft: positive("m"),
    freeboard: positive("m"),
    mass: positive("kg"),
  };
}

/** A rigid, fictional ship for people on deck. */
export function createScenicShipArchetype(
  params: AutoMovieArchetypeScenicShip.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind } = params;
  const { gap, width, rail, radius } = SCENIC_SHIP_PASSAGE;
  const length: Expr = { dimension: "length" };
  const beam: Expr = { dimension: "beam" };
  const draft: Expr = { dimension: "draft" };
  const deck: Expr = { dimension: "freeboard" };
  const half: Expr = scale(0.5, beam);
  const helm: Expr = scale(kind === "wheelhouse" ? 0.16 : -0.322, length);
  // Station and the deck's half-width there.
  const sections: readonly (readonly [Expr, Expr])[] = [
    [scale(-0.5, length), scale(0.5 * SCENIC_SHIP_PROFILES[kind].stern, beam)],
    [scale(-1 / 3, length), half],
    [scale(1 / 3, length), half],
    [scale(0.5, length), scale(0.5 * 0.035, beam)],
  ];
  const tone: string = "#beac8d";
  const railing = (
    sign: number,
    stations: readonly (readonly [Expr, Expr])[],
  ): BoundVector3[] =>
    stations.map(([z, x]) => ({
      x: scale(sign, x),
      y: add(deck, rail),
      z,
    }));
  // The port rail stops at the two edges of the boarding gap.
  const rails: readonly (readonly [string, BoundVector3[]])[] = [
    ["starboard", railing(-1, sections)],
    ["port-aft", railing(1, [...sections.slice(0, 2), [-gap / 2, half]])],
    ["port-fore", railing(1, [[gap / 2, half], ...sections.slice(2)])],
  ];
  const fittings: Pick<
    IAutoMovieModelDeclaration<Affordance, Dimension>,
    "parts" | "connections" | "sites"
  > =
    kind === "oared"
      ? declareShipOars()
      : kind === "squareSail"
        ? { parts: declareShipSails() }
        : declareBoxes<Dimension>(wheelhouse(helm));
  const pedestal = declareBoxes<Dimension>([
    {
      // A plain pedestal shows the performer which way to face.
      id: "helm-pedestal",
      size: [0.36, 0.9, 0.24],
      on: {
        part: null,
        offset: { y: deck, z: add(helm, 0.6) },
      },
      by: { y: "min" },
      color: "#695442",
    },
  ]);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "scenicShip",
    name: NAMES[kind],
    draw: {
      family: "scenic ship",
      units: SCENIC_SHIP_UNITS,
      seed,
      fixed: params,
      choices: {
        kind: {
          value: params.kind,
          options: {
            oared: { limits: shipLimits(SCENIC_SHIP_PROFILES.oared.source) },
            squareSail: {
              limits: shipLimits(SCENIC_SHIP_PROFILES.squareSail.source),
            },
            wheelhouse: {
              limits: shipLimits(SCENIC_SHIP_PROFILES.wheelhouse.source),
            },
          },
        },
      },
    },
    parts: [
      ...(
        [
          ["hull-bottom", scale(-1, draft), 0.44, 0, 0.87, "#8b4e35"],
          [
            "hull-topsides",
            0,
            0.87,
            deck,
            1,
            kind === "wheelhouse" ? "#344d62" : "#634b37",
          ],
        ] as const
      ).map(
        ([
          part,
          low,
          lower,
          high,
          upper,
          color,
        ]): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        > => ({
          id: part,
          shape: {
            type: "loft",
            outer: sections.map(([z, x]) => [
              { x: scale(-lower, x), y: low, z },
              { x: scale(-upper, x), y: high, z },
              { x: scale(upper, x), y: high, z },
              { x: scale(lower, x), y: low, z },
            ]),
          },
          color,
        }),
      ),
      ...rails.flatMap(
        ([
          side,
          points,
        ]): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        >[] => [
          {
            id: `rail-${side}`,
            shape: { type: "path", radius, points },
            color: tone,
          },
          ...declareBars<Dimension>(
            points.map((top, k) => ({
              id: `post-${side}-${k}`,
              radius,
              from: { part: null, offset: { ...top, y: deck } },
              to: { part: null, offset: top },
              color: tone,
            })),
          ),
        ],
      ),
      ...fittings.parts,
      ...pedestal.parts,
    ],
    connections: [...(fittings.connections ?? []), ...pedestal.connections],
    sites: [
      {
        id: "deck",
        kind: "surface",
        at: {
          part: null,
          offset: { x: { operator: "-", left: half, right: width / 2 }, y: deck },
        },
        width,
        depth: scale(2 / 3, length),
      },
      {
        id: "boarding",
        kind: "surface",
        at: {
          part: null,
          offset: { x: { operator: "-", left: half, right: width / 2 }, y: deck },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        width: gap - 2 * radius,
        depth: width,
      },
      {
        id: "aftDeck",
        kind: "surface",
        at: {
          part: null,
          offset: { y: deck, z: scale(-0.24, length) },
        },
        width: scale(0.38, beam),
        depth: scale(0.07, length),
      },
      {
        id: "helm",
        kind: "surface",
        at: { part: null, offset: { y: deck, z: helm } },
        width: 0.85,
        depth: 0.75,
      },
      ...(fittings.sites ?? []),
    ],
    physics: {
      mass: { dimension: "mass" },
      material: kind === "wheelhouse" ? "steel" : "wood",
    },
  };
}

/** A house with a glazed front, open aft, its roof 2.15 m over the deck. */
function wheelhouse(helm: Expr): ShipBoxRow[] {
  const wall = { thickness: 0.12, height: 1.05 };
  const opening: number = 2.15 - wall.height;
  const width: Expr = scale(0.49, { dimension: "beam" });
  const length: Expr = scale(0.23, { dimension: "length" });
  const freeboard: Expr = { dimension: "freeboard" };
  const paint = { color: "#d8dadd" };
  const sides = [
    [-1, "min"],
    [1, "max"],
  ] as const;
  return [
    {
      id: "wheelhouse-roof",
      size: [width, 0.14, length],
      on: {
        part: null,
        offset: { y: add(freeboard, 2.15), z: helm },
      },
      ...paint,
    },
    {
      id: "wheelhouse-front",
      size: [width, wall.height, wall.thickness],
      on: {
        part: null,
        offset: {
          y: freeboard,
          z: add(helm, scale(0.5, length)),
        },
      },
      by: { y: "min", z: "max" },
      ...paint,
    },
    {
      id: "wheelhouse-window",
      size: [width, opening, 0.065],
      on: {
        part: "wheelhouse-front",
        align: { y: "max", z: "max" },
        offset: { z: -0.045 },
      },
      by: { y: "min" },
      color: "#557485",
    },
    ...sides.flatMap(([side, edge]): ShipBoxRow[] => [
      {
        id: `wheelhouse-side-${side}`,
        size: [wall.thickness, wall.height, length],
        on: {
          part: null,
          offset: {
            x: scale(0.5 * side, width),
            y: freeboard,
            z: helm,
          },
        },
        by: { x: edge, y: "min" },
        ...paint,
      },
      ...(
        [
          ["aft", "min"],
          ["fore", "max"],
        ] as const
      ).map(
        ([end, face]): ShipBoxRow => ({
          id: `wheelhouse-pillar-${side}-${end}`,
          size: [wall.thickness, opening, wall.thickness],
          on: {
            part: `wheelhouse-side-${side}`,
            align: { y: "max", z: face },
          },
          by: { y: "min", z: face },
          ...paint,
        }),
      ),
    ]),
  ];
}
