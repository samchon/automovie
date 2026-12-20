import type { StationeryDrawDimension } from "./StationeryDrawDimension";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypePaper } from "../../models/props/equipment/AutoMovieArchetypePaper";
import { STATIONERY_DRAW_NAMES } from "./STATIONERY_DRAW_NAMES";
import { drawStationery } from "./drawStationery";

/** The saved stationery kind of each format. */
const KINDS = { sheet: "paper", foldedMap: "map" } as const;

/** How far inside the near edge a loose sheet is pinched, metres. */
const INSET: number = 0.02;

/**
 * A loose sheet or a folded map lying flat, its head toward `-Z`.
 *
 * The map is two equal layers. The upper one turns about the crease between
 * them at `+X`, so both rest on one plane when it is unfolded.
 */
export function createPaperArchetype(
  params: AutoMovieArchetypePaper.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePaper.Affordance,
  StationeryDrawDimension
> {
  const length = { dimension: "length" } as const;
  const width = { dimension: "width" } as const;
  const thickness = { dimension: "thickness" } as const;
  const mass = { dimension: "mass" } as const;
  const { location, id, format = "sheet", ...fixed } = params;
  const kind = KINDS[format];
  const draw = drawStationery(kind, fixed, seed);
  const folded = format === "foldedMap";
  const base = folded ? "map" : "sheet";
  const half = { operator: "*", left: 0.5, right: thickness } as const;
  const edge = { operator: "*", left: 0.5, right: length } as const;
  const pinch = folded ? edge : { operator: "-", left: edge, right: INSET } as const;
  const layer = {
    type: "box", width, height: folded ? half : thickness, depth: length,
  } as const;
  return {
    type: "model", location, id: id ?? "stationery",
    name: STATIONERY_DRAW_NAMES[kind],
    draw,
    parts: [
      { id: base, shape: layer, color: "#f4f2ec" },
      ...(folded ? [{ id: "panel", shape: layer, color: "#e4e2cd" }] : []),
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: base, align: { y: "min" as const } },
      },
      ...(folded
        ? [
            {
              parent: { part: base, align: { y: "max" as const } },
              child: { part: "panel", align: { y: "min" as const } },
            },
          ]
        : []),
    ],
    joints: folded
      ? [
          {
            id: "fold",
            kind: "hinge",
            at: {
              part: base,
              align: { x: "max", y: "max" },
              facing: {
                out: { x: 0, y: 0, z: -1 },
                along: { x: -1, y: 0, z: 0 },
              },
            },
            travel: 180,
            carries: ["panel"],
          },
        ]
      : [],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: null,
          offset: { y: half, z: pinch },
        },
        grip: "precision",
        aperture: thickness,
        length: width,
      },
      {
        // On the map's panel, which its fold turns.
        id: "face",
        kind: "surface",
        direction: "normal",
        at: { part: folded ? "panel" : base, align: { y: "max" } },
        width,
        depth: length,
      },
      ...(folded
        ? ([
            {
              id: "support-grip",
              kind: "handle",
              symmetry: "none",
              at: { part: base, align: { z: "max" } },
              grip: "precision",
              aperture: layer.height,
              length: width,
            },
            {
              id: "fold-edge",
              kind: "handle",
              symmetry: "none",
              at: {
                part: "panel",
                align: { x: "min" },
                facing: { out: { x: 0, y: 1, z: 0 }, along: "z" },
              },
              grip: "precision",
              aperture: layer.height,
            },
          ] as const)
        : []),
    ],
    physics: { mass, material: "paper", acoustic: "soft" },
  };
}
