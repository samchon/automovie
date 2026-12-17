import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeTorch } from "../../props/equipment/AutoMovieArchetypeTorch";
import { TORCH_HEAD } from "./TORCH_HEAD";
import { TORCH_HEAD_DIAMETER } from "./TORCH_HEAD_DIAMETER";
import { TORCH_MODELS } from "./TORCH_MODELS";
import { TORCH_PRESS } from "./TORCH_PRESS";
import { TORCH_UNITS } from "./TORCH_UNITS";

/** A Maglite-style flashlight standing on its tail, its lens at the top. */
export function createTorchArchetype(
  params: AutoMovieArchetypeTorch.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeTorch.Affordance,
  AutoMovieArchetypeTorch.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeTorch.Dimension,
    { model: AutoMovieArchetypeTorch.Model }
  >({
    family: "torch",
    units: TORCH_UNITS,
    seed,
    fixed: params,
    choices: {
      model: {
        value: params.model,
        options: {
          twoCellD: { figures: TORCH_MODELS.twoCellD },
          threeCellD: { figures: TORCH_MODELS.threeCellD },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  const { length, diameter, mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeTorch.Dimension, number>
  >;
  const barrel: number = length - TORCH_HEAD;
  return AutoMovieArchetype.compile<
    AutoMovieArchetypeTorch.Affordance,
    AutoMovieArchetypeTorch.Dimension
  >({
    id: params.id,
    name: "torch",
    dimensions: dimensions.value,
    parts: [
      {
        id: "barrel",
        shape: {
          type: "strut",
          radius: diameter / 2,
          from: { part: null },
          to: { part: null, offset: { y: barrel } },
        },
        color: "#2c2f33",
      },
      {
        id: "head",
        shape: {
          type: "strut",
          radius: TORCH_HEAD_DIAMETER / 2,
          from: { part: null, offset: { y: barrel } },
          to: { part: null, offset: { y: length } },
        },
        color: "#3a3d42",
      },
    ],
    joints: [
      {
        id: "switch",
        kind: "button",
        at: {
          part: null,
          offset: { y: barrel - 0.02, z: diameter / 2 },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: TORCH_PRESS,
        carries: [],
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: null,
          offset: { y: barrel / 2 },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: diameter,
        length: barrel,
      },
      {
        id: "lens",
        kind: "surface",
        direction: "along",
        at: { part: null, offset: { y: length } },
      },
    ],
    physics: { mass, material: "aluminium" },
  });
}
