import type { IAutoMovieRandom } from "@automovie/interface";

import { AutoMovieEngineFilmTolerance } from "../../constants/AutoMovieEngineFilmTolerance";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineRandom } from "../../random/AutoMovieEngineRandom";
import type { AutoMovieEngineMotionTraffic as Traffic } from "../AutoMovieEngineMotionTraffic";
import type { IAutoMovieEngineRefusal } from "../IAutoMovieEngineRefusal";
import { refuseKernel } from "./refuseKernel";

/** Admit the network geometry and bind each name to a preparation slot. */
export function prepareMotionTrafficInputs(
  props: Traffic.IProps,
  defaults: Traffic.IDriver,
): prepareMotionTrafficInputs.ITrafficInputs | prepareMotionTrafficInputs.TrafficRefusal {
  const { start, end } = props;
  const step: number = props.step ?? 0.1;
  const count: number = Math.ceil((end - start) / step);
  if (!(start < end))
    return refuseKernel("seconds", "end", end, "End after the start.");
  if (!(step > 0 && count >= 1 && count < 2 ** 32 - 1 && start + step > start))
    return refuseKernel("seconds", "step", step, "Choose a resolvable step and shorter window.");
  const spread: number = props.spread ?? 0.1;
  if (!(spread >= 0 && spread < 1))
    return refuseKernel("vehicles", "spread", spread, "Choose a spread from 0 up to 1.");
  if (props.lanes.length === 0)
    return refuseKernel("lanes", "lanes", 0, "Give at least one lane.");

  const slots: Map<string, number> = new Map();
  for (const [index, lane] of props.lanes.entries()) {
    if (slots.has(lane.id))
      return refuseKernel("lanes", `lanes[${index}].id`, index, "Give each lane a unique id.");
    slots.set(lane.id, index);
    if (!(lane.width > 0 && lane.limit > 0))
      return refuseKernel("lanes", `lanes[${index}]`, index, "Give a positive width and speed limit.");
  }
  const lanes: prepareMotionTrafficInputs.ITrafficLane[] = [];
  for (const [index, lane] of props.lanes.entries()) {
    const left: number | undefined = lane.left === undefined
      ? undefined
      : slots.get(lane.left);
    const right: number | undefined = lane.right === undefined
      ? undefined
      : slots.get(lane.right);
    if ((lane.left !== undefined && left === undefined) ||
        (lane.right !== undefined && right === undefined) || left === index || right === index)
      return refuseKernel("lanes", `lanes[${index}]`, index, "Name a different, known adjacent lane.");
    const next: number[] = [];
    for (const id of lane.next ?? []) {
      const slot: number | undefined = slots.get(id);
      if (slot === undefined)
        return refuseKernel("lanes", `lanes[${index}].next`, index, "Name an existing next lane.");
      const successor: Traffic.ILane = props.lanes[slot]!;
      const joinError: number = AutoMovieEngineVector3.distance(
        lane.path.at(lane.path.length).point,
        successor.path.at(0).point,
      );
      if (joinError > AutoMovieEngineFilmTolerance.REFINEMENT)
        return refuseKernel("lanes", `lanes[${index}].next`, joinError,
          "Meet the next lane at the current end.", { maximum: AutoMovieEngineFilmTolerance.REFINEMENT, unit: "m" });
      next.push(slot);
    }
    lanes.push({ source: { ...lane }, left, right, next, controls: [] });
  }

  const keys: number[] = [start, end];
  for (let i: number = 1; i < count; ++i) {
    const time: number = start + step * i;
    if (time < end) keys.push(time);
  }
  const ids: Set<string> = new Set();
  const vehicles: prepareMotionTrafficInputs.ITrafficVehicle[] = [];
  for (const [index, vehicle] of props.vehicles.entries()) {
    const axis: string = `vehicles[${index}]`;
    const lane: number | undefined = slots.get(vehicle.lane);
    if (lane === undefined)
      return refuseKernel("lanes", `${axis}.lane`, index, "Name an existing lane.");
    const source: Traffic.ILane = lanes[lane]!.source;
    if (ids.has(vehicle.id))
      return refuseKernel("vehicles", `${axis}.id`, index, "Give each vehicle a unique id.");
    ids.add(vehicle.id);
    if (!(vehicle.start >= start && vehicle.start <= end))
      return refuseKernel("seconds", `${axis}.start`, vehicle.start, "Enter inside the street window.",
        { minimum: start, maximum: end, unit: "s" });
    if (!(vehicle.distance >= 0 && vehicle.distance <= source.path.length))
      return refuseKernel("vehicles", `${axis}.distance`, vehicle.distance, "Move the front onto the lane.",
        { minimum: 0, maximum: source.path.length, unit: "m" });
    if (!(vehicle.length > 0 && vehicle.width > 0 && vehicle.width <= source.width))
      return refuseKernel("vehicles", axis, index, "Use positive dimensions and a lane wide enough for the vehicle.");
    const haste: number = vehicle.haste ?? 1;
    if (!(vehicle.speed >= 0 && haste > 0))
      return refuseKernel("vehicles", axis, index, "Give a nonnegative speed and positive haste.");
    const driver: Traffic.IDriver = vehicle.driver ?? defaults;
    if (!(driver.headway > 0 && driver.gap > 0 && driver.acceleration > 0 && driver.braking > 0 &&
          driver.politeness >= 0 && driver.politeness <= 1 && driver.threshold >= 0 && driver.safe > 0 && driver.change > 0))
      return refuseKernel("vehicles", `${axis}.driver`, index, "Give positive rates, a nonnegative threshold and politeness from 0 to 1.");
    const route: number[] = [];
    for (const id of vehicle.route ?? []) {
      const slot: number | undefined = slots.get(id);
      if (slot === undefined)
        return refuseKernel("lanes", `${axis}.route`, index, "Name an existing branch lane.");
      route.push(slot);
    }
    const varied: Traffic.IDriver = props.seed === undefined
      ? { ...driver }
      : varyDriver(
          driver,
          AutoMovieEngineRandom.createRandom(
            AutoMovieEngineRandom.deriveSeed(props.seed, "traffic", vehicle.id),
          ),
          spread,
        );
    vehicles.push({
      source: vehicle,
      lane,
      route,
      haste,
      driver: varied,
      closing: 2 * Math.sqrt(varied.acceleration) * Math.sqrt(varied.braking),
    });
    keys.push(vehicle.start);
  }

  const signals: prepareMotionTrafficInputs.ITrafficSignal[] = [];
  for (const [index, source] of (props.signals ?? []).entries()) {
    const lane: number | undefined = slots.get(source.lane);
    const record: prepareMotionTrafficInputs.ITrafficLane | undefined = lane === undefined
      ? undefined
      : lanes[lane];
    if (lane === undefined || record === undefined || !(source.distance >= 0 && source.distance <= record.source.path.length))
      return refuseKernel("lanes", `signals[${index}]`, source.distance, "Place the stop line on an existing lane.");
    record.controls.push(source.distance);
    signals.push({ lane, source });
  }

  const crossings: prepareMotionTrafficInputs.ITrafficCrossing[] = [];
  for (const [index, crossing] of (props.crossings ?? []).entries()) {
    const spans: prepareMotionTrafficInputs.ITrafficSpan[] = [];
    const seen: Set<number> = new Set();
    for (const span of crossing.spans) {
      const lane: number | undefined = slots.get(span.lane);
      const record: prepareMotionTrafficInputs.ITrafficLane | undefined = lane === undefined
        ? undefined
        : lanes[lane];
      if (lane === undefined || record === undefined || seen.has(lane) ||
          !(span.from >= 0 && span.from < span.to && span.to <= record.source.path.length))
        return refuseKernel("lanes", `crossings[${index}].spans`, span.from,
          "Give one positive span per crossing lane, within its length.");
      seen.add(lane);
      record.controls.push(span.from, span.to);
      spans.push({ lane, from: span.from, to: span.to });
    }
    if (spans.length < 2)
      return refuseKernel("lanes", `crossings[${index}].spans`, spans.length, "Give at least two crossing lanes.");
    crossings.push({ spans, priority: crossing.priority });
  }
  keys.sort((a: number, b: number): number => a - b);
  return {
    lanes,
    vehicles,
    signals,
    crossings,
    keys: keys.filter(
      (time: number, index: number): boolean => index === 0 || time > keys[index - 1]!,
    ),
  };
}

