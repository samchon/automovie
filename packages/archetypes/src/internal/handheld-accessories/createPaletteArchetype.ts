import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelOption } from "@automovie/interface";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypePalette } from "../../models/props/equipment/AutoMovieArchetypePalette";
import { combine } from "../model-laws/combine";
import { PALETTE_SIZES } from "./PALETTE_SIZES";

/** The breadth beside the held edge the working face leaves to the hand. */
const HELD: number = 0.1;

/**
 * A flat board centred on the origin and held by one edge: a painter's palette
 * on the thumb, a piece of cloth pinched at its edge while it is sewn, or a
 * ribbon's length stretched for a ceremonial cut.
 */
export function createPaletteArchetype(
  params: AutoMovieArchetypePalette.IParams,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypePalette.Affordance,
  AutoMovieArchetypePalette.Dimension
> {
  const option = (
    kind: AutoMovieArchetypePalette.Kind,
  ): IAutoMovieModelOption<AutoMovieArchetypePalette.Dimension> => {
    const { width, depth, mass } = PALETTE_SIZES[kind];
    return { figures: { width, depth, mass } };
  };
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypePalette.Dimension,
    { kind: AutoMovieArchetypePalette.Kind }
  >({
    family: "palette",
    units: { width: "m", depth: "m", mass: "kg" },
    choices: {
      kind: {
        value: params.kind,
        options: {
          palette: option("palette"),
          cloth: option("cloth"),
          ribbon: option("ribbon"),
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  const { kind } = dimensions.value.choices;
  const { width, depth, thickness, mass } = PALETTE_SIZES[kind];
  // The working face spans what the hand's breadth leaves of the board.
  const face: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1, powers: { width: 1 } }, { factor: -HELD }] },
    { width },
  );
  return AutoMovieArchetype.compile({
    id: params.id ?? kind,
    name: kind,
    dimensions: dimensions.value,
    parts: [
      {
        id: "board",
        shape: { type: "box", width, height: thickness, depth },
        color: kind === "palette" ? "#b8925a" : "#d9d2c3",
      },
    ],
    sites: [
      {
        id: "hold",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "board",
          align: { x: "min", y: "min" },
          offset: { x: 0.04 },
          facing: { out: { x: 0, y: -1, z: 0 }, along: "z" },
        },
        grip: "precision",
        aperture: thickness,
        length: 0.05,
      },
      {
        id: "face",
        kind: "surface",
        at: {
          part: "board",
          align: { y: "max" },
          offset: { x: combine([0.5, HELD]) },
        },
        width: face,
        depth,
      },
    ],
    physics: { mass, material: kind === "palette" ? "wood" : "felt" },
  });
}
