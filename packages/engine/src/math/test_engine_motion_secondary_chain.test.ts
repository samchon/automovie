import {
  AutoMovieEngineMotionSecondary,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieSecondaryChain,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * `AutoMovieEngineMotionSecondary.prepare` gives a dangling chain the exact
 * response of a damped harmonic oscillator to its anchor's acceleration, read
 * as a pure function of time.
 *
 * Scenarios:
 *
 * 1. An anchor on the cubic path `x = c t³` drives a hanging segment with the
 *    linear drive `-6 c t`, which the knots reproduce exactly. The tip matches
 *    the oscillator's textbook solution, worked here independently, at a fine
 *    1/240 s and a coarse 0.37 s knot step alike, so the knot spacing adds no
 *    integration error.
 * 2. A single prepared chain returns identical poses in forward, reverse and
 *    repeated reads at the shared times of 24 and 60 frames per second.
 * 3. A still anchor holds a horizontal segment, under extra gravity `g`, at its
 *    settled sag `g / ω²` from the first second on. An anchor that starts
 *    accelerating at the first second starts the tip on its carriage, at rest,
 *    rather than already lagging, and once its interval ends mid-acceleration
 *    the tip settles on the carriage where the anchor stopped, within 1 µm
 *    after 11 s at `ζω = π`. An anchor that moves and stops lets the tip settle
 *    within 1 µm of its carriage 6.5 s after the drive ends, where the decay
 *    envelope `e^(-ζω t)` has fallen below 2e-9.
 * 4. A strongly overdamped chain responds to a linear drive and then coasts
 *    on its slow pole, including when squaring the damping ratio overflows.
 * 5. Invalid intervals, steps, spring parameters and segment lengths are
 *    refused.
 */
export function test_engine_motion_secondary_chain(): void {
  // 1. The cubic path's exact response, at two knot steps.
  const c: number = 0.2;
  const length: number = 0.5;
  const frequency: number = 1.5;
  const damping: number = 0.3;
  const omega: number = 2 * Math.PI * frequency;
  const rotation = AutoMovieEngineQuaternion.identity();
  const translate = (translation: IAutoMovieVector3): IAutoMovieTransform =>
    frame(translation, rotation);
  const lagAt: (t: number) => number = prepareCubicResponse(c, omega, damping);
  for (const step of [1 / 240, 0.37]) {
    const chain: IAutoMovieSecondaryChain.IPrepared = prepared({
      root: { x: 0, y: 0, z: 0 },
      joints: [joint({ x: 0, y: -length, z: 0 }, frequency, damping)],
      anchor: (t: number): IAutoMovieTransform =>
        translate({ x: c * t ** 3, y: 0, z: 0 }),
      start: 0,
      end: 2,
      step,
    });
    for (const t of [1.3, 0.25, 1.99, 0.8]) {
      const lag: number = lagAt(t);
      const norm: number = Math.hypot(lag, length);
      TestValidator.predicate(
        `cubic drive at ${t} s with a ${step} s knot step`,
        vclose(
          chain.sample(t).segments[0]!.tip,
          {
            x: c * t ** 3 + (length * lag) / norm,
            y: (-length * length) / norm,
            z: 0,
          },
          1e-9,
        ),
      );
    }
  }

  // 2. Read rate and order.
  const turn = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 });
  const swingRate: number = 2 * Math.PI * 0.8;
  const swinging: IAutoMovieSecondaryChain.IProps = {
    root: { x: 0, y: 0, z: 0 },
    joints: [
      joint({ x: 0, y: -0.2, z: 0 }, 2, 0.4),
      joint({ x: 0.05, y: -0.4, z: 0 }, 1.5, 0.3),
      joint({ x: 0.1, y: -0.6, z: 0.02 }, 1.2, 0.2),
    ],
    anchor: (t: number): IAutoMovieTransform =>
      frame(
        {
          x: 0.3 * Math.sin(swingRate * t),
          y: 0.05 * Math.cos(5 * t),
          z: 0,
        },
        turn(20 * Math.sin(t)),
      ),
    start: 0,
    end: 3,
  };
  const chain: IAutoMovieSecondaryChain.IPrepared = prepared(swinging);
  const shared: readonly number[] = [-0.25, 0, 1 / 12, 5 / 12, 2.5, 3, 3.5];
  const forward: readonly IAutoMovieSecondaryChain.IPose[] = shared.map(
    chain.sample,
  );
  for (const index of [6, 4, 2, 5, 3, 1, 0, 4, 2]) {
    const t: number = shared[index]!;
    TestValidator.predicate(
      `a shuffled read at ${t} s matches the forward read`,
      same(chain.sample(t), forward[index]!),
    );
  }

  // 3. Settled sag and rest convergence.
  const gravity: number = 9.81;
  const sagOmega: number = 2 * Math.PI * 2;
  const sag: number = gravity / (sagOmega * sagOmega);
  const sagLength: number = Math.hypot(0.4, sag);
  const sagged: IAutoMovieVector3 = {
    x: (0.4 * 0.4) / sagLength,
    y: 1 - (0.4 * sag) / sagLength,
    z: 0,
  };
  const stationary: IAutoMovieTransform = translate({ x: 0, y: 0, z: 0 });
  const held: IAutoMovieSecondaryChain.IPrepared = prepared({
    root: { x: 0, y: 1, z: 0 },
    joints: [{ ...joint({ x: 0.4, y: 1, z: 0 }, 2, 0.5), gravity }],
    anchor: (): IAutoMovieTransform => stationary,
    start: 0,
    end: 1,
  });
  for (const t of [4, 0, 0.5, -1])
    TestValidator.predicate(
      `a still anchor holds the settled sag at ${t} s`,
      vclose(held.sample(t).segments[0]!.tip, sagged, 1e-12),
    );
  const stopping: IAutoMovieSecondaryChain.IPrepared = prepared({
    root: { x: 0, y: 0, z: 0 },
    joints: [joint({ x: 0, y: -0.5, z: 0 }, 1, 0.5)],
    anchor: (t: number): IAutoMovieTransform => {
      const u: number = Math.min(1, Math.max(0, t));
      return translate({ x: u ** 3 * (10 - 15 * u + 6 * u * u), y: 0, z: 0 });
    },
    start: 0,
    end: 1.5,
  });
  const launched: IAutoMovieSecondaryChain.IPrepared = prepared({
    root: { x: 0, y: 0, z: 0 },
    joints: [joint({ x: 0, y: -0.5, z: 0 }, 1, 0.5)],
    anchor: (t: number): IAutoMovieTransform =>
      translate({ x: 2 * Math.min(1, Math.max(0, t)) ** 2, y: 0, z: 0 }),
    start: 0,
    end: 1,
  });
  TestValidator.predicate(
    "a chain whose drive ends mid-acceleration settles after it",
    vclose(launched.sample(12).segments[0]!.tip, { x: 2, y: -0.5, z: 0 }, 1e-6),
  );
  TestValidator.predicate(
    "a standing start begins on its carriage",
    vclose(launched.sample(0).segments[0]!.tip, { x: 0, y: -0.5, z: 0 }, 1e-12),
  );
  TestValidator.predicate(
    "the chain moves while the anchor accelerates",
    !vclose(
      stopping.sample(0.3).segments[0]!.tip,
      { x: 0.3 ** 3 * (10 - 4.5 + 0.54), y: -0.5, z: 0 },
      1e-3,
    ),
  );
  TestValidator.predicate(
    "the chain settles on its carriage after the anchor stops",
    vclose(stopping.sample(8).segments[0]!.tip, { x: 1, y: -0.5, z: 0 }, 1e-6),
  );

  // 4. For poles -1/q and -q, the drive -2qt gives lag -t² within 5/q m
  // by convolution on [0, 1]. After q more seconds it is -1/e within 5/q m.
  for (const q of [2, 2 ** 32, 2 ** 520]) {
    const damping: number = (q + 1 / q) / 2;
    const travel: number = -q / 3;
    const overdamped: IAutoMovieSecondaryChain.IPrepared = prepared({
      root: stationary.translation,
      joints: [joint({ x: 0, y: -length, z: 0 }, 1 / (2 * Math.PI), damping)],
      anchor: (): IAutoMovieTransform => stationary,
      centre: (t: number): IAutoMovieTransform =>
        translate({ x: travel * Math.min(1, Math.max(0, t)) ** 3, y: 0, z: 0 }),
      start: 0,
      end: 1,
      step: 0.25,
    });
    // At q = 2 the particular solution is 10 - 4t, with two free decays.
    const expectations: readonly ILag[] =
      q === 2
        ? [0.8, 1 / 32, 0.5, 1 / 32].map(
            (time: number): ILag => ({
              time,
              lag:
                10 -
                4 * time -
                (32 / 3) * Math.exp(-time / 2) +
                (2 / 3) * Math.exp(-2 * time),
            }),
          )
        : [
            { time: 1 + q, lag: -Math.exp(-1) },
            { time: 0.5, lag: -0.25 },
            { time: 0, lag: 0 },
            { time: 1, lag: -1 },
            { time: 1 + q, lag: -Math.exp(-1) },
          ];
    const tolerance: number = q === 2 ? 1e-12 : 2e-9;
    for (const { time, lag } of expectations) {
      const scale: number = length / Math.hypot(length, lag);
      TestValidator.predicate(
        `an overdamped tip with fast pole ${q} at ${time} s`,
        vclose(
          overdamped.sample(time).segments[0]!.tip,
          { x: lag * scale, y: -length * scale, z: 0 },
          tolerance,
        ),
      );
    }
  }

  // 5. Refusals.
  const base: IAutoMovieSecondaryChain.IProps = {
    root: { x: 0, y: 0, z: 0 },
    joints: [joint({ x: 0, y: -0.5, z: 0 }, 1, 0.5)],
    anchor: (): IAutoMovieTransform => stationary,
    start: 0,
    end: 1,
  };
  const refusals: readonly IRefusal[] = [
    { title: "an empty interval", props: { ...base, end: 0 } },
    { title: "a reversed interval", props: { ...base, end: -1 } },
    { title: "a zero knot step", props: { ...base, step: 0 } },
    {
      title: "a zero frequency",
      props: { ...base, joints: [joint({ x: 0, y: -0.5, z: 0 }, 0, 0.5)] },
    },
    {
      title: "a negative damping ratio",
      props: { ...base, joints: [joint({ x: 0, y: -0.5, z: 0 }, 1, -0.1)] },
    },
    {
      title: "a zero-length segment",
      props: { ...base, joints: [joint({ x: 0, y: 0, z: 0 }, 1, 0.5)] },
    },
  ];
  for (const refusal of refusals)
    TestValidator.predicate(
      `${refusal.title} is refused`,
      !AutoMovieEngineMotionSecondary.prepare(refusal.props).success,
    );
}

