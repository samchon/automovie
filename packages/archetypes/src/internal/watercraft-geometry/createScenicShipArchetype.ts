import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeScenicShip } from "../../vehicles/water/AutoMovieArchetypeScenicShip";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { SCENIC_SHIP_PASSAGE } from "./SCENIC_SHIP_PASSAGE";
import { SCENIC_SHIP_PROFILES } from "./SCENIC_SHIP_PROFILES";
import { SCENIC_SHIP_UNITS } from "./SCENIC_SHIP_UNITS";
import { bandsScenicShip } from "./bandsScenicShip";
import { declareShipOars } from "./declareShipOars";
import { declareShipSails } from "./declareShipSails";

type Affordance = AutoMovieArchetypeScenicShip.Affordance;
type Dimension = AutoMovieArchetypeScenicShip.Dimension;
type Kind = AutoMovieArchetypeScenicShip.Kind;

const NAMES: Readonly<Record<Kind, string>> = {
  oared: "oared ship",
  squareSail: "square-rigged ship",
  wheelhouse: "wheelhouse vessel",
};

/** A rigid, fictional ship for people on deck. */
export function createScenicShipArchetype(
  params: AutoMovieArchetypeScenicShip.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<Affordance, Dimension> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    Dimension,
    { kind: Kind }
  >({
    family: "scenic ship",
    units: SCENIC_SHIP_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          oared: { bands: bandsScenicShip(SCENIC_SHIP_PROFILES.oared) },
          squareSail: {
            bands: bandsScenicShip(SCENIC_SHIP_PROFILES.squareSail),
          },
          wheelhouse: {
            bands: bandsScenicShip(SCENIC_SHIP_PROFILES.wheelhouse),
          },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareScenicShip(dimensions.value, params.id),
  );
}

function declareScenicShip(
  dimensions: IAutoMovieModelDimensions<Dimension, { kind: Kind }>,
  id: string | undefined,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind } = dimensions.choices;
  const d = dimensions.values as Readonly<Record<Dimension, number>>;
  const { gap, width, rail, radius } = SCENIC_SHIP_PASSAGE;
  const half: number = sumArchetypeTerms([0.5, d.beam]);
  const deck: number = d.freeboard;
  const helm: number = sumArchetypeTerms([
    kind === "wheelhouse" ? 0.16 : -0.322,
    d.length,
  ]);
  // Station and the deck's half-width there.
  const sections: readonly (readonly [number, number])[] = [
    [
      sumArchetypeTerms([-0.5, d.length]),
      sumArchetypeTerms([SCENIC_SHIP_PROFILES[kind].stern, half]),
    ],
    [sumArchetypeTerms([-1 / 3, d.length]), half],
    [sumArchetypeTerms([1 / 3, d.length]), half],
    [sumArchetypeTerms([0.5, d.length]), sumArchetypeTerms([0.035, half])],
  ];
  const tone: string = "#beac8d";
  const railing = (
    sign: number,
    stations: readonly (readonly [number, number])[],
  ): IAutoMovieVector3[] =>
    stations.map(([z, x]) => ({
      x: sumArchetypeTerms([sign, x]),
      y: sumArchetypeTerms([1, deck], [rail]),
      z,
    }));
  // The port rail stops at the two edges of the boarding gap.
  const rails: readonly (readonly [string, IAutoMovieVector3[]])[] = [
    ["starboard", railing(-1, sections)],
    ["port-aft", railing(1, [...sections.slice(0, 2), [-gap / 2, half]])],
    ["port-fore", railing(1, [[gap / 2, half], ...sections.slice(2)])],
  ];
  const fittings: Pick<
    IAutoMovieModelDeclaration<Affordance>,
    "parts" | "connections" | "sites"
  > =
    kind === "oared"
      ? declareShipOars(d)
      : kind === "squareSail"
        ? { parts: declareShipSails(d) }
        : declareBoxes(wheelhouse(d, helm));
  const pedestal = declareBoxes([
    {
      // A plain pedestal shows the performer which way to face.
      id: "helm-pedestal",
      size: [0.36, 0.9, 0.24],
      on: {
        part: null,
        offset: { y: deck, z: sumArchetypeTerms([1, helm], [0.6]) },
      },
      by: { y: "min" },
      color: "#695442",
    },
  ]);
  return {
    id,
    name: NAMES[kind],
    dimensions,
    parts: [
      ...(
        [
          [
            "hull-bottom",
            sumArchetypeTerms([-1, d.draft]),
            0.44,
            0,
            0.87,
            "#8b4e35",
          ],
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
        ([part, low, lower, high, upper, color]): IAutoMovieModelElement => ({
          id: part,
          shape: {
            type: "loft",
            outer: sections.map(([z, x]) => [
              { x: sumArchetypeTerms([-lower, x]), y: low, z },
              { x: sumArchetypeTerms([-upper, x]), y: high, z },
              { x: sumArchetypeTerms([upper, x]), y: high, z },
              { x: sumArchetypeTerms([lower, x]), y: low, z },
            ]),
          },
          color,
        }),
      ),
      ...rails.flatMap(([side, points]): IAutoMovieModelElement[] => [
        {
          id: `rail-${side}`,
          shape: { type: "path", radius, points },
          color: tone,
        },
        ...declareBars(
          points.map((top, k) => ({
            id: `post-${side}-${k}`,
            radius,
            from: { part: null, offset: { ...top, y: deck } },
            to: { part: null, offset: top },
            color: tone,
          })),
        ),
      ]),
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
          offset: { x: sumArchetypeTerms([1, half], [-width / 2]), y: deck },
        },
        width,
        depth: sumArchetypeTerms([2 / 3, d.length]),
      },
      {
        id: "boarding",
        kind: "surface",
        at: {
          part: null,
          offset: { x: sumArchetypeTerms([1, half], [-width / 2]), y: deck },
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
          offset: { y: deck, z: sumArchetypeTerms([-0.24, d.length]) },
        },
        width: sumArchetypeTerms([0.38, d.beam]),
        depth: sumArchetypeTerms([0.07, d.length]),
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
      mass: d.mass,
      material: kind === "wheelhouse" ? "steel" : "wood",
    },
  };
}

/** A house with a glazed front, open aft, its roof 2.15 m over the deck. */
function wheelhouse(
  d: Readonly<Record<Dimension, number>>,
  helm: number,
): IBoxRow[] {
  const wall = { thickness: 0.12, height: 1.05 };
  const opening: number = 2.15 - wall.height;
  const width: number = sumArchetypeTerms([0.49, d.beam]);
  const length: number = sumArchetypeTerms([0.23, d.length]);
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
        offset: { y: sumArchetypeTerms([1, d.freeboard], [2.15]), z: helm },
      },
      ...paint,
    },
    {
      id: "wheelhouse-front",
      size: [width, wall.height, wall.thickness],
      on: {
        part: null,
        offset: {
          y: d.freeboard,
          z: sumArchetypeTerms([1, helm], [0.5, length]),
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
    ...sides.flatMap(([side, edge]): IBoxRow[] => [
      {
        id: `wheelhouse-side-${side}`,
        size: [wall.thickness, wall.height, length],
        on: {
          part: null,
          offset: {
            x: sumArchetypeTerms([0.5 * side, width]),
            y: d.freeboard,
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
        ([end, face]): IBoxRow => ({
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
