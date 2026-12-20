import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeArrow } from "../../models/archery/AutoMovieArchetypeArrow";

/** One wooden shaft upright on its nock, its point on top. */
export function declareArrow(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeArrow.Dimension>,
  params: AutoMovieArchetypeArrow.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeArrow.Affordance,
  AutoMovieArchetypeArrow.Dimension
> {
  const length = { dimension: "length" } as const;
  const diameter = { dimension: "diameter" } as const;
  const mass = { dimension: "mass" } as const;
  const pinch = { dimension: "pinch" } as const;
  const radius = { operator: "*", left: 0.5, right: diameter } as const;
  const pinched = {
    out: { x: 0, y: 0, z: -1 },
    along: { x: 0, y: 1, z: 0 },
  } as const;
  const head = { part: "shaft", align: { y: "max" } } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "arrow",
    name: "arrow",
    draw,
    parts: [
      {
        id: "shaft",
        color: "#b98d5b",
        surface: "wood",
        shape: { type: "cylinder", radius, height: length },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "shaft", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "nock",
        kind: "socket",
        at: {
          part: "shaft",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
      {
        id: "nockGrip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "shaft",
          align: { y: "min" },
          offset: { y: pinch },
          facing: pinched,
        },
        grip: "precision",
        aperture: diameter,
        length: pinch,
      },
      {
        id: "shaft",
        kind: "handle",
        symmetry: "round",
        at: { part: "shaft", facing: pinched },
        grip: "precision",
        aperture: diameter,
        length,
      },
      { id: "point", kind: "surface", direction: "along", at: head },
      { id: "tip", kind: "surface", direction: "along", at: head },
    ],
    physics: {
      mass,
      material: "wood",
      rests: "wood",
      ground: params.ground,
      ...(params.dragCoefficient === undefined
        ? {}
        : {
            drag: {
              coefficient: { dimension: "dragCoefficient" },
              area: { type: "circle", diameter },
            },
          }),
    },
  };
}
