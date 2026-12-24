import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelEllipticArc,
} from "@automovie/interface";

import type { AutoMovieArchetypeSignPost } from "../../models/architecture/structure/AutoMovieArchetypeSignPost";
import type { AutoMovieArchetypeStreetFixture } from "../../models/architecture/structure/AutoMovieArchetypeStreetFixture";
import { touching } from "../contact-surfaces/touching";

/**
 * A square post up to the top of a STOP sign on its front. The R1-1 blank is a
 * regular octagon with flats at its top, bottom and sides, `head` across them.
 */
export function declareSignPost(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeStreetFixture.Dimension>,
  params: { location?: IAutoMovieCompilerLocation; id?: string },
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSignPost.Affordance,
  AutoMovieArchetypeStreetFixture.Dimension
> {
  const height = { dimension: "height" } as const;
  const diameter = { dimension: "diameter" } as const;
  const head = { dimension: "head" } as const;
  const mass = { dimension: "mass" } as const;
  const half = { operator: "*", left: 0.5, right: head } as const;
  const octagon: IAutoMovieModelDeclaration.IBind<IAutoMovieModelEllipticArc, AutoMovieArchetypeStreetFixture.Dimension> = {
    center: { x: 0, y: 0 },
    radii: { x: half, y: half },
    from: 22.5,
    to: 382.5,
    segments: 8,
    touch: "face",
  };
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "signPost",
    name: "sign post",
    draw,
    parts: [
      {
        id: "post",
        color: "#9aa1a8",
        shape: {
          type: "box",
          width: diameter,
          height: { operator: "+", left: height, right: head },
          depth: diameter,
        },
      },
      {
        id: "sign",
        color: "#c8102e",
        shape: {
          type: "extrusion",
          outer: [octagon],
          depth: { dimension: "blankThickness" },
        },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "post", align: { y: "min" } } },
      {
        parent: { part: "post", align: { y: "max", z: "max" } },
        child: { part: "sign", align: { y: "max", z: "min" } },
      },
    ],
    sites: touching([
      {
        id: "face",
        kind: "surface",
        at: {
          part: "sign",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        outline: "face",
      },
      {
        id: "post",
        kind: "bar",
        symmetry: "half",
        at: {
          part: "post",
          align: { y: "min" },
          offset: {
            y: { operator: "*", left: 0.5, right: height },
          },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: diameter,
        length: height,
      },
    ]),
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
