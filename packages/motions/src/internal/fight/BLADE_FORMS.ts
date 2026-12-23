import type { IAutoMovieMotionHumanSword, IAutoMovieMotionHumanSwordGuard } from "@automovie/interface";

type Parts = IAutoMovieMotionHumanSword.IParts;

/** A guard: where the hilt is held, which way the blade points and which way its true edge faces. */
export interface IBladeGuard {
  /** From the shoulder of the blade hand, in lengths of that arm. */
  readonly hilt: Parts;
  readonly point: Parts;
  readonly edge: Parts;
}

/**
 * The guards by where the hilt is held.
 *
 * `high` and `shoulder` threaten a cut, `middle` and `low` keep the point before the
 * opponent, `ox` points down at the face, `hanging` covers and `tail` hides the blade
 * behind. The numbers are authored form, alike for every body and every blade.
 */
export const BLADE_GUARDS: Readonly<Record<IAutoMovieMotionHumanSwordGuard.Guard, IBladeGuard>> = {
  high: {
    hilt: { out: 0.05, up: 0.55, forward: 0.3 }, point: { out: 0, up: 0.9, forward: -0.4 }, edge: { out: 0, up: 0, forward: 1 },
  },
  shoulder: {
    hilt: { out: 0, up: 0.05, forward: 0.3 }, point: { out: 0.1, up: 0.95, forward: -0.3 }, edge: { out: 0, up: 0, forward: 1 },
  },
  middle: {
    hilt: { out: -0.15, up: -0.6, forward: 0.35 }, point: { out: -0.1, up: 0.45, forward: 0.9 }, edge: { out: 0, up: -1, forward: 0 },
  },
  low: {
    hilt: { out: -0.15, up: -0.6, forward: 0.35 }, point: { out: 0, up: -0.55, forward: 0.85 }, edge: { out: 0, up: -1, forward: 0 },
  },
  ox: {
    hilt: { out: 0.1, up: 0.3, forward: 0.3 }, point: { out: -0.1, up: -0.1, forward: 1 }, edge: { out: 0, up: 1, forward: 0 },
  },
  hanging: {
    hilt: { out: 0.15, up: 0.4, forward: 0.55 }, point: { out: -0.35, up: -0.85, forward: 0.4 }, edge: { out: 0, up: 1, forward: 0 },
  },
  tail: {
    hilt: { out: 0.15, up: -0.65, forward: 0.1 }, point: { out: 0.1, up: -0.5, forward: -0.85 }, edge: { out: 0, up: -1, forward: 0 },
  },
};

/** A cut: where it comes from across the target, a unit direction, and the hilt before it. */
export interface ICutLine {
  readonly out: number;
  readonly up: number;

  /** The hilt at the windup, from the shoulder of the blade hand in lengths of that arm. */
  readonly hilt: Parts;
}

/**
 * The eight lines of a cut, named by the side they come from as the performer sees them.
 * The hilts are authored form.
 */
export const CUT_LINES: Readonly<Record<IAutoMovieMotionHumanSword.Line, ICutLine>> = {
  above: { out: 0, up: 1, hilt: { out: 0.05, up: 0.55, forward: 0.3 } },
  aboveForehand: { out: Math.SQRT1_2, up: Math.SQRT1_2, hilt: { out: 0.2, up: 0.3, forward: 0.3 } },
  forehand: { out: 1, up: 0, hilt: { out: 0.4, up: 0, forward: 0.35 } },
  belowForehand: { out: Math.SQRT1_2, up: -Math.SQRT1_2, hilt: { out: 0.25, up: -0.5, forward: 0.25 } },
  below: { out: 0, up: -1, hilt: { out: 0.05, up: -0.65, forward: 0.3 } },
  belowBackhand: { out: -Math.SQRT1_2, up: -Math.SQRT1_2, hilt: { out: -0.5, up: -0.5, forward: 0.35 } },
  backhand: { out: -1, up: 0, hilt: { out: -0.55, up: 0, forward: 0.4 } },
  aboveBackhand: { out: -Math.SQRT1_2, up: Math.SQRT1_2, hilt: { out: -0.4, up: 0.35, forward: 0.35 } },
};

/** Degrees the blade turns from the windup of a cut to its contact. */
export const CUT_SWING = 110;

/** The speed, the seconds and the travel past the contact of a stroke. */
export interface IBladePace {
  /** Metres per second at the contact. */
  readonly speed: number;
  readonly delivery: number;

  /** Metres past the contact and the seconds they take. */
  readonly follow: number;
  readonly followSeconds: number;
  readonly recovery: number;
}

/** Authored paces of a cut and of a thrust. */
export const CUT_PACE: IBladePace = { speed: 8, delivery: 0.26, follow: 0.06, followSeconds: 0.06, recovery: 0.4 };
export const THRUST_PACE: IBladePace = { speed: 3, delivery: 0.35, follow: 0.05, followSeconds: 0.05, recovery: 0.45 };

/** Seconds to the windup of a cut. */
export const CUT_WINDUP = 0.22;

/** The share of a blade that parries, near the hilt, and the one that is parried, near the point. */
export const FORTE = 1 / 6;
export const FOIBLE = 5 / 6;
