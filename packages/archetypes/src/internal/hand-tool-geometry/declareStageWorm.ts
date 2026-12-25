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
import { STAGE_WORM_BUILD } from "./STAGE_WORM_BUILD";
import { STAGE_WORM_COLORS } from "./STAGE_WORM_COLORS";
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
  const build = { ...STAGE_WORM_BUILD, ...params.build };
  const colors = { ...STAGE_WORM_COLORS, ...params.colors };
  const ironLength = quantity<LongImplementDrawDimension>("ironLength");
  const socketLength = quantity<LongImplementDrawDimension>("socketLength");
  const staff: IStageImplementRod = {
    id: "staff",
    color: colors.staff,
    radius: scaled(0.5, quantity("shaftDiameter")),
    height: difference(quantity("length"), ironLength),
  };
  const branches = [
    declareWormBranch("branchLeft", 0, build, colors.iron),
    declareWormBranch("branchRight", 180, build, colors.iron),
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
        color: colors.iron,
        radius: scaled(0.5, quantity("neckDiameter")),
        top: scaled(0.5, quantity("socketDiameter")),
        height: socketLength,
      },
      staff,
    ],
    held: staff,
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
    // The bends of each branch are welded, and both branches into the socket.
    fits: [
      {
        parts: ["socket", ...iron.map(({ id }) => id)],
        depth: scaled(0.5, quantity("branchDiameter")),
      },
    ],
    connections: [
      ...branches.map(({ connection }) => connection),
      ...(implement.connections ?? []),
    ],
  };
}
