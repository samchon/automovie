import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeWall } from "../../models/architecture/building/AutoMovieArchetypeWall";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { refuseArchetypeOperation } from "../seeded-parameters/refuseArchetypeOperation";
import { WALL_BANDS } from "./WALL_BANDS";
import { WALL_UNITS } from "./WALL_UNITS";
import { declareWall } from "./declareWall";

/** Draw and compile a full-height wall or a low one. */
export function createWallArchetype(
  params: AutoMovieArchetypeWall.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeWall.Affordance,
  AutoMovieArchetypeWall.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeWall.Dimension,
    { kind: AutoMovieArchetypeWall.Kind }
  >({
    family: "wall",
    units: WALL_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          full: { bands: WALL_BANDS.full },
          low: { bands: WALL_BANDS.low },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  if (params.breach !== undefined && params.fractureEnergy === undefined)
    return refuseArchetypeOperation({
      kind: "parameter",
      archetype: "wall",
      axis: "fractureEnergy",
      value: null,
      reason:
        "a breach breaks only at a calibrated energy, and no source fixes one for a wall",
      fix: "author the scene's fracture calibration as fractureEnergy, or leave the breach out",
    });
  const built = AutoMovieArchetype.compile(
    declareWall(dimensions.value, params),
  );
  if (built.success) return built;
  // The compiler names what it refuses by the declaration's fields; an author
  // fixes it at the wall's own parameters.
  const names: Readonly<Record<string, string>> =
    params.breach === undefined
      ? { "outcome.fracture": "breach" }
      : { "outcome.fracture": "fractureEnergy", wall: "breach" };
  return {
    ...built,
    errors: built.errors.map((error) =>
      "axis" in error && Object.hasOwn(names, error.axis)
        ? { ...error, axis: names[error.axis]! }
        : error,
    ),
  };
}
