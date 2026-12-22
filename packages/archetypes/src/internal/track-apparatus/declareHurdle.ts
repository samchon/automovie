import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetypeHurdle } from "../../models/sport/field/AutoMovieArchetypeHurdle";

/**
 * Two feet that reach toward the runner from the uprights on them, and the light
 * top bar across the uprights.
 *
 * @reference World Athletics Competition and Technical Rules, 2020 edition,
 * https://athletics.lv/file/download/61151, Technical Rule 22.1: the feet stand
 * on the side of the athlete's approach.
 */
export function declareHurdle(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeHurdle.Dimension>,
  params: AutoMovieArchetypeHurdle.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHurdle.Affordance,
  AutoMovieArchetypeHurdle.Dimension
> {
  const height = { dimension: "height" } as const;
  const width = { dimension: "width" } as const;
  const mass = { dimension: "mass" } as const;
  const post: number = params.postThickness;
  // Each upright's middle stands half its thickness inside the bar's end.
  const inset = (side: number) => ({ operator: "+", left: { operator: "*", left: { dimension: "width" }, right: side * 0.5 }, right: side * (-post / 2) } as const);
  const sides = [
    { name: "left", x: inset(-1) },
    { name: "right", x: inset(1) },
  ] as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "hurdle",
    name: "hurdle",
    draw,
    parts: [
      ...sides.flatMap(({ name, x }): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeHurdle.Dimension>[] => [
        {
          id: `${name}Foot`,
          color: "#2c2f33",
          shape: {
            type: "box",
            width: post,
            height: post,
            depth: params.footLength,
          },
        },
        {
          id: `${name}Upright`,
          color: "#8a8d91",
          shape: {
            type: "strut",
            radius: post / 2,
            from: { part: `${name}Foot`, align: { y: "max", z: "max" } },
            to: { part: "bar", align: { y: "min" }, offset: { x } },
          },
        },
      ]),
      {
        id: "bar",
        color: "#f2f2f2",
        density: params.barDensity,
        shape: {
          type: "box",
          width,
          height: AutoMovieArchetypeHurdle.BAR,
          depth: params.barDepth,
        },
      },
    ],
    connections: [
      ...sides.map(
        ({ name, x }): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, AutoMovieArchetypeHurdle.Dimension> => ({
          parent: { part: null, offset: { x } },
          child: { part: `${name}Foot`, align: { y: "min", z: "max" } },
        }),
      ),
      {
        parent: { part: null, offset: { y: height } },
        child: { part: "bar", align: { y: "max" } },
      },
    ],
    sites: [
      {
        id: "top",
        kind: "ledge",
        at: {
          part: "bar",
          align: { y: "max", z: "min" },
          facing: {
            out: { x: 0, y: 1, z: 0 },
            along: { x: -1, y: 0, z: 0 },
          },
        },
        length: width,
      },
      {
        id: "bar",
        kind: "bar",
        symmetry: "half",
        at: { part: "bar", facing: { out: { x: 0, y: 0, z: -1 } } },
        grip: "power",
        aperture: params.barDepth,
        length: width,
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
