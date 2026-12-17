import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeJumpRope } from "../../gym/AutoMovieArchetypeJumpRope";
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
  // Half the middle of the whole rope's provisional mass, for one of two handles.
  const { minimum, maximum } = JUMP_ROPE_BANDS.mass;
  const mass: number = (minimum + maximum) / 4;
  return {
    id,
    name: `skipping rope handle ${dimensions.choices.handle}`,
    dimensions,
    derived: { mass },
    parts: [
      {
        id: "barrel",
        color: "#2c2f33",
        shape: {
          type: "strut",
          radius: gripDiameter / 2,
          from: { part: null, offset: { z: -length / 2 } },
          to: { part: null, offset: { z: length / 2 } },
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
          offset: { z: length / 2 },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
