import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeRunnerSled } from "../../models/sport/equipment/AutoMovieArchetypeRunnerSled";

/**
 * Two steel runners that curl up at the front, three knees on each, the birch
 * deck on the knees and the steering bar across the curls.
 */
export function declareRunnerSled(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeRunnerSled.Dimension>,
  params: AutoMovieArchetypeRunnerSled.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRunnerSled.Affordance,
  AutoMovieArchetypeRunnerSled.Dimension
> {
  const length = { dimension: "length" } as const;
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const mass = { dimension: "mass" } as const;
  const red: string = "#b3261e";
  const birch: string = "#d8b98a";
  const run = ({ operator: "+", left: length, right: -params.nose } as const);
  const knee = ({ operator: "+", left: height, right: -(params.deckThickness + params.runnerHeight) } as const);
  const floor = ({ operator: "*", left: height, right: -1 } as const);
  const tail = ({ operator: "*", left: length, right: -0.5 } as const);
  const nose = ({ operator: "*", left: length, right: 0.5 } as const);
  // Each runner stands an inset in from an end of the deck's width.
  const sides = [
    { name: "left", end: "max", in: -1 },
    { name: "right", end: "min", in: 1 },
  ] as const;
  const knees = sides.flatMap((side) =>
    [15, 50, 85].map((percent) => ({
      name: `${side.name}Knee${percent}`,
      runner: `${side.name}Runner`,
      share: percent / 100,
    })),
  );
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "runnerSled",
    name: `runner sled ${params.model}`,
    draw,
    parts: [
      ...sides.flatMap(({ name, end, in: inset }): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeRunnerSled.Dimension>[] => [
        {
          id: `${name}Runner`,
          color: red,
          surface: "steel",
          shape: {
            type: "box",
            width: params.runnerWidth,
            height: params.runnerHeight,
            depth: run,
          },
        },
        {
          id: `${name}Curl`,
          color: red,
          shape: {
            type: "strut",
            radius: params.runnerWidth / 2,
            from: { part: `${name}Runner`, align: { z: "max" } },
            to: {
              part: "steeringBar",
              align: { x: end, y: "min", z: "max" },
              offset: { x: inset * params.inset },
            },
          },
        },
      ]),
      ...knees.map(
        ({ name }): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeRunnerSled.Dimension> => ({
          id: name,
          color: red,
          shape: {
            type: "box",
            width: params.runnerWidth,
            height: knee,
            depth: params.kneeLength,
          },
        }),
      ),
      {
        id: "deck",
        color: birch,
        surface: "wood",
        shape: { type: "box", width, height: params.deckThickness, depth: run },
      },
      {
        id: "steeringBar",
        color: birch,
        surface: "wood",
        shape: {
          type: "box",
          width,
          height: params.deckThickness,
          depth: params.barDepth,
        },
      },
    ],
    connections: [
      ...sides.map(
        ({ name, end, in: inset }): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, AutoMovieArchetypeRunnerSled.Dimension> => ({
          parent: {
            part: "deck",
            align: { x: end, y: "max", z: "min" },
            offset: { x: inset * params.inset, y: floor },
          },
          child: { part: `${name}Runner`, align: { y: "min", z: "min" } },
        }),
      ),
      ...knees.map(
        ({ name, runner, share }): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, AutoMovieArchetypeRunnerSled.Dimension> => ({
          parent: {
            part: runner,
            align: { y: "max", z: { share } },
          },
          child: { part: name, align: { y: "min" } },
        }),
      ),
      {
        parent: { part: null, offset: { y: height, z: tail } },
        child: { part: "deck", align: { y: "max", z: "min" } },
      },
      {
        parent: { part: null, offset: { y: height, z: nose } },
        child: { part: "steeringBar", align: { y: "max", z: "max" } },
      },
    ],
    sites: [
      {
        id: "deck",
        kind: "surface",
        at: { part: "deck", align: { y: "max" } },
        width,
        depth: run,
      },
      {
        id: "leftRail",
        kind: "socket",
        at: {
          part: "deck",
          align: { x: "max", y: "max", z: "min" },
          offset: { z: params.seat },
        },
      },
      {
        id: "rightRail",
        kind: "socket",
        at: {
          part: "deck",
          align: { x: "min", y: "max", z: "min" },
          offset: { z: params.seat },
        },
      },
    ],
    physics: { mass, material: "wood" },
  };
}
