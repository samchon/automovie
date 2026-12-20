import type { IAutoMovieResult, IAutoMovieMotionSpacingDriven as Traffic, IAutoMovieMotionMoved as Moved } from "@automovie/interface";

import type { IBound } from "./IBound";
import type { ICar } from "./ICar";
import type { IChoice } from "./IChoice";
import type { ILaneCourse } from "./ILaneCourse";
import type { IPosition } from "./IPosition";
import type { IStreet } from "./IStreet";
import type { IStreetSignal } from "./IStreetSignal";
import type { ITail } from "./ITail";
import type { ITrafficChange } from "./ITrafficChange";
import type { ITrafficInputs } from "./ITrafficInputs";
import type { ITrafficLane } from "./ITrafficLane";
import type { ITrafficRefusal } from "./ITrafficRefusal";
import type { ITrafficVehicle } from "./ITrafficVehicle";
import { acceleration } from "./acceleration";
import { blocked } from "./blocked";
import { chooseChange } from "./chooseChange";
import { neighbors } from "./neighbors";
import { overlap } from "./overlap";
import { place } from "./place";
import { positions } from "./positions";
import { prepareMotionTrafficDrive } from "./prepareMotionTrafficDrive";
import { prepareMotionTrafficInputs } from "./prepareMotionTrafficInputs";
import { readKey } from "./readKey";
import { refuseTraffic } from "./refuseTraffic";
import { stoppingAdvance } from "./stoppingAdvance";

