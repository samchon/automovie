import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePaper } from "../../models/props/equipment/AutoMovieArchetypePaper";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { sheetOf } from "../yielding-parts/sheetOf";
import { PAPER_COLORS } from "./PAPER_COLORS";
import { STATIONERY_DRAW_NAMES } from "./STATIONERY_DRAW_NAMES";
import type { StationeryDrawDimension } from "./StationeryDrawDimension";
import { drawStationery } from "./drawStationery";

/**
 * A loose sheet or a folded map lying flat, its head toward `-Z`.
 *
 * A sheet hangs limp from its pinch where its paper was measured. A map is a
 * stack of equal layers, folded to and fro. Each turns about the crease it
 * shares with the one below, at `+X` and `-X` by turns, so all of them lie on
 * one plane when the map is unfolded.
 */
export function createPaperArchetype(
  params: AutoMovieArchetypePaper.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypePaper.Affordance, Dimension> {
  return params.format === "foldedMap"
    ? createMap(params, seed)
    : createSheet(params, seed);
}
type Dimension = StationeryDrawDimension;

type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** How far inside the near edge a loose sheet is pinched unless stated, metres. */
const PINCH: number = 0.02;

/** Uncoated paper scatters light evenly. Estimated. */
const UNCOATED: number = 0.9;

function createSheet(
  params: AutoMovieArchetypePaper.ISheetParams,
  seed: number | undefined,
): IAutoMovieModelDeclaration<AutoMovieArchetypePaper.Affordance, Dimension> {
  const { location, id, format: _format, sheet, colors: own, ...fixed } = params;
  const colors = { ...PAPER_COLORS, ...own };
  const length = quantity<Dimension>("length");
  const width = quantity<Dimension>("width");
  const thickness = quantity<Dimension>("thickness");
  return {
    type: "model",
    location,
    id: id ?? "stationery",
    name: STATIONERY_DRAW_NAMES.paper,
    draw: drawStationery("paper", { pinch: PINCH, ...fixed }, seed),
    parts: [
      {
        id: "sheet",
        shape: { type: "box", width, height: thickness, depth: length },
        color: colors.paper,
        roughness: UNCOATED,
        ...sheetOf(sheet, "z", ["grip"]),
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "sheet", align: { y: "min" } } },
    ],
    sites: touching([
      {
        id: "grip",
        symmetry: "none",
        at: {
          part: "sheet",
          align: { z: "max" },
          offset: { z: scaled(-1, quantity<Dimension>("pinch")) },
        },
        aperture: thickness,
        length: width,
      },
      {
        id: "face",
        at: { part: "sheet", align: { y: "max" } },
        width,
        depth: length,
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "paper",
      acoustic: "soft",
    },
  };
}

function createMap(
  params: AutoMovieArchetypePaper.IFoldedMapParams,
  seed: number | undefined,
): IAutoMovieModelDeclaration<AutoMovieArchetypePaper.Affordance, Dimension> {
  const { location, id, format: _format, panels = 2, colors: own, ...fixed } = params;
  const colors = { ...PAPER_COLORS, ...own };
  const length = quantity<Dimension>("length");
  const width = quantity<Dimension>("width");
  const thickness = quantity<Dimension>("thickness");
  const layer: Bind = scaled(1 / panels, thickness);
  const shape = { type: "box", width, height: layer, depth: length } as const;
  const crease = (index: number) =>
    index === 0 ? ("fold" as const) : (`fold-${index + 1}` as const);
  // The layers above the lowest, each on the one named `under` it.
  const folds = Array.from({ length: panels - 1 }, (_, index) => ({
    part: index === 0 ? "panel" : `panel-${index + 1}`,
    joint: crease(index),
    under: index === 0 ? "map" : index === 1 ? "panel" : `panel-${index}`,
    rides: index === 0 ? null : crease(index - 1),
    // The creases lie at `+X` and `-X` by turns.
    side: index % 2 === 0 ? 1 : -1,
  }));
  const last = folds[folds.length - 1]!;
  return {
    type: "model",
    location,
    id: id ?? "stationery",
    name: STATIONERY_DRAW_NAMES.map,
    draw: drawStationery("map", fixed, seed),
    parts: [
      { id: "map", shape, color: colors.paper, roughness: UNCOATED },
      ...folds.map(({ part }) => ({
        id: part,
        shape,
        color: colors.folded,
        roughness: UNCOATED,
      })),
    ],
    connections: [
      { parent: { part: null }, child: { part: "map", align: { y: "min" } } },
      ...folds.map(
        ({ part, under }) =>
          ({
            parent: { part: under, align: { y: "max" } },
            child: { part, align: { y: "min" } },
          }) as const,
      ),
    ],
    joints: folds.map(
      ({ part, joint, under, rides, side }) =>
        ({
          id: joint,
          kind: "hinge",
          at: {
            part: under,
            align: { x: side === 1 ? "max" : "min", y: "max" },
            facing: {
              out: { x: 0, y: 0, z: -side },
              along: { x: -side, y: 0, z: 0 },
            },
          },
          travel: 180,
          carries: [part],
          rides,
        }) as const,
    ),
    sites: touching([
      {
        id: "grip",
        symmetry: "none",
        at: {
          part: null,
          offset: { y: scaled(0.5, thickness), z: scaled(0.5, length) },
        },
        aperture: thickness,
        length: width,
      },
      {
        // On the map's uppermost panel, which its folds turn.
        id: "face",
        at: { part: last.part, align: { y: "max" } },
        width,
        depth: length,
      },
      {
        id: "supportGrip",
        symmetry: "none",
        at: { part: "map", align: { z: "max" } },
        aperture: layer,
        length: width,
      },
      {
        // The uppermost panel's free edge, across from its crease.
        id: "foldEdge",
        symmetry: "none",
        at: {
          part: last.part,
          align: { x: last.side === 1 ? "min" : "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: "z" },
        },
        aperture: layer,
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "paper",
      acoustic: "soft",
    },
  };
}
