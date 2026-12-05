import { AutoMovieEngineFilmTolerance, AutoMovieEngineMotionOscillator, AutoMovieEngineMath } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanFlight, IAutoMovieVector3, IAutoMovieMotionHumanPosture } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanFrame } from "../../../authoring/AutoMovieMotionHumanFrame";
import { prepareHumanBeneath } from "../../reference-frames/prepareHumanBeneath";

import { ZERO as PREPARE_HUMAN_FLIGHT_TETHER_ZERO } from "./ZERO";
import type { ITether as IPrepareHumanFlightTetherTether } from "./ITether";
import { G as PREPARE_HUMAN_FLIGHT_TETHER_G } from "./G";
import type { IState as IPrepareHumanFlightTetherState } from "./IState";
import type { IElastic as IPrepareHumanFlightTetherElastic } from "./IElastic";
import { prepareFree as prepareHumanFlightTetherPrepareFree } from "./prepareFree";

/** Combine a slack ballistic leg and the existing exact oscillator at tension switches. */
export function prepareTether(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.IMeasureTether,
  start: number,
  velocity: IAutoMovieVector3 = PREPARE_HUMAN_FLIGHT_TETHER_ZERO,
): IPrepareHumanFlightTetherTether {
  const { above, within } = AutoMovieMotionHumanRefusal.Bound;
  const { length, stiffness } = props;
  const damping: number = props.damping ?? 0.1;
  above("length", length, 0, "m");
  above("stiffness", stiffness, 0, "N/m");
  within("damping", damping, 0, 1, "");
  const entry: IAutoMovieMotionHumanPosture = prepareHumanBeneath(context)(
    start,
  );
  const anchor: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(
    context, { target: props.anchor },
  )(start).position;
  const level: number = anchor.y - length;
  const initial: number = level - entry.root.y;
  if (Math.hypot(anchor.x - entry.root.x, anchor.z - entry.root.z) > AutoMovieEngineFilmTolerance.REFINEMENT ||
      anchor.y < entry.root.y || initial > 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach", axis: "anchor", value: props.anchor,
      reason: "the root must start directly beneath the fixed anchor within the slack length",
      fix: "place the virtual anchor over the starting root and leave the cord slack",
    });
  if (velocity.x !== 0 || velocity.z !== 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter", axis: "velocity", value: velocity,
      reason: "the prepared cord accepts vertical motion only",
      fix: "use a vertical root velocity",
    });
  if (velocity.y > 0 && velocity.y ** 2 / (2 * PREPARE_HUMAN_FLIGHT_TETHER_G) > anchor.y - entry.root.y)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach", axis: "anchor", value: props.anchor,
      reason: "the rising virtual root crosses above the anchor",
      fix: "start lower or reduce the upward animation rate",
    });
  const omegaSquared: number = stiffness / context.body.massModel.mass;
  const omega: number = Math.sqrt(omegaSquared);
  const equilibrium: number = PREPARE_HUMAN_FLIGHT_TETHER_G / omegaSquared;
  const decay: number = damping * omega;
  const frequency: number = omega / (2 * Math.PI);
  const damped: number = omega * Math.sqrt((1 - damping) * (1 + damping));
  const drag: number = (2 * decay) / omegaSquared;
  const speed: number = -velocity.y;
  const entryState: IPrepareHumanFlightTetherState = { extension: initial, speed };
  const caught: IPrepareHumanFlightTetherState = {
    extension: 0,
    speed: Math.sqrt(speed ** 2 - 2 * PREPARE_HUMAN_FLIGHT_TETHER_G * initial),
  };
  const taut: number = speed < 0
    ? (caught.speed - speed) / PREPARE_HUMAN_FLIGHT_TETHER_G
    : initial === 0
      ? 0
      : (-2 * initial) / (caught.speed + speed);
  const first: IPrepareHumanFlightTetherElastic = elastic(caught);
  const lowest: number = taut + first.lowest;
  const deepest: number = first.lowest === Infinity
    ? equilibrium
    : first.read(first.lowest).extension;
  if (deepest > level)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach", axis: "anchor", value: level - deepest,
      reason: "the virtual root's lowest point passes the scene floor",
      fix: "raise the staged root and anchor or revise the virtual cord",
    });
  return {
    measure: { success: true, taut, lowest, drop: length + deepest },
    entry,
    level,
    free: prepareHumanFlightTetherPrepareFree(entryState),
    first,
    elastic,
    recapture,
    undamped: damping === 0,
  };

  function elastic(state: IPrepareHumanFlightTetherState): IPrepareHumanFlightTetherElastic {
    const advance: ReturnType<typeof AutoMovieEngineMotionOscillator.prepareAdvance> =
      AutoMovieEngineMotionOscillator.prepareAdvance({
        frequency,
        damping,
        state: {
          value: { ...PREPARE_HUMAN_FLIGHT_TETHER_ZERO, y: state.extension - equilibrium },
          rate: { ...PREPARE_HUMAN_FLIGHT_TETHER_ZERO, y: state.speed },
        },
      });
    const read = (t: number): IPrepareHumanFlightTetherState => {
      const { value, rate } = advance(t);
      return { extension: equilibrium + value.y, speed: rate.y };
    };
    const tension: number = state.extension + drag * state.speed;
    const acceleration: number = PREPARE_HUMAN_FLIGHT_TETHER_G - omegaSquared * tension;
    const lowest: number = crossing(state.speed, acceleration, -1);
    return { read, lowest, release };

    function release(): number {
      // The first minimum exhausts all possible slack switches of this leg,
      // since each later oscillation is closer to positive static tension.
      const rate: number = state.speed + drag * acceleration;
      const derivative: number = acceleration - drag * omegaSquared * rate;
      const minimum: number = crossing(rate, derivative, 1);
      if (minimum === Infinity || force(minimum) >= 0) return Infinity;
      const lower: number = tension > 0 ? 0 : crossing(rate, derivative, -1);
      return AutoMovieEngineMath.bracketedRoot(
        force,
        lower,
        minimum,
        16 * Number.EPSILON * Math.max(1, minimum),
      );
    }

    function force(t: number): number {
      const { extension, speed } = read(t);
      return extension + drag * speed;
    }
  }

  function recapture(leaving: IPrepareHumanFlightTetherState): number {
    // In free flight x + (c/k)v is a parabola starting at its zero.
    // The cord can pull again only on the extended side of its slack length.
    const next: number = (-2 * (leaving.speed + drag * PREPARE_HUMAN_FLIGHT_TETHER_G)) / PREPARE_HUMAN_FLIGHT_TETHER_G;
    if (leaving.extension + next * (leaving.speed + (PREPARE_HUMAN_FLIGHT_TETHER_G / 2) * next) >= 0) return next;
    return (Math.sqrt(Math.max(0, leaving.speed ** 2 - 2 * PREPARE_HUMAN_FLIGHT_TETHER_G * leaving.extension)) - leaving.speed) / PREPARE_HUMAN_FLIGHT_TETHER_G;
  }

  function crossing(value: number, rate: number, direction: -1 | 1): number {
    if (value === 0 && rate === 0) return Infinity;
    if (damped === 0) {
      const slope: number = rate + decay * value;
      const t: number = -value / slope;
      return t > 0 && direction * slope > 0 ? t : Infinity;
    }
    const phase: number = Math.atan2(rate + decay * value, damped * value);
    const angle: number = (phase - direction * (Math.PI / 2) + 2 * Math.PI) % (2 * Math.PI);
    return (angle === 0 ? 2 * Math.PI : angle) / damped;
  }
}
