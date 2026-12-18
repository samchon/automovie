import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelElement } from "@automovie/interface";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeBugle } from "../../models/music/AutoMovieArchetypeBugle";
import { BUGLE_MARCHING_BRASS } from "../percussion-geometry/BUGLE_MARCHING_BRASS";
import { MARCHING_CONSTRUCTION_ESTIMATES } from "../percussion-geometry/MARCHING_CONSTRUCTION_ESTIMATES";
import { drawInstrument } from "./drawInstrument";

/**
 * A bugle lying on its side: two straight runs of tube along `X`, a bell's
 * width apart and joined at both ends, the bell on the lower run's `+X` end and
 * the mouthpiece on the upper run's `-X` end.
 */
export function createBugleArchetype(
  params: AutoMovieArchetypeBugle.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeBugle.Affordance,
  AutoMovieArchetypeBugle.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawInstrument("bugle", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const values = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeBugle.Dimension, number>
  >;
  const { mass } = values;
  // The bell's radius, to either side of the bugle's middle plane.
  const half = (factor: number): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor, powers: { bell: 1 } }] },
      values,
    );
  const rim: number = half(0.5);
  const opposite: number = half(-0.5);
  const radius: number = MARCHING_CONSTRUCTION_ESTIMATES.tube / 2;
  // A place along the bugle: a share of its length, and a gap from that.
  const along = (factor: number, gap: number = 0): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor, powers: { length: 1 } }, { factor: gap }] },
      values,
    );
  const back: number = along(-1 / 2);
  const front: number = along(1 / 2, -MARCHING_CONSTRUCTION_ESTIMATES.flare);
  const tube = (
    id: string,
    radius: number,
    from: { x: number; z: number },
    to: { x: number; z: number },
    round?: boolean,
  ): IAutoMovieModelElement => ({
    id,
    shape: {
      type: "strut",
      radius,
      from: { part: null, offset: { y: rim, ...from } },
      to: { part: null, offset: { y: rim, ...to } },
      round,
    },
    color: BUGLE_MARCHING_BRASS,
  });
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "bugle",
    dimensions: dimensions.value,
    parts: [
      tube(
        "run-lower",
        radius,
        { x: back, z: opposite },
        { x: front, z: opposite },
      ),
      tube("run-upper", radius, { x: back, z: rim }, { x: front, z: rim }),
      // Round ends close each elbow over the ends of the runs.
      tube(
        "bend-back",
        radius,
        { x: back, z: opposite },
        { x: back, z: rim },
        true,
      ),
      tube(
        "bend-front",
        radius,
        { x: front, z: opposite },
        { x: front, z: rim },
        true,
      ),
      tube(
        "bell",
        rim,
        { x: front, z: opposite },
        { x: along(1 / 2), z: opposite },
      ),
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "run-upper",
          facing: { out: { x: 0, y: 1, z: 0 }, along: "y" },
          axes: "model",
        },
        grip: "power",
      },
      {
        id: "mouthpiece",
        kind: "socket",
        at: {
          part: "run-upper",
          align: { y: "min" },
          offset: { x: -radius },
          facing: {
            out: { x: -1, y: 0, z: 0 },
            along: { x: 0, y: 0, z: 1 },
          },
          axes: "model",
        },
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  });
}