interface ILag {
  time: number;
  lag: number;
}

/*
 * A chain the preparation must refuse, and what it breaks.
 */
interface IRefusal {
  title: string;
  props: IAutoMovieSecondaryChain.IProps;
}

/*
 * The textbook displacement of `e'' + 2ζω e' + ω² e = -6 c t` from rest at
 * zero: the particular `(12 ζ c / ω³) - 6 c t / ω²` plus the free decay that
 * cancels it at the start.
 */
function prepareCubicResponse(
  c: number,
  omega: number,
  zeta: number,
): (t: number) => number {
  const particular0: number = (12 * zeta * c) / omega ** 3;
  const particularRate: number = (-6 * c) / omega ** 2;
  const damped: number = omega * Math.sqrt(1 - zeta * zeta);
  const x0: number = -particular0;
  const v0: number = -particularRate;
  const decay: number = zeta * omega;
  const sine: number = (v0 + decay * x0) / damped;
  return (t: number): number =>
    particular0 +
    particularRate * t +
    Math.exp(-decay * t) *
      (x0 * Math.cos(damped * t) + sine * Math.sin(damped * t));
}

/*
 * A prepared chain, failing the test on a refusal.
 */
function prepared(
  props: IAutoMovieSecondaryChain.IProps,
): IAutoMovieSecondaryChain.IPrepared {
  const result:
    | IAutoMovieSecondaryChain.ISuccess
    | IAutoMovieSecondaryChain.IFailure =
    AutoMovieEngineMotionSecondary.prepare(props);
  if (!result.success) throw new Error(result.reason);
  return result.value;
}

