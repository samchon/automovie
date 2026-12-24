import { AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";
import type {
  IAutoMovieMotionCourseAscent as Ascent,
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieMotionTrajectory,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMoviePhysicsTrajectory as Trajectory } from "@automovie/physics";

import type { IOrbitAscentBurn } from "./IOrbitAscentBurn";
import type { IOrbitAscentFlight } from "./IOrbitAscentFlight";
import type { IOrbitAscentPhase } from "./IOrbitAscentPhase";
import type { IOrbitAscentPitch } from "./IOrbitAscentPitch";
import type { IOrbitAscentPlan } from "./IOrbitAscentPlan";
import { orbitAscentBurnMass } from "./orbitAscentBurnMass";
import { orbitAscentIntegratedMinimum } from "./orbitAscentIntegratedMinimum";
import { orbitAscentKnots } from "./orbitAscentKnots";
import { orbitAscentPitch } from "./orbitAscentPitch";
import { orbitAscentVerticalMinimum } from "./orbitAscentVerticalMinimum";
import { readOrbitAscentPhase } from "./readOrbitAscentPhase";

/** Prepare the staged clock, initial vertical burns, coasts and steered burns. */
export function prepareOrbitAscent(
  props: Ascent,
): IOrbitAscentPlan | null {
  const { start, payload, stages, pitch, pitchTime }: Ascent =
    props;
  const coast: number = props.coast ?? 0;
  if (
    stages.length === 0 ||
    ![start, payload, pitch, pitchTime, coast, props.heading].every(Number.isFinite)
  )
    return null;
  if (payload < 0) return null;
  if (coast < 0) return null;
  if (pitch <= 0 || pitch >= 90) return null;
  const pitchStart: number = start + pitchTime;
  const pitchEnd: number = pitchStart + pitch;
  if (pitchTime < 0) return null;
  if ((pitchTime > 0 && pitchStart <= start) || pitchEnd <= pitchStart)
    return null;

  const gravity: number = Gravity.STANDARD;
  const spent: number[] = [];
  let stack: number = payload;
  for (let index: number = stages.length - 1; index >= 0; --index) {
    const { dry, propellant, impulse, thrust }: Ascent.IStage = stages[index]!;
    if (
      dry <= 0 ||
      propellant <= 0 ||
      ![dry, propellant, impulse, thrust].every(Number.isFinite)
    ) {
      return null;
    }
    if (impulse <= 0) return null;
    spent[index] = stack + dry;
    stack = spent[index]! + propellant;
    const weight: number = stack * gravity;
    // The stack weight and the thrust per mass can overflow.
    if (weight === Infinity || thrust / spent[index]! === Infinity) return null;
    if (thrust < weight) return null;
  }

  const burns: IOrbitAscentBurn[] = [];
  const instants: IAutoMovieMotionTrajectory.IPlanInstant[] = [
    { label: "ignition", time: start },
    { label: "pitch", time: pitchStart },
  ];
  let next: number = start;
  for (let index: number = 0; index < stages.length; ++index) {
    const { impulse, propellant, thrust }: Ascent.IStage = stages[index]!;
    // RocketPy d7039051 (MIT), rocketpy/motors/motor.py: constant exhaust
    // speed makes propellant flow equal to thrust divided by exhaust speed.
    const exhaust: number = impulse * gravity;
    const end: number = next + propellant / (thrust / exhaust);
    const wait: number = index < stages.length - 1 ? coast : 0;
    const separation: number = end + wait;
    // The burnout and separation can overflow or round onto their start.
    if (
      end <= next ||
      separation === Infinity ||
      (wait > 0 &&
      separation <= end)
    )
      return null;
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
  if (pitchStart >= end) return null;
  instants.sort(
    (
      a: IAutoMovieMotionTrajectory.IPlanInstant,
      b: IAutoMovieMotionTrajectory.IPlanInstant,
    ): number =>
      a.time - b.time,
  );

  const program: IOrbitAscentPitch = { start: pitchStart, angle: pitch };
  const pad: IAutoMovieVector3 = { ...props.pad };
  function abovePad(sample: IOrbitAscentFlight, low: number): boolean {
    return low > 0 && sample.height > 0 && [sample.ahead, sample.up, low, pad.y + sample.height,
      Math.abs(pad.x) + sample.distance, Math.abs(pad.z) + sample.distance].every(Number.isFinite);
  }
  const step: number = Trajectory.STEP;
  // Keep the same maximum retained-step budget as the adaptive integrator.
  const limit: number = 100000;
  let steps: number = 0;
  let state: IOrbitAscentFlight = { distance: 0, height: 0, ahead: 0, up: 0 };
  const phases: IOrbitAscentPhase[] = [];
  for (const burn of burns) {
    const edges: number[] = [burn.start];
    if (burn.start < pitchStart && pitchStart < burn.end)
      edges.push(pitchStart);
    if (burn.start < pitchEnd && pitchEnd < burn.end) edges.push(pitchEnd);
    edges.push(burn.end);
    for (let index: number = 1; index < edges.length; ++index) {
      const from: number = edges[index - 1]!;
      const to: number = edges[index]!;
      const duration: number = to - from;
      const initial: IOrbitAscentFlight = state;
      if (
        from === pitchStart &&
        from > start &&
        initial.ahead === 0 &&
        initial.up <= 0
      )
        return null;
      let lowest: number;
      if (to <= pitchStart) {
        const phase: IOrbitAscentPhase = {
          type: "vertical",
          start: from,
          end: to,
          burn,
          initial,
        };
        const read: (t: number) => IOrbitAscentFlight = readOrbitAscentPhase(
          phase,
        );
        const terminal: IOrbitAscentFlight = read(duration);
        lowest =
          from === start
            ? terminal.height
            : orbitAscentVerticalMinimum(read, initial, terminal, duration);
        state = terminal;
        phases.push(phase);
      } else {
        steps += Math.ceil(duration / step);
        if (steps > limit) return null;
        const trajectory: IAutoMovieIntegrateMotionTrajectory.ITrajectory =
          Trajectory.integrate({
            start: 0,
            end: duration,
            h: step,
            x0: [initial.distance, initial.height, initial.ahead, initial.up],
            f: (
              t: number,
              values: readonly number[],
            ): IAutoMovieIntegrateMotionTrajectory.IRate => {
              const ahead: number = values[2]!;
              const up: number = values[3]!;
              const { angle } = orbitAscentPitch(program, from + t, ahead, up);
              const acceleration: number = burn.thrust / orbitAscentBurnMass(burn, from + t);
              return {
                dx: [
                  ahead,
                  up,
                  acceleration * Math.sin(angle),
                  acceleration * Math.cos(angle) - gravity,
                ],
              };
            },
          }).value;
        lowest = orbitAscentIntegratedMinimum(trajectory, from === start);
        const [distance, height, ahead, up] = trajectory.at(duration).x;
        state =
          { distance: distance!, height: height!, ahead: ahead!, up: up! };
        phases.push({
          type: "steered",
          start: from,
          end: to,
          burn,
          knots: orbitAscentKnots(trajectory),
        });
      }
      if (!abovePad(state, lowest)) return null;
    }
    if (burn.separation > burn.end) {
      const initial: IOrbitAscentFlight = state;
      const duration: number = burn.separation - burn.end;
      const phase: IOrbitAscentPhase = {
        type: "coast",
        start: burn.end,
        end: burn.separation,
        initial,
      };
      const read: (t: number) => IOrbitAscentFlight = readOrbitAscentPhase(
        phase,
      );
      if (
        burn.end <= pitchStart &&
        pitchStart < burn.separation &&
        read(pitchStart - burn.end).up <= 0
      )
        return null;
      state = read(duration);
      if (!abovePad(state, Math.min(initial.height, state.height))) return null;
      phases.push(phase);
    }
  }

  return {
    start,
    end,
    instants,
    pad,
    heading: props.heading % 360,
    pitch: program,
    phases,
    cutoff: state,
  };
}
