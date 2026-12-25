import type { IHumanTongueLaw } from "./IHumanTongueLaw";

/** Length of the measured tongue from its furthest-back point to its tip, mm. */
const LENGTH: number = 68.69;

/**
 * Own: the measured tongue lies off its bends by 2.9 mm at most in any one motion at its
 * usual strength, so an adult keeps its joints. Motions that add up bend it further: put
 * out and lowered at once, its root lies off by 4.3 mm.
 */
const SAG: number = 3;

/** Length share that each chain joint slides back by at `protrusion` -1. */
const RETRACTION: number = 0.05;

/** Turn of the blade and of the tip up or down at `tipElevation` 1 or -1, degrees. */
const TIP_ELEVATION: number = 22;

/** Turn of the blade and of the tip toward a side at `tipLateral` 1, degrees. */
const TIP_LATERAL: number = 20;

/**
 * Turn of the root, the body, the blade and the tip toward a side at
 * `lateralProtrusion` 1, degrees.
 */
const SWING: number = 27.1;

/** Twist of the body, the blade and the tip at `roll` 1, degrees. */
const ROLL: number = 25;

/** Length share that each margin moves sideways by at `width` 1. */
const WIDTH: number = 0.1;

/** Flexion of the root, the body and the blade at `press` 1, degrees. */
const PRESS: readonly [root: number, body: number, blade: number] = [
  -15, 5, 10,
];

/** Share of its whole way out that the tongue stands out by while it passes the lips. */
const LICK: number = 0.5;

/**
 * The tongue's rig: its joints, and how each control of a tongue pose moves them.
 *
 * The first rows are measured poses: `protrusion` 1, `height`, `lateral` and
 * `curl`. The two `lateral` poses are one and its mirror, so each states what the
 * two do not share.
 *
 * ESTIMATE, each angle or slide at full weight:
 * - `tipElevation` turns the blade and the tip by `TIP_ELEVATION` each, half the
 *   mean of the four angles of the two `curl` poses. Bounds: 0 and 43, that mean,
 *   which is a curl.
 * - `protrusion` -1 slides the root, the body and the blade back by
 *   `RETRACTION` lengths each. Bounds: 0 and 0.1, which draws the tip back
 *   by 0.3 of the length.
 * - `tipLateral` turns the blade and the tip by `TIP_LATERAL` each. Bounds:
 *   0 and 45, a quarter turn of the tip.
 * - `lateralProtrusion` puts the tongue out as `protrusion` 1 does and turns its
 *   four joints by `SWING` each, so that the tip of the measured tongue stands
 *   42 mm to the side of its rest. The shares are even, since no measurement of
 *   the single joints was found. 42 mm is half of the 85 mm from side to side
 *   that healthy adults most often reach. Bounds: 0 and 39, where the tip would
 *   stand no further forward than at rest.
 * - `roll` twists three joints by `ROLL` each. Bounds: 0 and 30, a quarter turn
 *   of the tip.
 * - `width` moves the margins by `WIDTH` lengths. Bounds: 0 and 0.2, where a
 *   narrowed tongue keeps about a third of its width.
 * - `press` lifts the root and turns the body and the blade back by the same
 *   sum, so the blade stays level against the palate. Bounds: a lift of 0 and
 *   of the `height` pose's 25 degrees.
 * - `tongueLickSweep` puts the tongue out toward the person's left corner of the mouth, passes
 *   it over the upper lip to the right corner and takes it in again, so it rests at 0 and at 1.
 *   It stands out by `LICK` all the way, which brings the tip of the measured tongue 21 mm to
 *   the side, near the corner of an adult mouth. Bounds: 0 and 1, the whole way out.
 *
 * @reference [mpfb2](https://github.com/makehumancommunity/mpfb2): the joints and
 *   the measured poses of its tongue, public domain.
 */
