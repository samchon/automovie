import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeClimbingRope } from "../../models/gym/AutoMovieArchetypeClimbingRope";

/** A rope hung from an overhead anchor, its free end no lower than the floor. */
export function declareClimbingRope(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeClimbingRope.Dimension>,
  params: Pick<AutoMovieArchetypeClimbingRope.IParams, "location" | "id">,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeClimbingRope.Affordance,
  AutoMovieArchetypeClimbingRope.Dimension
> {
  const anchor = { dimension: "anchor" } as const;
  const length = { dimension: "length" } as const;
  const diameter = { dimension: "diameter" } as const;
  const mass = { dimension: "mass" } as const;
  const radius = { operator: "*", left: 0.5, right: diameter } as const;
  const top = { part: null, offset: { y: anchor } } as const;
  const end = { part: null, offset: { y: { operator: "-", left: anchor, right: length } } } as const;
  return {
    type: "model", location: params.location, id: params.id ?? "climbingRope",
    name: "climbing rope",
    draw,
    parts: [
      {
        id: "rope",
        color: "#c9a96e",
        shape: {
          type: "strut",
          radius,
          from: end,
          to: top,
        },
      },
    ],
    sites: [
      {
        id: "line",
        kind: "bar",
        symmetry: "round",
        at: {
          part: "rope",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        length,
        radius,
      },
    ],
    physics: { mass, material: "fabric" },
  };
}
