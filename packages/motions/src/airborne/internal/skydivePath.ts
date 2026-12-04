import {
  AutoMovieEngineGravity,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanSkydive,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanFrameForward } from "../../internal/floor-support/crawl/humanFrameForward";

/*
 * A parachute jump's hips path, closed form phase by phase: the freefall falls
 * with quadratic drag toward `TERMINAL` (`v = vt tanh(g t / vt)`, `drop = vt^2
 * / g ln cosh(g t / vt)`) gliding at the exit and track speed along a heading
 * turning at the freefall rate; the opening eases the speeds to the canopy's
 * over `OPEN`; the canopy sinks and flies forward at constant speeds along a
 * heading the held toggles turn; the flare eases them to the touchdown speeds
 * from `FLARE` to the ground. An eased speed's distance is the minimum-jerk
 * share's integral, `2.5 u^4 - 3 u^5 + u^6`.
 */
export namespace skydivePath {
  /*
   * One instant of the path.
   */
  export interface IAt {
    /*
     * The hips, world metres.
     */
    hips: IAutoMovieVector3;

    /*
     * The heading, degrees.
     */
    heading: number;

    /*
     * The phase.
     */
    phase: Phase;

    /*
     * The ratio through it, 0 to 1.
     */
    ratio: number;
  }

  /*
   * The flight's phases.
   */
  export type Phase = "freefall" | "opening" | "canopy" | "flare";

  /*
   * The path.
   */
  export interface IPath {
    /*
     * The opening's start, the deployment.
     */
    deploy: number;

    /*
     * The canopy's full inflation.
     */
    open: number;

    /*
     * The flare's start.
     */
    flare: number;

    /*
     * The touchdown.
     */
    touchdown: number;

    /*
     * The touchdown's horizontal velocity, metres per second.
     */
    landing: IAutoMovieVector3;

    /*
     * The path at a time, clamped to the flight.
     */
    at(t: number): IAt;
  }

  /*
   * Prepare the path.
   * Parameter p: The jump.
   * Parameter hips: The hips at the exit, world metres.
   * Parameter yaw: The exit heading, degrees.
   * Parameter ground: The landing ground's height, world metres.
   * Returns: The path.
   * If the exit is not above the deployment, the
   * deployment leaves too little height for the canopy to open and slow the
   * body before the flare, or the toggles overlap.
   */
  export function prepare(
    p: IAutoMovieMotionHumanSkydive.IParams,
    hips: IAutoMovieVector3,
    yaw: number,
    ground: number,
  ): IPath {
    const g: number = AutoMovieEngineGravity.STANDARD;
    const height: number = hips.y - ground;
    if (p.deploy <= 0 || height <= p.deploy)
      throw refusal(
        "deploy",
        p.deploy,
        `the exit is ${height.toFixed(1)} m up, not above the ${p.deploy} m deployment`,
      );
    const fall: number = height - p.deploy;
    const deploy: number =
      (TERMINAL / g) * Math.acosh(Math.exp((fall * g) / (TERMINAL * TERMINAL)));
    const speed: number = TERMINAL * Math.tanh((g * deploy) / TERMINAL);
    const opening: number = (OPEN * (speed + SINK)) / 2;
    if (p.deploy < opening + FLARE)
      throw refusal(
        "deploy",
        p.deploy,
        `a deployment at ${p.deploy} m leaves too little height: the canopy needs ${(opening + FLARE).toFixed(1)} m to open and slow the body before the flare`,
      );
    const open: number = deploy + OPEN;
    const flare: number = open + (p.deploy - opening - FLARE) / SINK;
    const flareTime: number = (2 * FLARE) / (SINK + TOUCH_SINK);
    const touchdown: number = flare + flareTime;
    const glide: number = EXIT + (p.track ?? 0);
    const spin: number = p.turn ?? 0;
    const toggles: readonly IAutoMovieMotionHumanSkydive.IToggle[] = [
      ...(p.toggles ?? []),
    ].sort(
      (
        a: IAutoMovieMotionHumanSkydive.IToggle,
        b: IAutoMovieMotionHumanSkydive.IToggle,
      ): number => a.time - b.time,
    );
    toggles.forEach(
      (toggle: IAutoMovieMotionHumanSkydive.IToggle, i: number): void => {
        if (
          toggle.time < 0 ||
          toggle.hold <= 0 ||
          (i > 0 && toggles[i - 1]!.time + toggles[i - 1]!.hold > toggle.time)
        )
          throw refusal(
            `toggles[${i}]`,
            toggle,
            "toggle pulls start after opening, last a while and do not overlap",
          );
      },
    );

    // The freefall's end, the opening's end and the canopy's arcs.
    const ffHeading: number = yaw + spin * deploy;
    const freefall: ReturnType<typeof prepareArc> = prepareArc(
      glide,
      yaw,
      spin,
    );
    const openedDirection: IAutoMovieVector3 = humanFrameForward(ffHeading);
    const ffEnd: IAutoMovieVector3 = AutoMovieEngineVector3.add(hips, {
      ...freefall(deploy),
      y: -fall,
    });
    const openForward: ReturnType<typeof prepareEased> = prepareEased(
      glide,
      FORWARD,
    );
    const openSink: ReturnType<typeof prepareEased> = prepareEased(speed, SINK);
    const flareForward: ReturnType<typeof prepareEased> = prepareEased(
      FORWARD,
      TOUCH_FORWARD,
    );
    const flareSink: ReturnType<typeof prepareEased> = prepareEased(
      SINK,
      TOUCH_SINK,
    );
    const drag: number = (TERMINAL * TERMINAL) / g;
    const openEnd: IAutoMovieVector3 = AutoMovieEngineVector3.add(ffEnd, {
      ...AutoMovieEngineVector3.scale(openedDirection, OPEN * openForward(1)),
      y: -OPEN * openSink(1),
    });
    const canopyAt: ReturnType<typeof prepareCanopy> = prepareCanopy(
      ffHeading,
      flare - open,
      toggles,
    );
    const flareStart: ICanopy = canopyAt(flare - open);
    const flareOrigin: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      openEnd,
      flareStart.offset,
    );
    const flareDirection: IAutoMovieVector3 = humanFrameForward(
      flareStart.heading,
    );

