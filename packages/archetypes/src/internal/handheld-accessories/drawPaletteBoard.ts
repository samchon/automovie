import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypePalette } from "../../models/props/equipment/AutoMovieArchetypePalette";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { outlineForm } from "../detail-forms/outlineForm";

type Dimension = AutoMovieArchetypePalette.Dimension;

/**
 * The hollow for the fingers between the oval's two ends: shares of the half width, and of the
 * way from under the thumb hole to the near edge.
 */
const HOLLOW = [
  [-0.97, 0.12],
  [-0.86, 0.2],
  [-0.72, 0.3],
  [-0.6, 0.44],
  [-0.52, 0.62],
  [-0.46, 0.8],
] as const;

/** An oval painter's palette, cut in beside its thumb hole. A sheet without a hole stays as it is. */
export function drawPaletteBoard(
  parts: IAutoMovieModelDeclaration<string, Dimension>["parts"],
): AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"] {
  const width = scaled<Dimension>(0.5, quantity("width"));
  const depth = scaled<Dimension>(0.5, quantity("depth"));
  const hole = scaled<Dimension>(0.5, quantity("thumbHole"));
  return parts.flatMap(({ id, shape }) => shape.type === "extrusion"
    ? [{ part: id, form: outlineForm<Dimension>(
        [
          { center: { x: 0, y: 0 }, radii: { x: width, y: depth }, from: -112.5, to: 180 },
          ...HOLLOW.map(([across, down]) => ({
            x: scaled<Dimension>(across, width),
            y: sum(scaled<Dimension>(scaled<never>(-1, down), depth), scaled<Dimension>(difference<never>(down, 1), hole)),
          })),
        ],
        quantity("thickness"),
        [[0, 0.99], [0.25, 1], [0.75, 1], [1, 0.99]],
        [[{ center: { x: difference(quantity("inset"), width), y: 0 }, radii: { x: hole, y: hole }, from: 0, to: 360 }]],
      ) }]
    : []);
}
