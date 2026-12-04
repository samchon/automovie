import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineGravity,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMath,
  AutoMovieEngineMotionOscillator,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanFlightTethered,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPart } from "../../internal/action-preparation/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanFrame } from "../AutoMovieMotionHumanFrame";
import { prepareHumanBeneath } from "../../internal/reference-frames/prepareHumanBeneath";

export namespace prepareHumanFlightTether {
  /** Prepare the theatrical cord's vertical root trajectory on the named clock. */
  export function prepare<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.ITether<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const start: number = props.phases.time(props.start);
    const end: number = props.phases.time(props.end);
    AutoMovieMotionHumanRefusal.Bound.within(
      "start",
      start,
      0,
      props.phases.end,
      "s",
    );
    AutoMovieMotionHumanRefusal.Bound.within(
      "end",
      end,
      start,
      props.phases.end,
      "s",
      "minimum",
    );
    const prepared: ITether = prepareTether(
      context,
      props,
      start,
      props.velocity,
    );
    const { taut, lowest }: IAutoMovieMotionHumanFlightTethered = prepared.measure;
    const duration: number = end - start;
    const spans: ISpan[] = [{ start: 0, read: prepared.free }];
    let cursor: number = taut;
    let elastic: IElastic = prepared.first;
    let cycle: number | undefined;
    while (cursor < duration) {
      spans.push({ start: cursor, read: elastic.read });
      const release: number = elastic.release();
      if (cursor + release >= duration) break;
      const leaving: IState = elastic.read(release);
      const detached: number = cursor + release;
      const free: (t: number) => IState = prepareFree(leaving);
      spans.push({ start: detached, read: free });
      const next: number = prepared.recapture(leaving);
      const caught: number = detached + next;
      if (detached <= cursor || caught <= detached)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter", axis: "stiffness", value: props.stiffness,
          reason: "slack and taut cannot be ordered on the action clock",
          fix: "use a slower virtual cord response",
        });
      if (prepared.undamped) {
        cycle = caught - taut;
        break;
      }
      cursor = caught;
      if (cursor < duration) elastic = prepared.elastic(free(next));
    }
    const select: (t: number) => number = AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      spans.length,
      (i: number): number => spans[i]!.start,
    );
    const read = (t: number): IAutoMovieMotionHumanPosture => {
      const seconds: number = t - start;
      const elapsed: number = cycle === undefined || seconds < taut
        ? seconds
        : taut + ((seconds - taut) % cycle);
      const span: ISpan = spans[select(elapsed) - 1]!;
      return {
        ...prepared.entry,
        root: {
          ...prepared.entry.root,
          y: prepared.level - span.read(elapsed - span.start).extension,
        },
      };
    };
    return prepareHumanPart({
      tracks: [{
        type: "posture", name: `flightTether:${start}:${end}`, slot: 0,
        start, end, over: true, channels: ["root"], driven: ["root"], read,
      }],
      events: [
        { name: "taut", time: start + taut },
        { name: "lowest", time: start + lowest },
        { name: "rebound", time: start + lowest },
      ].filter((event): boolean => event.time <= end),
      ends: { kind: "airborne" },
      flights: 1,
    });
  }

  /** Measure the first downward turning point from the displayed entry at rest. */
  export function measureHumanFlightTether(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.IMeasureTether,
  ): IAutoMovieMotionHumanFlightTethered {
    return prepareTether(context, props, 0).measure;
  }

  interface IState {
    extension: number;
    speed: number;
  }

  interface ISpan {
    start: number;
    read: (t: number) => IState;
  }

  interface IElastic {
    read: ISpan["read"];
    lowest: number;
    release: () => number;
  }

  interface ITether {
    measure: IAutoMovieMotionHumanFlightTethered;
    entry: IAutoMovieMotionHumanPosture;
    level: number;
    free: ISpan["read"];
    first: IElastic;
    elastic: (state: IState) => IElastic;
    recapture: (state: IState) => number;
    undamped: boolean;
  }

  /** Combine a slack ballistic leg and the existing exact oscillator at tension switches. */
  function prepareTether(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.IMeasureTether,
    start: number,
    velocity: IAutoMovieVector3 = ZERO,
  ): ITether {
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
    if (velocity.y > 0 && velocity.y ** 2 / (2 * G) > anchor.y - entry.root.y)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach", axis: "anchor", value: props.anchor,
        reason: "the rising virtual root crosses above the anchor",
        fix: "start lower or reduce the upward animation rate",
      });
    const omegaSquared: number = stiffness / context.body.massModel.mass;
    const omega: number = Math.sqrt(omegaSquared);
    const equilibrium: number = G / omegaSquared;
    const decay: number = damping * omega;
    const frequency: number = omega / (2 * Math.PI);
    const damped: number = omega * Math.sqrt((1 - damping) * (1 + damping));
    const drag: number = (2 * decay) / omegaSquared;
    const speed: number = -velocity.y;
    const entryState: IState = { extension: initial, speed };
    const caught: IState = {
      extension: 0,
      speed: Math.sqrt(speed ** 2 - 2 * G * initial),
    };
    const taut: number = speed < 0
      ? (caught.speed - speed) / G
      : initial === 0
        ? 0
        : (-2 * initial) / (caught.speed + speed);
    const first: IElastic = elastic(caught);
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
      free: prepareFree(entryState),
      first,
      elastic,
      recapture,
      undamped: damping === 0,
    };

    function elastic(state: IState): IElastic {
      const advance: ReturnType<typeof AutoMovieEngineMotionOscillator.prepareAdvance> =
        AutoMovieEngineMotionOscillator.prepareAdvance({
          frequency,
          damping,
          state: {
            value: { ...ZERO, y: state.extension - equilibrium },
            rate: { ...ZERO, y: state.speed },
          },
        });
      const read = (t: number): IState => {
        const { value, rate } = advance(t);
        return { extension: equilibrium + value.y, speed: rate.y };
      };
      const tension: number = state.extension + drag * state.speed;
      const acceleration: number = G - omegaSquared * tension;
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

    function recapture(leaving: IState): number {
      // In free flight x + (c/k)v is a parabola starting at its zero.
      // The cord can pull again only on the extended side of its slack length.
      const next: number = (-2 * (leaving.speed + drag * G)) / G;
      if (leaving.extension + next * (leaving.speed + (G / 2) * next) >= 0) return next;
      return (Math.sqrt(Math.max(0, leaving.speed ** 2 - 2 * G * leaving.extension)) - leaving.speed) / G;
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

  /** Read a slack cord's root displacement in the anchor's downward coordinate. */
  function prepareFree(state: IState): ISpan["read"] {
    const { extension, speed } = state;
    return (t: number): IState => ({
      extension: extension + t * (speed + (G / 2) * t),
      speed: speed + G * t,
    });
  }

  const G: number = AutoMovieEngineGravity.STANDARD;
  const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
}
