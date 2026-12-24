import {
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { motionFinding } from "../motion/motionFinding";
import type { IClimbClock } from "./IClimbClock";
import type { IClimbInput } from "./IClimbInput";

export function prepareClimbClock({
  part, entry, measure,
}: IClimbInput): IAutoMovieResult<IClimbClock, Registry.IRelative<string>, null> {
  const owner: string = "motion.stepClimb";
  const { count, steps, pattern, end, on, rail, lead = "right", direction = "up",
    riser = 0.17, tread = 0.28, start = 0.05 } = part.props;
  const errors: Registry.IRelative<string>[] = [];
  const paired: boolean = pattern === "stepByStep";
  const size: number = paired ? 2 * count : count + 1;
  if (!(Number.isInteger(count) && count > 0 && 2 * size < 0x1_0000_0000))
    errors.push(motionFinding(owner, "parameter", ["props", "count"], count,
      "a positive whole tread count with two events per step", "The flight cannot be enumerated.",
      "Specify a representable number of treads."));
  if (
    !end ||
    end === "start" ||
    end === "end" ||
    /^(toeOff|treadContact)[1-9]\d*$/.test(end)
  )
    errors.push(motionFinding(owner, "reference", ["props", "end"], end, "a distinct landing instant",
      "The landing must separate the climb from settling.", "Name the last landing."));
  if (entry.rotation.x !== 0 || entry.rotation.z !== 0)
    errors.push(motionFinding(owner, "base", [], null, "a level standing frame",
      "The flight requires a horizontal approach.", "Enter with yaw only."));
  if (on !== undefined || rail)
    errors.push(motionFinding(owner, "service", ["props", rail ? "rail" : "on"], rail?.point ?? on ?? null,
      "a fixed floor flight", "No prop-relative tread or sliding bar constraint is bound.",
      "Use a flight in the entered floor frame."));
  if (!steps)
    errors.push(motionFinding(owner, "service", ["props", "steps"], null,
      "the stair gait and sole margins", "The dimensions do not determine timing or clearance.",
      "Declare the stepping period, swing share, settle, clearance and setback."));
  function dimension(key: string, value: number, gait: boolean): void {
    const zero: boolean = key === "start" || key === "edge";
    if (
      !((zero ? value >= 0 : value > 0) &&
      value <= Number.MAX_VALUE &&
      (key !== "swing" ||
      value < 1))
    )
      errors.push(motionFinding(owner, "range", gait ? ["props", "steps", key] : ["props", key], value,
        key === "swing" ? "a fraction strictly between zero and one" : zero ? "a nonnegative distance" : "a positive value",
        "Invalid stair " + key + ".", "Correct the " + key + "."));
  }
  dimension("riser", riser, false);
  dimension("tread", tread, false);
  dimension("start", start, false);
  if (steps) for (
    const name of
    ["period", "swing", "settle", "clearance", "edge"] as const
  )
    dimension(name, steps[name], true);
  if (errors.length || !steps) return { success: false, value: null, errors };

  const heel: number | undefined = measure("heel");
  const length: number | undefined = measure("footLength");
  if (
    heel === undefined ||
    length === undefined ||
    !(0 < heel &&
    heel < length &&
    length <= Number.MAX_VALUE)
  )
    return motionFailure(owner, "reference", null, "a measured standing heel and foot length",
      "The first nosing cannot be placed relative to the toes.");
  const { period, swing, settle, clearance, edge } = steps;
  const arrival: number = size * period;
  const seconds: number = arrival + settle;
  if (!(seconds > arrival && seconds <= Number.MAX_VALUE))
    return motionFailure(owner, "timing", settle, "a distinct end after landing",
      "Settling is lost on the operation clock.", ["props", "steps", "settle"]);

  // IHMC 4d2cfccb1e23 EndToEndTestTools.java:1136-1192 and
  // HumanoidEndToEndStairsTest.java:86-130. Begin on the entered floor,
  // alternate sides and square up on every tread or just the landing.
  const first: number = length - heel + start;
  if (!(first <= Number.MAX_VALUE && (start === 0 || first > length - heel)))
    return motionFailure(owner, "range", start, "a representable nosing offset",
      "The approach is lost relative to the toes.", ["props", "start"]);
  const centre: number = (tread - length) / 2;
  const up: boolean = direction === "up";
  const anchors: Record<string, number> = { [end]: arrival };
  const events: Reader.IAnchor[] = [];
  const plan: IClimbClock["steps"][number][] = [];
  const world = Rigid.preparePoint(entry);
  let position: Vector = entry.position;
  let advance: number = 0;
  let side: AutoMovieHumanSide = lead;
  let previous: number = 0;
  for (let level = 1; level <= count; ++level) {
    const nosing: number = first + (level - 1) * tread;
    // Short treads permit overhang only on the downhill side. The last
    // nosing opens onto a landing, so both heels can pass it.
    const setback: number = centre >= edge
      ? centre
      : up && level < count
        ? tread - edge - length
        : edge;
    const station: number = nosing + setback + heel;
    const height: number = level * (up ? riser : -riser);
    const prior: IClimbClock["steps"][number] | undefined = plan.at(-1);
    const span: number = station - (prior?.station ?? 0);
    if (!(station <= Number.MAX_VALUE && Math.abs(height) <= Number.MAX_VALUE &&
        nosing > (prior?.nosing ??
          0) && span > 0 && height !== (prior?.height ??
          0) &&
        station > nosing && (level === count || station < nosing + tread)))
      return motionFailure(owner, "support", level, "a distinct tread under the ankle",
        "The flight or sole setback leaves no standing station.", ["props", "tread"]);
    const next: Vector = world({ x: 0, y: height, z: station });
    if (!(V.length(next) <= Number.MAX_VALUE && next.y !== position.y &&
        (next.x !== position.x || next.z !== position.z)))
      return motionFailure(owner, "range", level, "a distinct world tread",
        "The entered placement loses a step.", ["props", "count"]);
    position = next;
    advance = Math.max(advance, span);
    const landings: number = paired || level === count ? 2 : 1;
    for (let j = 0; j < landings; ++j) {
      const i: number = plan.length + 1;
      const leave: number = previous + (1 - swing) * period;
      const touch: number = i * period;
      if (!(previous < leave && leave < touch))
        return motionFailure(owner, "timing", i, "distinct support and swing windows",
          "The operation clock loses a support change.", ["props", "steps", "swing"]);
      anchors["toeOff" + i] = leave;
      anchors["treadContact" + i] = touch;
      events.push(
        { name: "toeOff" + i, filmSecond: leave },
        { name: "treadContact" + i, filmSecond: touch },
      );
      plan.push({ side, leave, touch, station, height, nosing, position });
      previous = touch;
      side = side === "left" ? "right" : "left";
    }
  }
  const exit: Frame = { rotation: entry.rotation, position };
  return {
    success: true,
    value: {
      entry,
      exit,
      arrival,
      end,
      seconds,
      anchors,
      events,
      advance,
      clearance,
      steps: plan,
    },
  };
}
