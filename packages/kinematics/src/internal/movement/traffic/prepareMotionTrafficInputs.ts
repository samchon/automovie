import {
  AutoMovieGeometryRandom as Random,
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieMotionSpacingDriven as Traffic } from "@automovie/interface";

import type { ILaneCourse } from "./ILaneCourse";
import type { IStreet } from "./IStreet";
import type { ITrafficCrossing } from "./ITrafficCrossing";
import type { ITrafficInputs } from "./ITrafficInputs";
import type { ITrafficLane } from "./ITrafficLane";
import type { ITrafficRefusal } from "./ITrafficRefusal";
import type { ITrafficSignal } from "./ITrafficSignal";
import type { ITrafficSpan } from "./ITrafficSpan";
import type { ITrafficVehicle } from "./ITrafficVehicle";
import { refuseTraffic } from "./refuseTraffic";
import { varyDriver } from "./varyDriver";

/** Admit the network geometry and bind each name to a preparation slot. */
export function prepareMotionTrafficInputs(
  props: IStreet,
  defaults: Traffic.IDriver,
): ITrafficInputs | ITrafficRefusal {
  const { start, end } = props;
  const step: number = props.step ?? 0.1;
  const count: number = Math.ceil((end - start) / step);
  if (!(start < end && Number.isFinite(end - start)))
    return refuseTraffic("seconds", "end", end, "End after the start.");
  // A step that vanishes beside the start leaves no second sample.
  if (
    !(step > 0 && Number.isFinite(step)) ||
    count < 1 ||
    count >= 0xffffffff ||
    start + step <= start || end - step >= end
  )
    return refuseTraffic("seconds", "step", step, "Choose a resolvable step and shorter window.");
  const spread: number = props.spread ?? 0.1;
  if (!(spread >= 0 && spread < 1))
    return refuseTraffic("vehicles", "spread", spread, "Choose a spread from 0 up to 1.");
  if (props.lanes.length === 0)
    return refuseTraffic("lanes", "lanes", 0, "Give at least one lane.");

  const slots: Map<string, number> = new Map();
  for (const [index, lane] of props.lanes.entries()) {
    if (slots.has(lane.id))
      return refuseTraffic("lanes", `lanes[${index}].id`, index, "Give each lane a unique id.");
    slots.set(lane.id, index);
    if (
      !(lane.width > 0 &&
      lane.limit > 0 &&
      Number.isFinite(lane.width) &&
      Number.isFinite(lane.limit))
    )
      return refuseTraffic("lanes", `lanes[${index}]`, index, "Give a positive width and speed limit.");
  }
  const lanes: ITrafficLane[] = [];
  for (const [index, lane] of props.lanes.entries()) {
    const left: number | undefined = lane.left === undefined
      ? undefined
      : slots.get(lane.left);
    const right: number | undefined = lane.right === undefined
      ? undefined
      : slots.get(lane.right);
    if ((lane.left !== undefined && left === undefined) ||
        (lane.right !== undefined &&
          right === undefined) || left === index || right === index)
      return refuseTraffic("lanes", `lanes[${index}]`, index, "Name a different, known adjacent lane.");
    const next: number[] = [];
    for (const id of lane.next ?? []) {
      const slot: number | undefined = slots.get(id);
      if (slot === undefined)
        return refuseTraffic("lanes", `lanes[${index}].next`, index, "Name an existing next lane.");
      const successor: ILaneCourse = props.lanes[slot]!;
      const joinError: number = V.distance(
        lane.path.at(lane.path.length).point,
        successor.path.at(0).point,
      );
      if (!(joinError <= Tolerance.FILM_REFINEMENT))
        return refuseTraffic("lanes", `lanes[${index}].next`, joinError,
          "Meet the next lane at the current end.", { maximum: Tolerance.FILM_REFINEMENT, unit: "m" });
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
  const vehicles: ITrafficVehicle[] = [];
  for (const [index, vehicle] of props.vehicles.entries()) {
    const axis: string = `vehicles[${index}]`;
    const lane: number | undefined = slots.get(vehicle.lane);
    if (lane === undefined)
      return refuseTraffic("lanes", `${axis}.lane`, index, "Name an existing lane.");
    const source: ILaneCourse = lanes[lane]!.source;
    if (ids.has(vehicle.id))
      return refuseTraffic("vehicles", `${axis}.id`, index, "Give each vehicle a unique id.");
    ids.add(vehicle.id);
    if (!(vehicle.start >= start && vehicle.start <= end))
      return refuseTraffic("seconds", `${axis}.start`, vehicle.start, "Enter inside the street window.",
        { minimum: start, maximum: end, unit: "s" });
    if (!(vehicle.distance >= 0 && vehicle.distance <= source.path.length))
      return refuseTraffic("vehicles", `${axis}.distance`, vehicle.distance, "Move the front onto the lane.",
        { minimum: 0, maximum: source.path.length, unit: "m" });
    if (
      !(vehicle.length > 0 && Number.isFinite(vehicle.length)) ||
      !(vehicle.width > 0 && vehicle.width <= source.width)
    )
      return refuseTraffic("vehicles", axis, index, "Use positive dimensions and a lane wide enough for the vehicle.");
    const haste: number = vehicle.haste ?? 1;
    if (
      !(vehicle.speed >= 0 &&
      Number.isFinite(vehicle.speed) &&
      haste > 0 &&
      Number.isFinite(haste * source.limit))
    )
      return refuseTraffic("vehicles", axis, index, "Give a nonnegative speed and positive haste.");
    const driver: Traffic.IDriver = vehicle.driver ?? defaults;
    if (!Object.values(driver).every(Number.isFinite) || driver.headway <= 0 || driver.gap <= 0 || driver.acceleration <= 0 || driver.braking <= 0 ||
          driver.politeness < 0 || driver.politeness > 1 || driver.threshold < 0 || driver.safe <= 0 || driver.change <= 0)
      return refuseTraffic("vehicles", `${axis}.driver`, index, "Give positive rates, a nonnegative threshold and politeness from 0 to 1.");
    const route: number[] = [];
    for (const id of vehicle.route ?? []) {
      const slot: number | undefined = slots.get(id);
      if (slot === undefined)
        return refuseTraffic("lanes", `${axis}.route`, index, "Name an existing branch lane.");
      route.push(slot);
    }
    const varied: Traffic.IDriver = props.seed === undefined
      ? { ...driver }
      : varyDriver(
          driver,
          Random.createRandom(
            Random.deriveSeed(props.seed, "traffic", vehicle.id),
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

  const signals: ITrafficSignal[] = [];
  for (const [index, source] of (props.signals ?? []).entries()) {
    const lane: number | undefined = slots.get(source.lane);
    const record: ITrafficLane | undefined = lane === undefined
      ? undefined
      : lanes[lane];
    if (
      lane === undefined ||
      record === undefined ||
      !(source.distance >= 0 && source.distance <= record.source.path.length)
    )
      return refuseTraffic("lanes", `signals[${index}]`, source.distance, "Place the stop line on an existing lane.");
    record.controls.push(source.distance);
    signals.push({ lane, source });
    for (const { time } of source.lights)
      if (time > start && time < end) keys.push(time);
  }

  const crossings: ITrafficCrossing[] = [];
  for (const [index, crossing] of (props.crossings ?? []).entries()) {
    const spans: ITrafficSpan[] = [];
    const seen: Set<number> = new Set();
    for (const span of crossing.spans) {
      const lane: number | undefined = slots.get(span.lane);
      const record: ITrafficLane | undefined = lane === undefined
        ? undefined
        : lanes[lane];
      if (lane === undefined || record === undefined || seen.has(lane) ||
          !(span.from >= 0 &&
            span.from < span.to &&
            span.to <= record.source.path.length))
        return refuseTraffic("lanes", `crossings[${index}].spans`, span.from,
          "Give one positive span per crossing lane, within its length.");
      seen.add(lane);
      record.controls.push(span.from, span.to);
      spans.push({ lane, from: span.from, to: span.to });
    }
    if (spans.length < 2)
      return refuseTraffic("lanes", `crossings[${index}].spans`, spans.length, "Give at least two crossing lanes.");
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
