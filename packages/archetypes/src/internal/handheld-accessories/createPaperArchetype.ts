import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypePaper } from "../../models/props/equipment/AutoMovieArchetypePaper";
import { refuseArchetypeVariant } from "../seeded-parameters/refuseArchetypeVariant";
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
  params: AutoMovieArchetypePaper.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypePaper.Affordance,
  AutoMovieArchetypePaper.Dimension
> {
  const format: AutoMovieArchetypePaper.Format = params.format ?? "sheet";
  if (!Object.hasOwn(KINDS, format))
    return refuseArchetypeVariant("stationery", "format", format, KINDS);
  const kind = KINDS[format];
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawStationery(kind, params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { width, length, thickness, mass } = dimensions.value
    .values as Readonly<Record<AutoMovieArchetypePaper.Dimension, number>>;
  const folded: boolean = format === "foldedMap";
  const base: string = folded ? "map" : "sheet";
  // Half the closed thickness: one layer of a map, and the middle of either.
  const half: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { thickness: 1 } }] },
    { thickness },
  );
  // A loose sheet is pinched inside its near edge, a map at it.
  const pinch: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 0.5, powers: { length: 1 } },
        { factor: folded ? 0 : -INSET },
      ],
    },
    { length },
  );
  const layer = {
    type: "box",
    width,
    height: folded ? half : thickness,
    depth: length,
  } as const;
  return AutoMovieArchetype.compile({
    id: params.id,
    name: STATIONERY_DRAW_NAMES[kind],
    dimensions: dimensions.value,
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
  });
}