export namespace prepareMotionTrafficInputs {
  export type TrafficRefusal = IAutoMovieEngineRefusal<Traffic.RefusalKind>;

  export interface ITrafficLane {
    readonly source: Traffic.ILane;
    readonly left?: number;
    readonly right?: number;
    readonly next: readonly number[];
    readonly controls: number[];
  }

  export interface ITrafficVehicle {
    readonly source: Traffic.IVehicle;
    readonly lane: number;
    readonly route: readonly number[];
    readonly haste: number;
    readonly driver: Traffic.IDriver;
    readonly closing: number;
  }

  export interface ITrafficSignal {
    readonly lane: number;
    readonly source: Traffic.ISignal;
  }

  export interface ITrafficSpan {
    readonly lane: number;
    readonly from: number;
    readonly to: number;
  }

  export interface ITrafficCrossing {
    readonly spans: readonly prepareMotionTrafficInputs.ITrafficSpan[];
    readonly priority: boolean;
  }

  export interface ITrafficInputs {
    readonly lanes: readonly prepareMotionTrafficInputs.ITrafficLane[];
    readonly vehicles: readonly prepareMotionTrafficInputs.ITrafficVehicle[];
    readonly signals: readonly prepareMotionTrafficInputs.ITrafficSignal[];
    readonly crossings: readonly prepareMotionTrafficInputs.ITrafficCrossing[];
    readonly keys: readonly number[];
  }
}

/** Vary each authored driver figure independently in its own seeded stream. */
function varyDriver(driver: Traffic.IDriver, random: IAutoMovieRandom, spread: number): Traffic.IDriver {
  const factor = (i: number): number => 1 + spread * (2 * random.uint32(i) / 2 ** 32 - 1);
  return {
    headway: driver.headway * factor(0),
    gap: driver.gap * factor(1),
    acceleration: driver.acceleration * factor(2),
    braking: driver.braking * factor(3),
    politeness: Math.min(1, driver.politeness * factor(4)),
    threshold: driver.threshold * factor(5),
    safe: driver.safe * factor(6),
    change: driver.change * factor(7),
  };
}
