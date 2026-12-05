import type {
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionTrajectoryInterval,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineFilmTolerance } from "../../constants/AutoMovieEngineFilmTolerance";
import { AutoMovieEngineKeyframeSearch } from "../../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineGravity } from "../../physics/AutoMovieEngineGravity";
import type { AutoMovieEngineMotionOrbit } from "../../motion/AutoMovieEngineMotionOrbit";
import { AutoMovieEngineMotionTrajectory } from "../../motion/AutoMovieEngineMotionTrajectory";
import type { IAutoMovieEngineRefusal } from "../../motion/IAutoMovieEngineRefusal";
import { refuseKernel } from "../motion-validation/refuseKernel";

/** Prepare the staged clock, initial vertical burns, coasts and steered burns. */
export function prepareOrbitAscent(
  props: AutoMovieEngineMotionOrbit.IAscent,
): IAscentResult {
  const { start, payload, stages, pitch, pitchTime }: AutoMovieEngineMotionOrbit.IAscent =
    props;
  const coast: number = props.coast ?? 0;
  if (stages.length === 0)
    return refuseKernel("time", "stages", 0, "give one or more powered stages", {
      minimum: 1,
      unit: "stages",
    });
  if (payload < 0)
    return refuseKernel("mass", "payload", payload, "give a nonnegative payload", {
      minimum: 0,
      unit: "kg",
    });
  if (coast < 0)
    return refuseKernel("time", "coast", coast, "give a nonnegative coast", {
      minimum: 0,
      unit: "s",
    });
  if (pitch <= 0 || pitch >= 90)
    return refuseKernel("tilt", "pitch", pitch, "give a pitch strictly between 0 and 90 degrees", {
      minimum: 0,
      maximum: 90,
      unit: "°",
    });
  const pitchStart: number = start + pitchTime;
  const pitchEnd: number = pitchStart + pitch;
  if (pitchTime < 0)
    return refuseKernel("time", "pitchTime", pitchTime, "pitch at or after ignition", {
      minimum: 0,
      unit: "s",
    });
  if ((pitchTime > 0 && pitchStart <= start) || !(pitchEnd > pitchStart))
    return precision("pitchTime", pitchTime);

  const gravity: number = AutoMovieEngineGravity.STANDARD;
  const spent: number[] = [];
  let stack: number = payload;
  for (let index: number = stages.length - 1; index >= 0; --index) {
    const { dry, propellant, impulse, thrust }: AutoMovieEngineMotionOrbit.IStage = stages[index]!;
    if (dry <= 0 || propellant <= 0) {
      const field: "dry" | "propellant" = dry <= 0 ? "dry" : "propellant";
      return refuseKernel(
        "mass",
        `stages[${index}].${field}`,
        stages[index]![field],
        "give a strictly positive stage mass",
        { minimum: 0, unit: "kg" },
      );
    }
    if (impulse <= 0)
      return refuseKernel("thrust", `stages[${index}].impulse`, impulse,
        "give a strictly positive specific impulse", { minimum: 0, unit: "s" });
    spent[index] = stack + dry;
    stack = spent[index]! + propellant;
    const weight: number = stack * gravity;
    // The stack weight and the thrust per mass can overflow.
    if (weight === Infinity || thrust / spent[index]! === Infinity)
      return precision(`stages[${index}].thrust`, thrust);
    if (thrust < weight)
      return refuseKernel("thrust", `stages[${index}].thrust`, thrust,
        "supply at least the weight of the attached stack", {
          minimum: weight,
          unit: "N",
        });
  }
  const wetMass: number = stack;
  const burns: IBurn[] = [];
  const instants: IAutoMovieMotionTrajectory.IPlanInstant[] = [
    { label: "ignition", time: start },
    { label: "pitch", time: pitchStart },
  ];
  let next: number = start;
  for (let index: number = 0; index < stages.length; ++index) {
    const { impulse, propellant, thrust }: AutoMovieEngineMotionOrbit.IStage = stages[index]!;
    // RocketPy d7039051 (MIT), rocketpy/motors/motor.py: constant exhaust
    // speed makes propellant flow equal to thrust divided by exhaust speed.
    const exhaust: number = impulse * gravity;
    const end: number = next + propellant / (thrust / exhaust);
    const wait: number = index < stages.length - 1 ? coast : 0;
    const separation: number = end + wait;
    // The burnout and separation can overflow or round onto their start.
    if (end <= next || separation === Infinity || (wait > 0 && separation <= end))
      return precision(`stages[${index}].impulse`, impulse);
    burns.push({
      start: next,
      end,
      separation,
      propellant,
      spent: spent[index]!,
      exhaust,
      thrust,
    });
    instants.push(
      { label: `burnout${index + 1}`, time: end },
      { label: `separation${index + 1}`, time: separation },
    );
    next = separation;
  }
  const end: number = next;
  if (pitchStart >= end)
    return refuseKernel("time", "pitchTime", pitchTime, "pitch before the final cutoff", {
      maximum: end - start,
      unit: "s",
    });
  instants.sort(
    (a: IAutoMovieMotionTrajectory.IPlanInstant, b: IAutoMovieMotionTrajectory.IPlanInstant): number =>
      a.time - b.time,
  );

  const heading: number = (props.heading % 360) * DEGREE;
  const x: number = Math.sin(heading);
  const z: number = Math.cos(heading);
  const axis: IAutoMovieVector3 = { x: z, y: 0, z: -x };
  const pad: IAutoMovieVector3 = { ...props.pad };
  const turn: (deg: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(axis);
  const yaw: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle({
    x: 0, y: 1, z: 0,
  })(props.heading % 360);

  // PEGAS-MATLAB 26dba6a1 (MIT), MATLAB/flightSim3D.m, natural gravity turn:
  // command a one-degree-per-second pitch ramp and hold until prograde.
  function guide(t: number, ahead: number, up: number): number {
    if (t < pitchStart) return 0;
    const command: number = Math.min(pitch, t - pitchStart) * DEGREE;
    return ahead > 0 ? Math.max(command, Math.atan2(ahead, up)) : command;
  }

  const step: number = AutoMovieEngineMotionTrajectory.integrateMotionTrajectoryStep();
  // Keep the same maximum retained-step budget as the adaptive integrator.
  const limit: number = 100000;
  let steps: number = 0;
  let state: IFlight = { distance: 0, height: 0, ahead: 0, up: 0 };
  const phases: IPhase[] = [];
  for (const burn of burns) {
    const edges: number[] = [burn.start];
    if (burn.start < pitchStart && pitchStart < burn.end) edges.push(pitchStart);
    if (burn.start < pitchEnd && pitchEnd < burn.end) edges.push(pitchEnd);
    edges.push(burn.end);
    for (let index: number = 1; index < edges.length; ++index) {
      const from: number = edges[index - 1]!;
      const to: number = edges[index]!;
      const duration: number = to - from;
      const initial: IFlight = state;
      if (from === pitchStart && from > start && initial.ahead === 0 && initial.up <= 0)
        return refuseKernel("tilt", "pitchTime", pitchTime, "begin the turn while the craft is climbing");
      let read: (t: number) => IFlight;
      let lowest: number;
      if (to <= pitchStart) {
        read = prepareVerticalBurn(burn, initial);
        const terminal: IFlight = read(duration);
        lowest =
          from === start
            ? terminal.height
            : verticalMinimum(read, initial, terminal, duration);
      } else {
        steps += Math.ceil(duration / step);
        if (steps > limit)
          return refuseKernel("precision", "pitchTime", pitchTime,
            "shorten the steered burn or pitch later");
        const trajectory: IAutoMovieIntegrateMotionTrajectory.ITrajectory =
          AutoMovieEngineMotionTrajectory.integrateMotionTrajectory({
            start: 0,
            end: duration,
            h: step,
            x0: [initial.distance, initial.height, initial.ahead, initial.up],
            f: (t: number, values: readonly number[]): IAutoMovieIntegrateMotionTrajectory.IRate => {
              const ahead: number = values[2]!;
              const up: number = values[3]!;
              const angle: number = guide(from + t, ahead, up);
              const acceleration: number = burn.thrust / burnMass(burn, from + t);
              return {
                dx: [
                  ahead,
                  up,
                  acceleration * Math.sin(angle),
                  acceleration * Math.cos(angle) - gravity,
                ],
              };
            },
          });
        lowest = integratedMinimum(trajectory, from === start);
        read = (t: number): IFlight => {
          const values: readonly number[] = trajectory.at(t).x;
          return { distance: values[0]!, height: values[1]!, ahead: values[2]!, up: values[3]! };
        };
      }
      state = read(duration);
      const failure: IAscentRefusal | null =
        admitHeight(state, lowest, to, pitch, pad);
      if (failure !== null) return failure;
      phases.push({ start: from, end: to, burn, read });
    }
    if (burn.separation > burn.end) {
      const initial: IFlight = state;
      const duration: number = burn.separation - burn.end;
      const read: (t: number) => IFlight = (t: number): IFlight => ({
        distance: initial.distance + initial.ahead * t,
        height: initial.height + (initial.up - (gravity * t) / 2) * t,
        ahead: initial.ahead,
        up: initial.up - gravity * t,
      });
      if (burn.end <= pitchStart && pitchStart < burn.separation && read(pitchStart - burn.end).up <= 0)
        return refuseKernel("tilt", "pitchTime", pitchTime, "begin the turn while the craft is climbing");
      state = read(duration);
      const failure: IAscentRefusal | null =
        admitHeight(
          state,
          Math.min(initial.height, state.height),
          burn.separation,
          pitch,
          pad,
        );
      if (failure !== null) return failure;
      phases.push({
        start: burn.end,
        end: burn.separation,
        burn: null,
        mass: burn.spent,
        read,
      });
    }
  }

  const find: (t: number) => number = AutoMovieEngineKeyframeSearch.prepareFirstAfter(
    phases.length,
    (index: number): number => phases[index]!.end,
  );
  const entry: IAutoMovieMotionFrameSample["transform"] = {
    position: pad,
    rotation: yaw,
  };
  const cutoff: IAutoMovieMotionFrameSample = frame(end, state, 0);
  function frame(
    t: number,
    sample: IFlight,
    thrust: number,
  ): IAutoMovieMotionFrameSample {
    const angle: number = guide(t, sample.ahead, sample.up);
    const aligned: boolean = sample.ahead > 0 && angle > Math.min(pitch, t - pitchStart) * DEGREE;
    const rate: number = t < pitchStart
      ? 0
      : aligned
        ? ((gravity / Math.hypot(sample.ahead, sample.up)) * Math.sin(angle))
        : t < pitchEnd
          ? DEGREE
          : 0;
    const horizontal: number = thrust * Math.sin(angle);
    return {
      transform: {
        position: {
          x: pad.x + x * sample.distance,
          y: pad.y + sample.height,
          z: pad.z + z * sample.distance,
        },
        rotation: AutoMovieEngineQuaternion.multiply(turn(angle / DEGREE), yaw),
      },
      velocity: { x: x * sample.ahead, y: sample.up, z: z * sample.ahead },
      angularVelocity: { x: axis.x * rate, y: 0, z: axis.z * rate },
      acceleration: {
        x: x * horizontal,
        y: thrust * Math.cos(angle) - gravity,
        z: z * horizontal,
      },
    };
  }
  return {
    success: true,
    value: {
      start,
      end,
      instants,
      burnouts: burns.map((burn: IBurn): number => burn.end),
      separations: burns.map((burn: IBurn): number => burn.separation),
      at: (t: number): IAutoMovieMotionFrameSample => {
        if (t < start) return hold(entry);
        if (t > end) return hold(cutoff.transform);
        if (t === end)
          return {
            transform: copyTransform(cutoff.transform),
            velocity: { ...cutoff.velocity },
            acceleration: { ...cutoff.acceleration },
            angularVelocity: { ...cutoff.angularVelocity },
          };
        const phase: IPhase = phases[find(t)]!;
        const drive: number =
          phase.burn === null ? 0 : phase.burn.thrust / burnMass(phase.burn, t);
        return frame(t, phase.read(t - phase.start), drive);
      },
      mass: (t: number): number => {
        if (t < start) return wetMass;
        if (t >= end) return payload;
        const phase: IPhase = phases[find(t)]!;
        return phase.burn === null ? phase.mass : burnMass(phase.burn, t);
      },
      thrust: (t: number): number =>
        t < start || t >= end ? 0 : (phases[find(t)]!.burn?.thrust ?? 0),
    },
  };
}

/** A fixed-thrust burn and its remaining mass before separation. */
interface IBurn {
  start: number;
  end: number;
  separation: number;
  propellant: number;
  spent: number;
  exhaust: number;
  thrust: number;
}

/** Position and velocity in the vertical plane through the pad and heading. */
interface IFlight {
  distance: number;
  height: number;
  ahead: number;
  up: number;
}

/** An admitted interval with a pure state reader in seconds since its start. */
interface IPhaseClock {
  start: number;
  end: number;
  read: (t: number) => IFlight;
}

/** A segment within one burn. */
interface IPoweredPhase extends IPhaseClock {
  burn: IBurn;
}

/** A coast with the previous stage still attached. */
interface ICoastPhase extends IPhaseClock {
  burn: null;
  mass: number;
}

type IPhase = IPoweredPhase | ICoastPhase;

type IAscentRefusal =
  IAutoMovieEngineRefusal<AutoMovieEngineMotionOrbit.RefusalKind>;

type IAscentResult =
  | IAutoMovieMotionPreparationSuccess<AutoMovieEngineMotionOrbit.IAscentPlan>
  | IAscentRefusal;

/** Read attached mass without subtracting a nearly exhausted wet stack. */
function burnMass(burn: IBurn, time: number): number {
  return burn.spent + burn.propellant * ((burn.end - time) / (burn.end - burn.start));
}

/** Integrate Tsiolkovsky's constant-flow law along world +Y. */
function prepareVerticalBurn(burn: IBurn, initial: IFlight): (t: number) => IFlight {
  const wet: number = burn.spent + burn.propellant;
  const fractionRate: number = (burn.propellant / wet) / (burn.end - burn.start);
  const net: number = burn.thrust / wet - AutoMovieEngineGravity.STANDARD;
  return (t: number): IFlight => {
    const fraction: number = fractionRate * t;
    let speed: number;
    let travel: number;
    if (fraction <= 1 / 32) {
      // Integrate the log series. Separate its leading term from gravity so
      // near-weight thrust retains the first resolvable positive climb.
      const square: number = fraction * fraction;
      speed = net * t + burn.exhaust * square *
        (1 / 2 + fraction * (1 / 3 + fraction * (1 / 4 + fraction *
        (1 / 5 + fraction * (1 / 6 + fraction * (1 / 7 + fraction / 8))))));
      travel = t * ((net * t) / 2 + burn.exhaust * square *
        (1 / 6 + fraction * (1 / 12 + fraction * (1 / 20 + fraction *
        (1 / 30 + fraction * (1 / 42 + fraction * (1 / 56 + fraction / 72)))))));
    } else {
      const mass: number = burnMass(burn, burn.start + t);
      const removed: number = burn.propellant * (t / (burn.end - burn.start));
      const log: number = Math.log1p(removed / mass);
      speed = burn.exhaust * log - AutoMovieEngineGravity.STANDARD * t;
      travel = (burn.exhaust * (1 - (mass / removed) * log) -
        (AutoMovieEngineGravity.STANDARD * t) / 2) * t;
    }
    return {
      distance: initial.distance,
      height: initial.height + initial.up * t + travel,
      ahead: initial.ahead,
      up: initial.up + speed,
    };
  };
}

/** Bound the convex vertical burn at its lowest endpoint or zero velocity. */
function verticalMinimum(
  read: (t: number) => IFlight,
  initial: IFlight,
  terminal: IFlight,
  duration: number,
): number {
  // An overflowed vertical speed has no bound; admission reads it as overflow.
  if (Math.abs(terminal.up) === Infinity) return Infinity;
  if (initial.up >= 0 || terminal.up <= 0)
    return Math.min(initial.height, terminal.height);
  const scale: number = Math.max(-initial.up, terminal.up);
  const root: ReturnType<typeof AutoMovieEngineMath.bracketedRootSearch> =
    AutoMovieEngineMath.bracketedRootSearch(
      (t: number): number => read(t).up,
      0,
      duration,
      AutoMovieEngineFilmTolerance.REFINEMENT / scale,
    );
  // An unresolved turning point has no bound; admission reads it as overflow.
  return root.success ? read(root.value).height : Infinity;
}

/** Check each displayed Hermite height at its endpoints and stationary points. */
function integratedMinimum(
  trajectory: IAutoMovieIntegrateMotionTrajectory.ITrajectory,
  leavesPad: boolean,
): number {
  let minimum: number = Infinity;
  for (let index: number = 0; index + 1 < trajectory.times.length; ++index) {
    const { start, end, startState, endState, first, last }: IAutoMovieMotionTrajectoryInterval =
      trajectory.interval!(trajectory.times[index]!);
    const initial: number = startState[1]!;
    const terminal: number = endState[1]!;
    const outgoing: number = (end - start) * first[1]!;
    const incoming: number = (end - start) * last[1]!;
    const a: number = 2 * (initial - terminal) + outgoing + incoming;
    const b: number = 3 * (terminal - initial) - 2 * outgoing - incoming;
    // Overflowed cubic coefficients have no bound; admission reads it as overflow.
    if ([initial, terminal, outgoing, incoming, a, b].some((value: number): boolean => Math.abs(value) === Infinity)) return Infinity;
    const departing: boolean = leavesPad && index === 0;
    if (!departing) minimum = Math.min(minimum, initial);
    minimum = Math.min(minimum, terminal);
    if ((departing || initial > 0) && terminal > 0 &&
      initial + outgoing / 3 >= 0 && terminal - incoming / 3 >= 0)
      continue;
    for (const u of AutoMovieEngineMath.polynomialUnitRoots([outgoing, 2 * b, 3 * a]))
      if (u > 0 && u < 1)
        minimum = Math.min(minimum, ((a * u + b) * u + outgoing) * u + initial);
  }
  return minimum;
}

/** Refuse an arithmetic overflow or another contact with the pad plane. */
function admitHeight(
  sample: IFlight,
  lowest: number,
  time: number,
  pitch: number,
  pad: IAutoMovieVector3,
): IAscentRefusal | null {
  if ([sample.distance, sample.ahead, sample.up, lowest, pad.y + sample.height,
    Math.abs(pad.x) + sample.distance, Math.abs(pad.z) + sample.distance].some(
      (value: number): boolean => Math.abs(value) === Infinity,
    ))
    return precision("burnout", time);
  return lowest <= 0 || sample.height <= 0
    ? refuseKernel(
        "ground",
        "pitch",
        lowest,
        `keep the craft above the pad through ${time} s by pitching later or below ${pitch} degrees`,
        {
          minimum: 0,
          unit: "m",
        },
      )
    : null;
}

/** Report an event or state that cannot be represented on the ascent clock. */
function precision(axis: string, value: number): IAutoMovieEngineRefusal<"precision"> {
  return refuseKernel(
    "precision",
    axis,
    value,
    "choose a representable clock, mass or thrust scale",
  );
}

/** Return an independently owned zero rate. */
function zero(): IAutoMovieVector3 {
  return { x: 0, y: 0, z: 0 };
}

/** Hold the nearest endpoint pose at rest outside the course. */
function hold(
  transform: IAutoMovieMotionFrameSample["transform"],
): IAutoMovieMotionFrameSample {
  return {
    transform: copyTransform(transform),
    velocity: zero(),
    acceleration: zero(),
    angularVelocity: zero(),
  };
}

/** Give each sample its own transform objects. */
function copyTransform(
  transform: IAutoMovieMotionFrameSample["transform"],
): IAutoMovieMotionFrameSample["transform"] {
  return {
    position: { ...transform.position },
    rotation: { ...transform.rotation },
  };
}

const DEGREE: number = Math.PI / 180;
