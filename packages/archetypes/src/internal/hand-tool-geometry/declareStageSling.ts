import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageSling } from "../../models/props/equipment/AutoMovieArchetypeStageSling";
import { touching } from "../contact-surfaces/touching";
import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";

/**
 * A sling hung folded from the hand. Two taut cords of equal length run from the
 * ends of the pouch up to the hand, where the finger loop and the release knot
 * sit side by side.
 *
 * @todo Waits for the engine to bend a slender part between two others. Then the
 *   cords are lines of their own length, which unfold as the sling whirls.
 */
export function declareStageSling(
  params: AutoMovieArchetypeStageSling.IParams,
  draw: IAutoMovieModelDraw<LongImplementDrawDimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageSling.Affordance,
  LongImplementDrawDimension
> {
  const mass = { dimension: "mass" } as const;
  const length = { dimension: "length" } as const;
  const shaftDiameter = { dimension: "shaftDiameter" } as const;
  const pouchLength = { dimension: "pouchLength" } as const;
  const pouchWidth = { dimension: "pouchWidth" } as const;
  const loop = { dimension: "loop" } as const;
  const knot = { dimension: "knot" } as const;
  const wool = "#a08a6a";
  const cordRadius = {
    operator: "*",
    left: 0.5,
    right: shaftDiameter,
  } as const;
  const cords = [
    { id: "cord-loop", from: { part: "pouch", align: { z: "max" } } },
    { id: "cord-release", from: { part: "pouch", align: { z: "min" } } },
  ] as const;
  const hand: IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, LongImplementDrawDimension> = {
    part: "pouch",
    // Both cords end the same distance from their pouch ends, so the hand is
    // where a line lowered over the pouch's middle first comes that near.
    cast: {
      from: { part: "pouch", offset: { y: length } },
      toward: { x: 0, y: -1, z: 0 },
      stop: {
        // Half of the cord the pouch does not take, for each side.
        distance: { operator: "*", left: 0.5, right: { operator: "-", left: length, right: pouchLength } },
        from: cords[0].from,
      },
    },
  };
  return {
    type: "model",
    id: params.id ?? "longTool",
    location: params.location,
    name: "sling",
    draw,
    parts: [
      {
        id: "pouch",
        color: wool,
        shape: {
          type: "box",
          width: pouchWidth,
          height: shaftDiameter,
          depth: pouchLength,
        },
      },
      ...cords.map(
        ({ id: cord, from }) =>
          ({
            id: cord,
            color: wool,
            shape: { type: "strut", radius: cordRadius, from, to: hand },
          }) as const,
      ),
      {
        id: "loop",
        color: wool,
        shape: { type: "torus", radius: { operator: "*", left: 0.5, right: { operator: "+", left: loop, right: shaftDiameter } }, tube: cordRadius, sides: 12, segments: 32 },
      },
      {
        id: "knot",
        color: wool,
        shape: { type: "sphere", radius: { operator: "*", left: 0.5, right: knot } },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "pouch" } },
      { parent: { ...hand, turn: { x: 90 } }, child: { part: "loop", align: { x: "min" } } },
      { parent: hand, child: { part: "knot", align: { x: "max" } } },
    ],
    sites: touching([
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: { part: "loop", facing: { out: { x: 0, y: 0, z: -1 } } },
        grip: "hook",
        aperture: loop,
        length: loop,
      },
      {
        id: "release",
        kind: "handle",
        symmetry: "round",
        at: { part: "knot", facing: { out: { x: 0, y: 0, z: 1 } } },
        grip: "lateral",
        aperture: knot,
        length: knot,
      },
      {
        id: "pouch",
        kind: "socket",
        at: { part: "pouch", align: { y: "max" } },
      },
    ]),
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