/** Port of automovie c86e551a, traffic-motion/prepareMotionTraffic (IDM and MOBIL). */
export function prepareMotionTraffic(
  props: IStreet,
  defaults: Traffic.IDriver,
): IAutoMovieResult.ISuccess<Moved.IBody[], never> | ITrafficRefusal {
  const inputs: ITrafficInputs | ITrafficRefusal = prepareMotionTrafficInputs(
    props,
    defaults,
  );
  if ("success" in inputs) return inputs;
  const { lanes, vehicles, signals, crossings, keys } = inputs;
  if (vehicles.length === 0) return { success: true, value: [] };
  const cars: ICar[] = vehicles.map(
    (data: ITrafficVehicle, id: number): ICar => ({
      id,
      data,
      lane: data.lane,
      distance: data.source.distance,
      speed: data.source.speed,
      keys: [],
      events: [],
      routeIndex: 0,
      tails: [],
      change: undefined,
      braking: false,
      left: false,
    }),
  );
  let fixed: number = 1;
  let time: number = keys[0]!;
  for (;;) {
    const active: ICar[] = cars.filter(
      (car: ICar): boolean => !car.left && car.data.source.start <= time,
    );
    for (const car of active) {
      const change: ITrafficChange | undefined = car.change;
      if (change !== undefined && change.end <= time) {
        car.lane = change.lane;
        car.distance += change.shift;
        car.change = undefined;
      }
      car.tails = car.tails.filter((tail: ITail): boolean =>
        car.distance + tail.shift - car.data.source.length < lanes[tail.lane]!.source.path.length,
      );
    }
    const lights: ReturnType<IStreetSignal["light"]>[] = signals.map(
      ({ source }): ReturnType<IStreetSignal["light"]> => source.light(time),
    );
    let placed: IPosition[][] = positions(lanes, active);
    const hit: ITrafficRefusal | undefined = overlap(
      placed,
      cars,
      lanes,
    );
    if (hit !== undefined) return hit;
    for (const car of active) {
      const lane: ITrafficLane = lanes[car.lane]!;
      if (
        car.change !== undefined ||
        car.distance < lane.source.path.length ||
        signals.some(
          (signal, index): boolean =>
            signal.lane === car.lane &&
            signal.source.distance === car.distance &&
            (lights[index] === "red" || (lights[index] === "yellow" && car.speed === 0)),
        )
      ) continue;
      if (lane.next.length === 0) {
        car.left = true;
        car.events.push({ type: "leave", time });
        placed = positions(lanes, active);
        continue;
      }
      const route: number | undefined = lane.next.length > 1
        ? car.data.route[car.routeIndex]
        : undefined;
      const next: number = (route ?? lane.next[0])!;
      if (
        !lane.next.includes(next) ||
        car.data.source.width > lanes[next]!.source.width
      )
        return refuseTraffic("vehicles", `vehicles[${car.id}].route`, car.routeIndex,
          "Choose a connected branch wide enough for the vehicle.");
      if (blocked(placed[next]!, car, 0)) continue;
      car.tails =
        car.tails.map((tail: ITail): ITail => ({ lane: tail.lane, shift: tail.shift + car.distance }));
      car.tails.push({ lane: car.lane, shift: car.distance });
      car.lane = next;
      car.distance = 0;
      if (route !== undefined) ++car.routeIndex;
      placed = positions(lanes, active);
    }

    if (time >= props.end) {
      for (const car of active)
        car.keys.push(readKey(car, time, 0));
      break;
    }
    while (keys[fixed]! <= time) ++fixed;
    let end: number = keys[fixed]!;
    const driving: ICar[] = [];
    for (const car of active) {
      if (car.left) {
        car.keys.push(readKey(car, time, 0));
        continue;
      }
      if (car.change === undefined && car.tails.length === 0 && car.speed > 0) {
        const target: IChoice | undefined = chooseChange(
          car,
          time,
          props.end,
          lanes,
          cars,
          placed,
        );
        if (target !== undefined) {
          car.change = target.change;
          car.events.push({ type: target.event, time });
          place(
            placed,
            target.change.lane,
            car,
            car.distance + target.change.shift,
          );
        }
      }
      if (car.change !== undefined) end = Math.min(end, car.change.end);
      driving.push(car);
    }

    const dt: number = end - time;
    if (!(dt > 0 && Number.isFinite(dt))) return refuseTraffic("seconds", "step", dt, "Resolve distinct key times.");
    const move: number[] = new Array<number>(cars.length).fill(0);
    for (const car of driving) {
      const primary: ILaneCourse = lanes[car.lane]!.source;
      const lead: IPosition | undefined = neighbors(
        placed[car.lane]!,
        car.id,
        car.distance,
      ).leader;
      let rate: number = acceleration(car, primary, car.distance, lead);
      let limit: number = primary.path.length - car.distance;
      if (car.change !== undefined) {
        const target: ILaneCourse = lanes[car.change.lane]!.source;
        const front: number = car.distance + car.change.shift;
        rate =
          Math.min(rate, acceleration(car, target, front, neighbors(placed[car.change.lane]!, car.id, front).leader));
        limit = Math.min(limit, target.path.length - front);
      }
      const desired: number = Math.max(
        car.speed,
        primary.limit * car.data.haste,
      );
      move[car.id] =
        Math.max(0, Math.min(desired * dt, (car.speed + rate * dt) * dt, limit));
    }

    for (const [index, signal] of signals.entries()) {
      const light: ReturnType<IStreetSignal["light"]> = lights[index]!;
      if (light === "green") continue;
      for (const front of placed[signal.lane]!) {
        const gap: number = signal.source.distance - front.front;
        const braking: number = cars[front.id]!.data.driver.braking;
        if (
          gap >= 0 &&
          (light === "red" ||
          front.speed ** 2 <= 2 * braking * gap)
        )
          move[front.id] =
            Math.min(move[front.id]!, stoppingAdvance(gap, dt, braking));
      }
    }
    for (const [index, crossing] of crossings.entries()) {
      let permit: number | undefined;
      for (const span of crossing.spans) {
        const inside: IPosition | undefined = placed[span.lane]!.find((
          row: IPosition,
        ): boolean =>
          row.front > span.from && row.rear < span.to,
        );
        if (inside === undefined) continue;
        if (permit !== undefined)
          return refuseTraffic("overlap", `vehicles[${inside.id}].distance`, cars[inside.id]!.distance,
            `Enter outside the occupied crossing ${index}.`);
        permit = span.lane;
      }
      if (permit === undefined) {
        let nearest: number = Infinity;
        for (const span of crossing.spans) {
          const gap: number = placed[span.lane]!.reduce(
            (least: number, row: IPosition): number => {
              const distance: number = span.from - row.front;
              return distance >= 0 && move[row.id]! > distance
                ? Math.min(least, distance)
                : least;
            },
            Infinity,
          );
          if (gap < nearest) {
            permit = span.lane;
            nearest = gap;
            if (crossing.priority) break;
          }
        }
      }
      if (permit !== undefined)
        for (const span of crossing.spans) {
          if (span.lane === permit) continue;
          for (const row of placed[span.lane]!) {
            const gap: number = span.from - row.front;
            if (gap >= 0)
              move[row.id] =
                Math.min(move[row.id]!, stoppingAdvance(gap, dt, cars[row.id]!.data.driver.braking));
          }
        }
    }

    // A shared lane preserves bumper order at both endpoints of a linear advance.
    // Tails and lane changes link such constraints across lanes at the same key.
    const bounds: IBound[] = [];
    for (const lane of placed)
      for (const row of lane) {
        const lead: IPosition | undefined = neighbors(
          lane,
          row.id,
          row.front,
        ).leader;
        if (lead !== undefined)
          bounds.push({ follower: row.id, leader: lead.id, gap: Math.max(0, lead.rear - row.front) });
      }
    for (let i: number = 0; i < driving.length; ++i) {
      let changed: boolean = false;
      for (const { follower, leader, gap } of bounds) {
        const safe: number = move[leader]! + gap;
        if (move[follower]! > safe) {
          move[follower] = safe;
          changed = true;
        }
      }
      if (!changed) break;
    }
    const speeds: number[] = move.map(
      (advance: number): number => advance / dt,
    );
    for (const car of driving) {
      const speed: number = speeds[car.id]!;
      if (!Number.isFinite(speed * speed)) return refuseTraffic("vehicles", "speed", speed, "Use a representable speed.");
      const brake: boolean = speed - car.speed < -car.data.driver.braking * dt;
      if (brake && !car.braking) car.events.push({ type: "brake", time });
      if (car.speed > 0 && speed === 0) car.events.push({ type: "stop", time });
      if (car.speed === 0 && speed > 0) car.events.push({ type: "go", time });
      car.keys.push(readKey(car, time, speed));
      car.braking = brake;
      car.speed = speed;
      car.distance =
        Math.min(lanes[car.lane]!.source.path.length, car.distance + move[car.id]!);
    }
    time = end;
  }
  const sources: ILaneCourse[] = lanes.map(
    ({ source }): ILaneCourse => source,
  );
  return {
    success: true,
    value: cars.map((car: ICar): Moved.IBody =>
      prepareMotionTrafficDrive(
        sources,
        car.keys,
        car.events,
      ),
    ),
  };
}