/*
 * A joint without extra gravity or collision radius.
 */
function joint(
  tip: IAutoMovieVector3,
  frequency: number,
  damping: number,
): IAutoMovieSecondaryChain.IJoint {
  return { tip, frequency, damping, gravity: 0, radius: 0 };
}

/*
 * A unit-scale frame.
 */
function frame(
  translation: IAutoMovieVector3,
  rotation: IAutoMovieTransform["rotation"],
): IAutoMovieTransform {
  return {
    translation,
    rotation,
    scale: { x: 1, y: 1, z: 1 },
  };
}

/*
 * Two poses with bit-identical segment ends and swings.
 */
function same(
  a: IAutoMovieSecondaryChain.IPose,
  b: IAutoMovieSecondaryChain.IPose,
): boolean {
  return a.segments.every(
    (segment: IAutoMovieSecondaryChain.ISegment, index: number): boolean => {
      const other: IAutoMovieSecondaryChain.ISegment = b.segments[index]!;
      return (
        vclose(segment.base, other.base, 0) &&
        vclose(segment.tip, other.tip, 0) &&
        nclose(segment.swing.x, other.swing.x, 0) &&
        nclose(segment.swing.y, other.swing.y, 0) &&
        nclose(segment.swing.z, other.swing.z, 0) &&
        nclose(segment.swing.w, other.swing.w, 0)
      );
    },
  );
}
