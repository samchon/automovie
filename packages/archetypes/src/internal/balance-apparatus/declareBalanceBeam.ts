import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeBalanceBeam } from "../../models/gym/AutoMovieArchetypeBalanceBeam";

/**
 * A beam along Z, widest at the middle of its depth, on two floor stands.
 *
 * The stands are simplified: each foot stays inside the norm's greatest base
 * width.
 */
export function declareBalanceBeam(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeBalanceBeam.Dimension>,
  params: Pick<AutoMovieArchetypeBalanceBeam.IParams, "location" | "id">,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBalanceBeam.Affordance,
  AutoMovieArchetypeBalanceBeam.Dimension
> {
  const length = { dimension: "length" } as const;
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const sectionDepth = { dimension: "sectionDepth" } as const;
  const sectionWidth = { dimension: "sectionWidth" } as const;
  const mass = { dimension: "mass" } as const;
  const base = 0.08;
  const tall = { operator: "-", left: { operator: "-", left: height, right: sectionDepth }, right: base } as const;
  const stands = [
    { name: "back", z: { operator: "*", left: -0.28, right: length } },
    { name: "front", z: { operator: "*", left: 0.28, right: length } },
  ] as const;
  return {
    type: "model", location: params.location, id: params.id ?? "balanceBeam",
    name: "balance beam",
    draw,
    parts: [
      {
        id: "beam",
        color: "#ccaa79",
        shape: {
          type: "extrusion",
          outer: [
            { x: { operator: "*", left: -0.5, right: width }, y: { operator: "*", left: 0.5, right: sectionDepth } },
            { x: { operator: "*", left: 0.5, right: width }, y: { operator: "*", left: 0.5, right: sectionDepth } },
            { x: { operator: "*", left: 0.5, right: sectionWidth }, y: 0 },
            { x: { operator: "*", left: 0.5, right: width }, y: { operator: "*", left: -0.5, right: sectionDepth } },
            { x: { operator: "*", left: -0.5, right: width }, y: { operator: "*", left: -0.5, right: sectionDepth } },
            { x: { operator: "*", left: -0.5, right: sectionWidth }, y: 0 },
          ],
          depth: length,
        },
      },
      ...stands.flatMap(({ name }): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeBalanceBeam.Dimension>[] => [
        {
          id: `foot-${name}`,
          color: "#484e5b",
          shape: { type: "box", width: 1.06, height: base, depth: 0.2 },
        },
        {
          id: `stand-${name}`,
          color: "#636d82",
          shape: {
            type: "box",
            width: 0.12,
            height: tall,
            depth: 0.14,
          },
        },
      ]),
    ],
    connections: [
      {
        parent: { part: null, offset: { y: height } },
        child: { part: "beam", align: { y: "max" } },
      },
      ...stands.flatMap(({ name, z }) => [
        {
          parent: {
            part: "beam",
            align: { y: "min" as const },
            offset: { z },
          },
          child: { part: `stand-${name}`, align: { y: "max" as const } },
        },
        {
          parent: { part: `stand-${name}`, align: { y: "min" as const } },
          child: { part: `foot-${name}`, align: { y: "max" as const } },
        },
      ]),
    ],
    sites: [
      {
        id: "surface",
        kind: "surface",
        at: { part: "beam", align: { y: "max" } },
        width,
        depth: length,
      },
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
