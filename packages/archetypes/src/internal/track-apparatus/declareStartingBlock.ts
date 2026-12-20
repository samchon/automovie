import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeStartingBlock } from "../../models/sport/field/AutoMovieArchetypeStartingBlock";

/**
 * A rail back from the origin and, one on each side of it, two plates that lean
 * back by the set angle with their faces forward and up.
 */
export function declareStartingBlock(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeStartingBlock.Dimension>,
  params: AutoMovieArchetypeStartingBlock.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStartingBlock.Affordance,
  AutoMovieArchetypeStartingBlock.Dimension
> {
  const rail = { dimension: "rail" } as const;
  const plateWidth = { dimension: "plateWidth" } as const;
  const plateHeight = { dimension: "plateHeight" } as const;
  const mass = { dimension: "mass" } as const;
  const top = ({ operator: "*", left: { dimension: "rail" }, right: 0.5 } as const);
  const thickness: number = params.plateThickness;
  // The rear plate lies the drawn spacing behind the front one.
  const behind = ({ operator: "+", left: { operator: "*", left: { dimension: "setback" }, right: -1 }, right: { operator: "*", left: { dimension: "spacing" }, right: -1 } } as const);
  const length = ({ operator: "+", left: { operator: "+", left: { dimension: "setback" }, right: { dimension: "spacing" } }, right: { dimension: "plateHeight" } } as const);
  const front = ({ operator: "*", left: { dimension: "setback" }, right: -1 } as const);
  // The plates lean back, against the sense of a turn about +X.
  const lean = ({ operator: "*", left: { dimension: "angle" }, right: -1 } as const);
  const plates = [
    { name: "front", side: "min", inner: "max", z: front },
    { name: "rear", side: "max", inner: "min", z: behind },
  ] as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "startingBlock",
    name: "starting block",
    draw,
    parts: [
      {
        id: "rail",
        color: "#8a8d91",
        shape: {
          type: "box",
          width: rail,
          height: top,
          depth: length,
        },
      },
      ...plates.map(
        ({ name }): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeStartingBlock.Dimension> => ({
          id: `${name}Plate`,
          color: "#2c2f33",
          shape: {
            type: "box",
            width: plateWidth,
            height: plateHeight,
            depth: thickness,
          },
        }),
      ),
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "rail", align: { y: "min", z: "max" } },
      },
      // The plate's back edge lies at the rail's top and its face's foot the
      // setting behind the rail's front end.
      ...plates.map(
        ({ name, side, inner, z }): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, AutoMovieArchetypeStartingBlock.Dimension> => ({
          // Each plate stands against the rail's side.
          parent: {
            part: null,
            cast: {
              from: {
                part: "rail",
                align: { x: side, y: "max", z: "max" },
                offset: { z },
                turn: { x: lean },
                reach: { z: -thickness },
              },
              toward: { x: 0, y: 1, z: 0 },
              stop: { plane: { part: null, offset: { y: top } } },
            },
            turn: { x: lean },
          },
          child: {
            part: `${name}Plate`,
            align: { x: inner, y: "min", z: "min" },
          },
        }),
      ),
    ],
    sites: plates.map(
      ({
        name,
      }): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeStartingBlock.Affordance>, AutoMovieArchetypeStartingBlock.Dimension> => ({
        id: name,
        kind: "surface",
        at: {
          part: `${name}Plate`,
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width: plateWidth,
        depth: plateHeight,
      }),
    ),
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