export const HUMAN_TONGUE_LAW: IHumanTongueLaw = {
  length: LENGTH,
  sag: SAG,
  joints: [
    { helper: "tongueRoot", parent: "jaw", basis: "tip", station: 0.899, lateral: 0, vertical: 0.052 },
    { helper: "tongueBody", parent: "tongueRoot", basis: "tip", station: 0.4788, lateral: 0, vertical: 0.1055 },
    { helper: "leftTongueBodyMargin", parent: "tongueBody", basis: "section", station: 0.2149, lateral: -0.9985, vertical: 0.2078 },
    { helper: "tongueBlade", parent: "tongueBody", basis: "tip", station: 0.1841, lateral: 0, vertical: 0.1027 },
    { helper: "leftTongueBladeMargin", parent: "tongueBlade", basis: "section", station: 0.062, lateral: -0.9623, vertical: 0.2239 },
    { helper: "tongueTip", parent: "tongueBlade", basis: "tip", station: 0.0652, lateral: 0, vertical: 0.0372 },
  ],
  motions: [
    { field: "protrusion", direction: 1, helper: "tongueRoot", values: [35.99, 0, 0, 42.78, 14, 0] },
    { field: "protrusion", direction: 1, helper: "tongueBody", values: [-32.68, 0, 0, 0, 0, 0] },
    { field: "protrusion", direction: 1, helper: "leftTongueBodyMargin", values: [3.05, -18.26, 17.23, 5.41, 4.85, -0.62] },
    { field: "height", direction: 1, helper: "tongueRoot", values: [-25.28, 0, 0, 0, 0, 0] },
    { field: "height", direction: -1, helper: "tongueRoot", values: [32.38, 0, 0, 0, 0, 0] },
    { field: "lateral", direction: 1, helper: "tongueBody", values: [0, 18.28, -9.36, 0, 0, 0] },
    { field: "lateral", direction: 1, helper: "leftTongueBodyMargin", values: [-5.34, 6.815, 11.81, -1.8, 2.54, 0.17] },
    { field: "lateral", direction: 1, helper: "tongueBlade", values: [0, 11.23, 1.11, 0, 0, 0] },
    { field: "lateral", direction: 1, helper: "leftTongueBladeMargin", values: [-2.905, -9.06, 0.57, 1, 1.42, -0.245] },
    { field: "lateral", direction: 1, helper: "tongueTip", values: [0, -1.48, 0.38, 0, 0, 0] },
    { field: "lateral", direction: -1, helper: "tongueBody", values: [0, -18.28, 9.36, 0, 0, 0] },
    { field: "lateral", direction: -1, helper: "leftTongueBodyMargin", values: [5.34, -6.815, -11.81, 1.8, -2.54, -0.17] },
    { field: "lateral", direction: -1, helper: "tongueBlade", values: [0, -11.23, -1.11, 0, 0, 0] },
    { field: "lateral", direction: -1, helper: "leftTongueBladeMargin", values: [2.905, 9.06, -0.57, -1, -1.42, 0.245] },
    { field: "lateral", direction: -1, helper: "tongueTip", values: [0, 1.48, -0.38, 0, 0, 0] },
    { field: "curl", direction: 1, helper: "tongueBlade", values: [-61.52, 0, 0, 0, 0, 0] },
    { field: "curl", direction: 1, helper: "tongueTip", values: [-50.06, 0, 0, 0, 0, 0] },
    { field: "curl", direction: -1, helper: "tongueBlade", values: [24.96, 0, 0, 0, 0, 0] },
    { field: "curl", direction: -1, helper: "tongueTip", values: [36.7, 0, 0, 0, 0, 0] },
    ...(["tongueRoot", "tongueBody", "tongueBlade"] as const).map(
      (helper): IHumanTongueLaw.IMotion => ({
        field: "protrusion",
        direction: -1,
        helper,
        values: [0, 0, 0, -RETRACTION * LENGTH, 0, 0],
      }),
    ),
    ...([1, -1] as const).flatMap((direction): IHumanTongueLaw.IMotion[] => [
      // One row holds both turns of a joint, so its bend counts whole (`divideHumanTongue`).
      { field: "lateralProtrusion", direction, helper: "tongueRoot", values: [35.99, direction * SWING, 0, 42.78, 14, 0] },
      { field: "lateralProtrusion", direction, helper: "tongueBody", values: [-32.68, direction * SWING, 0, 0, 0, 0] },
      { field: "lateralProtrusion", direction, helper: "leftTongueBodyMargin", values: [3.05, -18.26, 17.23, 5.41, 4.85, -0.62] },
      { field: "lateralProtrusion", direction, helper: "tongueBlade", values: [0, direction * SWING, 0, 0, 0, 0] },
      { field: "lateralProtrusion", direction, helper: "tongueTip", values: [0, direction * SWING, 0, 0, 0, 0] },
      ...(["tongueBlade", "tongueTip"] as const).flatMap(
        (helper): IHumanTongueLaw.IMotion[] => [
          {
            field: "tipElevation",
            direction,
            helper,
            values: [-direction * TIP_ELEVATION, 0, 0, 0, 0, 0],
          },
          {
            field: "tipLateral",
            direction,
            helper,
            values: [0, direction * TIP_LATERAL, 0, 0, 0, 0],
          },
        ],
      ),
      ...(["tongueBody", "tongueBlade", "tongueTip"] as const).map(
        (helper): IHumanTongueLaw.IMotion => ({
          field: "roll",
          direction,
          helper,
          values: [0, 0, -direction * ROLL, 0, 0, 0],
        }),
      ),
      ...(["leftTongueBodyMargin", "leftTongueBladeMargin"] as const).map(
        (helper): IHumanTongueLaw.IMotion => ({
          field: "width",
          direction,
          helper,
          values: [0, 0, 0, 0, 0, -direction * WIDTH * LENGTH],
        }),
      ),
    ]),
    ...(["tongueRoot", "tongueBody", "tongueBlade"] as const).map(
      (helper, i): IHumanTongueLaw.IMotion => ({
        field: "press",
        direction: 1,
        helper,
        values: [PRESS[i]!, 0, 0, 0, 0, 0],
      }),
    ),
  ],
  channels: {
    tongueOut: [{ at: 1, pose: { protrusion: 1 } }],
    tongueTipUp: [{ at: 1, pose: { tipElevation: 1 } }],
    tongueTipLeft: [{ at: 1, pose: { tipLateral: 1 } }],
    tongueTipRight: [{ at: 1, pose: { tipLateral: -1 } }],
    tongueLickSweep: [
      { at: 0.2, pose: { lateralProtrusion: LICK } },
      { at: 0.5, pose: { protrusion: LICK, tipElevation: LICK } },
      { at: 0.8, pose: { lateralProtrusion: -LICK } },
      { at: 1, pose: {} },
    ],
  },
};