    function at(t: number): IAt {
      // Read clamped to the flight.
      const within: number = Math.max(0, Math.min(touchdown, t));
      if (within < deploy) {
        const drop: number =
          drag * Math.log(Math.cosh((g * within) / TERMINAL));
        return {
          hips: AutoMovieEngineVector3.add(hips, {
            ...freefall(within),
            y: -drop,
          }),
          heading: yaw + spin * within,
          phase: "freefall",
          ratio: within / deploy,
        };
      }
      if (within < open) {
        const u: number = (within - deploy) / OPEN;
        return {
          hips: AutoMovieEngineVector3.add(ffEnd, {
            ...AutoMovieEngineVector3.scale(
              openedDirection,
              OPEN * openForward(u),
            ),
            y: -OPEN * openSink(u),
          }),
          heading: ffHeading,
          phase: "opening",
          ratio: u,
        };
      }
      if (within < flare) {
        const c: ICanopy = canopyAt(within - open);
        return {
          hips: AutoMovieEngineVector3.add(openEnd, c.offset),
          heading: c.heading,
          phase: "canopy",
          ratio: (within - open) / Math.max(1e-6, flare - open),
        };
      }
      const u: number = (within - flare) / flareTime;
      return {
        hips: AutoMovieEngineVector3.add(flareOrigin, {
          ...AutoMovieEngineVector3.scale(
            flareDirection,
            flareTime * flareForward(u),
          ),
          y: -flareTime * flareSink(u),
        }),
        heading: flareStart.heading,
        phase: "flare",
        ratio: u,
      };
    }
    return {
      deploy,
      open,
      flare,
      touchdown,
      landing: AutoMovieEngineVector3.scale(flareDirection, TOUCH_FORWARD),
      at,
    };
  }

  /*
   * The canopy's offset from full inflation and its heading at a time under it.
   */
  interface ICanopy {
    /*
     * Offset from the opened canopy's hips, metres.
     */
    offset: IAutoMovieVector3;

    /*
     * Heading, degrees.
     */
    heading: number;
  }

  /*
   * One straight or turning canopy interval bound at its start.
   */
  interface ICanopyArc extends ICanopy {
    /*
     * Seconds from canopy inflation.
     */
    start: number;

    /*
     * Signed heading change, degrees per second.
     */
    rate: number;

    /*
     * Displacement from the start of this arc, horizontal world metres.
     */
    at(t: number): IAutoMovieVector3;
  }

  /*
   * Bind the known canopy arcs, keeping the live time inside each arc.
   */
  function prepareCanopy(
    heading: number,
    end: number,
    toggles: readonly IAutoMovieMotionHumanSkydive.IToggle[],
  ): (t: number) => ICanopy {
    const arcs: ICanopyArc[] = [
      {
        start: 0,
        offset: { x: 0, y: 0, z: 0 },
        heading,
        rate: 0,
        at: prepareArc(FORWARD, heading, 0),
      },
    ];
    // The arc that follows one, from the second it starts at, at a rate.
    function follow(
      before: ICanopyArc,
      start: number,
      rate: number,
    ): ICanopyArc {
      const lasted: number = start - before.start;
      const turn: number = before.heading + before.rate * lasted;
      return {
        start,
        offset: AutoMovieEngineVector3.add(before.offset, before.at(lasted)),
        heading: turn,
        rate,
        at: prepareArc(FORWARD, turn, rate),
      };
    }
    for (const toggle of toggles) {
      if (toggle.time >= end) break;
      arcs.push(
        follow(arcs.at(-1)!, toggle.time, toggle.side === "left" ? TURN : -TURN),
      );
      const release: number = toggle.time + toggle.hold;
      if (release >= end) break;
      arcs.push(follow(arcs.at(-1)!, release, 0));
    }
    const started: ReturnType<
      typeof AutoMovieEngineKeyframeSearch.prepareFirstAfter
    > = AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      arcs.length,
      (index: number): number => arcs[index]!.start,
    );
    return (t: number): ICanopy => {
      const i: number = started(t) - 1;
      const arc: ICanopyArc = arcs[Math.max(0, i)]!;
      const intoArc: number = Math.max(0, t - arc.start);
      const offset: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        arc.offset,
        arc.at(intoArc),
      );
      return {
        offset: { ...offset, y: -SINK * t },
        heading: arc.heading + arc.rate * intoArc,
      };
    };
  }

  /*
   * The horizontal offset of a constant speed along a heading turning at a
   * constant rate, over a time.
   */
  function prepareArc(
    speed: number,
    heading: number,
    rate: number,
  ): (t: number) => IAutoMovieVector3 {
    if (Math.abs(rate) < 1e-9) {
      const forward: IAutoMovieVector3 = humanFrameForward(heading);
      return (t: number): IAutoMovieVector3 =>
        AutoMovieEngineVector3.scale(forward, speed * t);
    }
    const w: number = (rate * Math.PI) / 180;
    const h0: number = (heading * Math.PI) / 180;
    const cosine: number = Math.cos(h0);
    const sine: number = Math.sin(h0);
    const scale: number = speed / w;
    return (t: number): IAutoMovieVector3 => {
      const h1: number = h0 + w * t;
      return {
        x: scale * (cosine - Math.cos(h1)),
        y: 0,
        z: scale * (Math.sin(h1) - sine),
      };
    };
  }

  /*
   * Prepare the distance share of a speed eased from one value to another by
   * minimum jerk, per unit time, at a ratio u of the easing.
   */
  function prepareEased(from: number, to: number): (u: number) => number {
    const change: number = to - from;
    return (u: number): number => {
      const w: number = Math.max(0, Math.min(1, u));
      return from * w + change * (2.5 * w ** 4 - 3 * w ** 5 + w ** 6);
    };
  }

  /*
   * The jump's refusal.
   */
  function refusal(
    axis: string,
    value: unknown,
    reason: string,
  ): AutoMovieMotionHumanRefusal {
    return new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis,
      value,
      reason,
      fix: "deploy higher or jump from higher",
    });
  }
}

/*
 * Belly-to-earth terminal speed, metres per second (provisional: about 120 mph,
 * the figure the USPA Skydiver's Information Manual teaches for a stable
 * arch).
 */
const TERMINAL: number = 53;

/*
 * The forward speed the exit leaves the edge with, metres per second
 * (provisional: a step off).
 */
const EXIT: number = 1;

/*
 * Seconds the canopy takes to open (provisional: a ram-air canopy's snatch to
 * full inflation).
 */
const OPEN: number = 3;
/*
 * The open canopy's sink and forward speeds, metres per second (provisional: a
 * student canopy).
 */
const SINK: number = 5;

const FORWARD: number = 10;

/*
 * The turn rate a held toggle gives, degrees per second (provisional).
 */
const TURN: number = 30;

/*
 * The height the flare starts at, metres (provisional).
 */
const FLARE: number = 3;
/*
 * The sink and forward speeds at touchdown after the flare, metres per second
 * (provisional).
 */
const TOUCH_SINK: number = 1.5;

const TOUCH_FORWARD: number = 2;
