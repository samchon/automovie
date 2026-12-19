import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeJumpRope } from "../../models/gym/AutoMovieArchetypeJumpRope";
import { JUMP_ROPE_BANDS } from "./JUMP_ROPE_BANDS";
import type { JumpRopeHandleDimension } from "./JumpRopeHandleDimension";

/** A round barrel along Z that takes the cord at its `+Z` tip. */
export function declareJumpRopeHandle(
  dimensions: IAutoMovieModelDimensions<
    JumpRopeHandleDimension,
    { handle: AutoMovieArchetypeJumpRope.Handle }
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<"grip" | "cordSocket", JumpRopeHandleDimension> {
  const { handleLength: length, gripDiameter } = dimensions.values as Readonly<
    Record<Exclude<JumpRopeHandleDimension, "mass">, number>
  >;
  // The middle of the whole rope's provisional mass, shared by its two handles.
  const { minimum, maximum } = JUMP_ROPE_BANDS.mass;
  const mass: number = (minimum + maximum) / 2;
  // The barrel's two ends, half its length to either side of the origin.
  const end = (factor: number): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor, powers: { handleLength: 1 } }] },
      { handleLength: length },
    );
  const radius: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1 / 2, powers: { gripDiameter: 1 } }] },
    { gripDiameter },
  );
  return {
    id,
    name: `skipping rope handle ${dimensions.choices.handle}`,
    dimensions,
    parts: [
      {
        id: "barrel",
        color: "#2c2f33",
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: { z: end(-1 / 2) } },
          to: { part: null, offset: { z: end(1 / 2) } },
        },
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "barrel",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: gripDiameter,
        length,
      },
      {
        id: "cordSocket",
        kind: "socket",
        at: {
          part: "barrel",
          axes: "model",
          align: { y: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
    ],
    physics: { mass, pieces: 2, material: "composite", acoustic: "plastic" },
  };
}
