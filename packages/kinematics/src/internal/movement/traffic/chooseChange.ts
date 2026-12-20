import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";

import type { ICar } from "./ICar";
import type { IChoice } from "./IChoice";
import type { ILaneSample } from "./ILaneSample";
import type { INeighbors } from "./INeighbors";
import type { IPosition } from "./IPosition";
import type { ITrafficLane } from "./ITrafficLane";
import { acceleration } from "./acceleration";
import { blocked } from "./blocked";
import { neighbors } from "./neighbors";
import { row } from "./row";

/** MOBIL's symmetric gain and target-follower safety, Kesting et al., Eqs. 2-3. */
export function chooseChange(
  car: ICar,
  time: number,
  end: number,
  lanes: readonly ITrafficLane[],
  cars: readonly ICar[],
  placed: readonly IPosition[][],
): IChoice | undefined {
  const lane: ITrafficLane = lanes[car.lane]!;
  const { driver, source, haste } = car.data;
  const finish: number = time + driver.change;
  if (
    finish <= time ||
    finish > end ||
    (lane.left === undefined &&
    lane.right === undefined)
  )
    return undefined;
  const original: ILaneSample = lane.source.path.at(car.distance);
  const current: INeighbors = neighbors(
    placed[car.lane]!,
    car.id,
    car.distance,
  );
  const old: number = acceleration(
    car,
    lane.source,
    car.distance,
    current.leader,
  );
  const self: IPosition = row(car, car.distance);
  let best: IChoice | undefined;
  for (const side of ["left", "right"] as const) {
    const slot: number | undefined = lane[side];
    if (slot === undefined) continue;
    const other: ITrafficLane = lanes[slot]!;
    if (source.width > other.source.width) continue;
    const nearest: ILaneSample = other.source.path.nearest(original.point);
    const travel: number = Math.max(car.speed, lane.source.limit * haste, other.source.limit * haste) *
      driver.change;
    if (nearest.distance < 0 || nearest.distance + travel >= other.source.path.length ||
        car.distance + travel >= lane.source.path.length || V.dot(original.tangent, nearest.tangent) <= 0) continue;
    if (lane.controls.some((line: number): boolean => line >= self.rear && line <= self.front + travel) ||
        other.controls.some((line: number): boolean => line >= nearest.distance - source.length && line <= nearest.distance + travel) ||
        blocked(placed[slot]!, car, nearest.distance)) continue;
    const prospective: INeighbors = neighbors(
      placed[slot]!,
      car.id,
      nearest.distance,
    );
    const next: number = acceleration(
      car,
      other.source,
      nearest.distance,
      prospective.leader,
    );
    if (next < -driver.safe) continue;
    let effect: number = 0;
    if (prospective.follower !== undefined) {
      const follower: IPosition = prospective.follower;
      const following: ICar = cars[follower.id]!;
      const after: number = acceleration(
        following,
        other.source,
        follower.front,
        row(car, nearest.distance),
      );
      if (after < -driver.safe) continue;
      effect +=
        after - acceleration(following, other.source, follower.front, prospective.leader);
    }
    if (current.follower !== undefined) {
      const follower: IPosition = current.follower;
      const following: ICar = cars[follower.id]!;
      effect += acceleration(following, lane.source, follower.front, current.leader) -
        acceleration(following, lane.source, follower.front, self);
    }
    const gain: number = next - old + driver.politeness * effect;
    if (gain > (best?.gain ?? driver.threshold))
      best = { gain, event: side === "left" ? "changeLeft" : "changeRight",
        change: { lane: slot, shift: nearest.distance - car.distance, start: time, end: finish, duration: driver.change } };
  }
  return best;
}
