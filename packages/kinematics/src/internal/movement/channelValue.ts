import type { IEntityClock } from "./IEntityClock";
import { routeIndex } from "./routeIndex";
import { sampleMove } from "./sampleMove";

export function channelValue(row: IEntityClock.IChannel, time: number): number {
  const { moves } = row;
  if (!moves.length || time < moves[0]!.start) return row.initial;
  return sampleMove(
    moves[routeIndex(moves, time, (move) => move.start)]!,
    time,
  ).value;
}
