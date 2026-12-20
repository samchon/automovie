import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeHammerThrow } from "../../models/sport/equipment/AutoMovieArchetypeHammerThrow";

/**
 * A metal head on the floor with its wire upright and a two-hand handle across
 * the wire's end. The length runs from the handle's inside to the head's far
 * end.
 */
export function declareHammerThrow(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeHammerThrow.Dimension>,
  params: AutoMovieArchetypeHammerThrow.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHammerThrow.Affordance,
  AutoMovieArchetypeHammerThrow.Dimension
> {
  const length = { dimension: "length" } as const;
  const diameter = { dimension: "diameter" } as const;
  const mass = { dimension: "mass" } as const;
  const x: number = params.handleWidth / 2;
  // The handle lies across the wire's end, its inside on the end.
  const across = (side: number): IAutoMovieModelDeclaration.INode<IAutoMovieModelAnchor, AutoMovieArchetypeHammerThrow.Dimension> => ({
    part: "wire",
    align: { y: "max" },
    axes: "model",
    offset: { x: side * x, y: params.handleDiameter / 2 },
  });
  const radius = ({ operator: "*", left: diameter, right: 1 / 2 } as const);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "hammerThrow",
    name: `${(params.kind)}'s hammer`,
    draw,
    parts: [
      {
        id: "head",
        color: "#4a4d52",
        shape: { type: "sphere", radius },
      },
      {
        id: "wire",
        color: "#8a8d91",
        shape: {
          type: "strut",
          radius: params.wireDiameter / 2,
          from: { part: "head", align: { y: "max" } },
          to: { part: null, offset: { y: length } },
        },
      },
      {
        id: "handle",
        color: "#2c2f33",
        shape: {
          type: "strut",
          radius: params.handleDiameter / 2,
          from: across(-1),
          to: across(1),
        },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "head", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "handle",
        kind: "bar",
        symmetry: "round",
        at: {
          part: "handle",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "two-hand",
        aperture: params.handleDiameter,
        length: params.handleWidth,
      },
      {
        id: "head",
        kind: "surface",
        direction: "along",
        at: { part: "head", facing: { out: { x: 0, y: -1, z: 0 } } },
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
