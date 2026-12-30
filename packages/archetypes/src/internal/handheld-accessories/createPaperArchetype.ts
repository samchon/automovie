import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePaper } from "../../models/props/equipment/AutoMovieArchetypePaper";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { quotient } from "../authored-measures/quotient";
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
  const count = {
    name: "panels", value: panels, least: 2, most: MOST_COPIES,
    reason: "A crease joins two panels.",
  };
  const layer: Bind = scaled(quotient<never>(1, panels), thickness);
  const base = (height: Bind) => ({
    id: "map", shape: { type: "box" as const, width, height, depth: length },
    color: colors.paper, roughness: UNCOATED,
  });
  const fold = (
    part: string, joint: string, under: string, rides: string | null, side: 1 | -1,
  ): IAutoMovieModelDeclaration.IGroupBody<Dimension> => ({
    parts: [{
      id: part, shape: { type: "box", width, height: layer, depth: length },
      color: colors.folded, roughness: UNCOATED,
    }],
    connections: [{
      parent: { part: under, align: { y: "max" } },
      child: { part, align: { y: "min" } },
    }],
    joints: [{
      id: joint,
      kind: "hinge",
      at: {
        part: under,
        align: { x: side === 1 ? "max" : "min", y: "max" },
        facing: { out: { x: 0, y: 0, z: -side }, along: { x: -side, y: 0, z: 0 } },
      },
      travel: 180,
      carries: [part],
      rides,
    }],
  });
  const later = (side: 1 | -1) => fold(
    "panel-{crease}", "fold-{crease}", "panel-{crease.previous}", "fold-{crease.previous}", side,
  );
  // The free edge is across from the uppermost crease.
  const exposed = (part: string, x: "min" | "max"): IAutoMovieModelDeclaration.IGroupBody<Dimension> => ({
    sites: touching([
      {
        id: "face",
        at: { part, align: { y: "max" } },
        width,
        depth: length,
      },
      {
        id: "foldEdge",
        symmetry: "none",
        at: {
          part,
          align: { x },
          facing: { out: { x: 0, y: 1, z: 0 }, along: "z" },
        },
        aperture: layer,
      },
    ]),
  });
  return {
    type: "model",
    location,
    id: id ?? "stationery",
    name: STATIONERY_DRAW_NAMES.map,
    draw: drawStationery("map", fixed, seed),
    parts: [],
    connections: [{ parent: { part: null }, child: { part: "map", align: { y: "min" } } }],
    groups: [{
      index: "sheet",
      count,
      oddCount: exposed("panel-{sheet.last}", "max"),
      evenCount: {
        groups: [{
          index: "extraPanel",
          count,
          extra: -2,
          empty: exposed("panel", "min"),
          atFirst: exposed("panel-{sheet.last}", "min"),
        }],
      },
      empty: { parts: [base(thickness)] },
      atFirst: {
        parts: [base(layer)],
        groups: [{
          index: "joint",
          first: 1,
          extra: -1,
          count,
          atFirst: fold("panel", "fold", "map", null, 1),
          atSecond: {
            ...fold("panel-2", "fold-2", "panel", "fold", -1),
            groups: [{
              index: "crease",
              first: 3,
              extra: -3,
              count,
              odd: later(1),
              even: later(-1),
            }],
          },
        }],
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
            id: "supportGrip",
            symmetry: "none",
            at: { part: "map", align: { z: "max" } },
            aperture: layer,
            length: width,
          },
        ]),
      },
    }],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "paper",
      acoustic: "soft",
    },
  };
}
