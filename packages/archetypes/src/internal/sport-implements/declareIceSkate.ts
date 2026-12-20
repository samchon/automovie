import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeIceSkate } from "../../models/sport/equipment/AutoMovieArchetypeIceSkate";
import { ICE_SKATE_FIT } from "./ICE_SKATE_FIT";

/**
 * A boot on two holders over one steel runner, the toe toward +Z, with the ankle
 * shell over the heel half.
 */
export function declareIceSkate(
  draw: IAutoMovieModelDraw<"mass">,
  params: AutoMovieArchetypeIceSkate.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypeIceSkate.Affordance, "mass"> {
  const mass = { dimension: "mass" } as const;
  const { width, sole, collar, holder, steel, thickness } = params;
  const { foot, blade } = ICE_SKATE_FIT;
  const holders = [
    { name: "holder-front", share: 2 / 3 },
    { name: "holder-rear", share: 1 / 3 },
  ] as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "iceSkate",
    name: "hockey skate",
    draw,
    parts: [
      {
        id: "boot",
        color: "#182432",
        shape: { type: "box", width, height: sole, depth: foot },
      },
      {
        id: "ankle-shell",
        color: "#273645",
        shape: { type: "box", width, height: collar, depth: foot / 2 },
      },
      {
        id: "runner",
        color: "#adb8c0",
        shape: { type: "box", width: thickness, height: steel, depth: blade },
      },
      ...holders.map(
        ({ name }): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, "mass"> => ({
          id: name,
          color: "#ecf0ee",
          shape: {
            type: "box",
            width: width / 3,
            height: holder,
            depth: blade / 5,
          },
        }),
      ),
    ],
    connections: [
      { parent: { part: null }, child: { part: "runner", align: { y: "min" } } },
      ...holders.map(
        ({ name, share }): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, "mass"> => ({
          parent: { part: "runner", align: { y: "max", z: { share } } },
          child: { part: name, align: { y: "min" } },
        }),
      ),
      {
        // On the holders' tops, midway between them.
        parent: {
          part: "holder-front",
          align: { y: "max" },
          spread: {
            index: 0,
            count: 1,
            to: { part: "holder-rear", align: { y: "max" } },
            space: "around",
          },
        },
        child: { part: "boot", align: { y: "min" } },
      },
      {
        parent: { part: "boot", align: { y: "max", z: "min" } },
        child: { part: "ankle-shell", align: { y: "min", z: "min" } },
      },
    ],
    sites: [
      {
        id: "boot",
        kind: "socket",
        at: { part: "boot", align: { y: "max", z: { share: 1 / 4 } } },
      },
      {
        id: "blade",
        kind: "socket",
        at: { part: "runner", align: { y: "min" } },
      },
      {
        id: "leftEdge",
        kind: "socket",
        at: { part: "runner", align: { x: "max", y: "min" } },
      },
      {
        id: "rightEdge",
        kind: "socket",
        at: { part: "runner", align: { x: "min", y: "min" } },
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
