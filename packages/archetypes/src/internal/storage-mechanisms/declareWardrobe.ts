import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeHingedCabinet } from "../../models/furniture/AutoMovieArchetypeHingedCabinet";
import type { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";
import { touching } from "../contact-surfaces/touching";
import { declareCabinetDoor } from "./declareCabinetDoor";
import { declareHollowCase } from "./declareHollowCase";
import { declareStorageFaces } from "./declareStorageFaces";

/** Each door and the side it hangs on. */
const DOORS = [
  {
    part: "door-left",
    hinge: "leftDoor",
    pull: "pull-left",
    grasp: "leftPull",
    side: "side-left",
    sign: 1,
  },
  {
    part: "door-right",
    hinge: "rightDoor",
    pull: "pull-right",
    grasp: "rightPull",
    side: "side-right",
    sign: -1,
  },
] as const;

/**
 * A hollow case closed by two doors, which meet at the middle, hinge on their
 * outer edges and carry a pull near the meeting edge.
 */
export function declareWardrobe(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeStorage.Dimension>,
  params: AutoMovieArchetypeHingedCabinet.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHingedCabinet.Affordance,
  AutoMovieArchetypeStorage.Dimension
> {
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const depth = { dimension: "depth" } as const;
  const shell = declareHollowCase<AutoMovieArchetypeStorage.Dimension>(
    {
      width,
      height,
      depth: { operator: "-", left: depth, right: { dimension: "leaf" } },
      panel: { dimension: "panel" },
    },
    { y: 0, z: { operator: "*", left: depth, right: -0.5 } },
    { color: "#9b7a55" },
  );
  const doors = DOORS.map((door) =>
    declareCabinetDoor(
      door,
      {
        width: { operator: "/", left: width, right: 2 },
        height,
        pullHeight: { dimension: "pullHeight" },
      },
      { color: "#b08a60" },
    ),
  );
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "storage",
    name: "wardrobe",
    draw,
    parts: [...shell.parts, ...doors.flatMap(({ parts }) => parts)],
    connections: [
      ...shell.connections,
      ...doors.map(({ connection }) => connection),
    ],
    joints: doors.map(({ joint }) => joint),
    sites: touching([
      ...declareStorageFaces(width, height, depth),
      ...doors.map(({ site }) => site),
    ]),
    relations: [
      ...doors.map(({ relation }) => relation),
      { type: "apart", things: ["pull-left"], from: ["pull-right"] },
    ],
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "wood",
    },
  };
}
