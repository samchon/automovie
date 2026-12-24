import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageWorm } from "../../models/props/equipment/AutoMovieArchetypeStageWorm";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import type { IStageImplementRod } from "./IStageImplementRod";
import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";
import { declareStageFieldImplement } from "./declareStageFieldImplement";
import { declareWormBranch } from "./declareWormBranch";

/**
 * An iron worm on an ash staff: two pointed branches wound round an open middle
 * below a conical socket. The iron carries its measured weight, shared by
 * volume, and the staff the rest of the total.
 */
export function declareStageWorm(
  params: AutoMovieArchetypeStageWorm.IParams,
  draw: IAutoMovieModelDraw<LongImplementDrawDimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageWorm.Affordance,
  LongImplementDrawDimension
> {
  const ironLength = quantity<LongImplementDrawDimension>("ironLength");
  const socketLength = quantity<LongImplementDrawDimension>("socketLength");
  const staff: IStageImplementRod = {
    id: "staff",
    color: "#c8a874",
    radius: scaled(0.5, quantity("shaftDiameter")),
    height: difference(quantity("length"), ironLength),
  };
  const branches = [
    declareWormBranch("branchLeft", 0),
    declareWormBranch("branchRight", 180),
  ];
  const iron = branches.flatMap(({ parts }) => parts);
  const implement = declareStageFieldImplement({
    id: params.id,
    location: params.location,
    name: "worm",
    draw,
    foot: difference(ironLength, socketLength),
    rods: [
      {
        id: "socket",
        color: "#4a4d52",
        radius: scaled(0.5, quantity("neckDiameter")),
        top: scaled(0.5, quantity("socketDiameter")),
        height: socketLength,
      },
      staff,
    ],
    held: staff,
    face: "along",
    mass: { dimension: "mass" },
    shares: [
      {
        parts: ["socket", ...iron.map(({ id }) => id)],
        mass: quantity("ironMass"),
      },
    ],
  });
  return {
    ...implement,
    parts: [...iron, ...implement.parts],
    connections: [
      ...branches.map(({ connection }) => connection),
      ...(implement.connections ?? []),
    ],
  };
}
