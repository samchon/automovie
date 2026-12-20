import type { ICar } from "./ICar";
import type { INeighbors } from "./INeighbors";
import type { IPosition } from "./IPosition";
import type { ITrafficLane } from "./ITrafficLane";
import type { ITrafficRefusal } from "./ITrafficRefusal";
import { blocked } from "./blocked";
import { neighbors } from "./neighbors";
import { refuseTraffic } from "./refuseTraffic";

export function overlap(
  placed: readonly IPosition[][],
  cars: readonly ICar[],
  lanes: readonly ITrafficLane[],
): ITrafficRefusal | undefined {
  for (const [lane, positions] of placed.entries())
    for (const position of positions) {
      const car: ICar = cars[position.id]!;
      if (!blocked(positions, car, position.front)) continue;
      const next: INeighbors = neighbors(positions, car.id, position.front);
      const offset: number = position.front - car.distance;
      const minimum: number = Math.max(
        0,
        (next.follower?.front ?? -Infinity) + car.data.source.length - offset,
      );
      const maximum: number = Math.min(
        lanes[lane]!.source.path.length,
        (next.leader?.rear ?? Infinity) - offset,
      );
      return refuseTraffic(
        "overlap",
        `vehicles[${car.id}].distance`,
        car.distance,
        "Leave space between vehicle bodies at entry.",
        minimum <= maximum ? { minimum, maximum, unit: "m" } : null,
      );
    }
  return undefined;
}
