import { HUMAN_TONGUE_HM08 } from "./HUMAN_TONGUE_HM08";
import type { IHumanTongueLaw } from "./IHumanTongueLaw";

/** Length share that each chain joint slides back by at `protrusion` -1. */
const RETRACTION: number = 0.05;

/** Turn of the blade and of the tip up or down at `tipElevation` 1 or -1, degrees. */
const TIP_ELEVATION: number = 22;

/** Turn of the blade and of the tip toward a side at `tipLateral` 1, degrees. */
const TIP_LATERAL: number = 20;

/** Twist of the body, the blade and the tip at `roll` 1, degrees. */
const ROLL: number = 25;

/** Length share that each margin moves sideways by at `width` 1. */
const WIDTH: number = 0.1;

/** Flexion of the root, the body and the blade at `press` 1, degrees. */
const PRESS: readonly [root: number, body: number, blade: number] = [
  -15, 5, 10,
];

/**
 * The way of a joint that the two sideways units do not share. Both lift the
 * blade and the tip by 32 degrees alike, which `tipElevation` and `curl` state
 * on their own.
 */
const aside = (row: IHumanTongueLaw.IMotion): IHumanTongueLaw.IMotion => {
  if (row.field !== "lateral") return row;
  const other: IHumanTongueLaw.IMotion = HUMAN_TONGUE_HM08.motions.find(
    ({ field, helper, direction }) => field === row.field && helper === row.helper && direction !== row.direction,
  )!;
  const [flexion, abduction, twist, x, y, z] = row.values;
  const [f, a, t, i, j, k] = other.values;
  return {
    ...row,
    values: [
      (flexion - f) / 2,
      (abduction - a) / 2,
      (twist - t) / 2,
      (x - i) / 2,
      (y - j) / 2,
      (z - k) / 2,
    ],
  };
};

/**
 * The tongue's rig: the measured joints and pose units with the fields that no
 * unit answers.
 *
 * Measured: `protrusion` 1, `height`, `lateral` (`aside`) and `curl`.
 * The channel `tongueOut` is the measured unit of the same name.
 *
 * ESTIMATE, each angle or slide at full weight:
 * - `tipElevation` turns the blade and the tip by `TIP_ELEVATION` each, half the
 *   mean of the four angles of the two `curl` units. Bounds: 0 and 43, that mean,
 *   which is a curl.
 * - `protrusion` -1 slides the root, the body and the blade back by
 *   `RETRACTION` lengths each. Bounds: 0 and 0.1, which draws the tip back
 *   by 0.3 of the length.
 * - `tipLateral` turns the blade and the tip by `TIP_LATERAL` each. Bounds:
 *   0 and 45, a quarter turn of the tip.
 * - `roll` twists three joints by `ROLL` each. Bounds: 0 and 30, a quarter turn
 *   of the tip.
 * - `width` moves the margins by `WIDTH` lengths. Bounds: 0 and 0.2, where a
 *   narrowed tongue keeps about a third of its width.
 * - `press` lifts the root and turns the body and the blade back by the same
 *   sum, so the blade stays level against the palate. Bounds: a lift of 0 and
 *   of the `height` unit's 25 degrees.
 */
export const HUMAN_TONGUE_LAW: IHumanTongueLaw = {
  ...HUMAN_TONGUE_HM08,
  motions: [
    ...HUMAN_TONGUE_HM08.motions.map(aside),
    ...(["tongueRoot", "tongueBody", "tongueBlade"] as const).map(
      (helper): IHumanTongueLaw.IMotion => ({
        field: "protrusion",
        direction: -1,
        helper,
        values: [0, 0, 0, -RETRACTION * HUMAN_TONGUE_HM08.length, 0, 0],
      }),
    ),
    ...([1, -1] as const).flatMap((direction): IHumanTongueLaw.IMotion[] => [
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
          values: [0, 0, 0, 0, 0, -direction * WIDTH * HUMAN_TONGUE_HM08.length],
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
    tongueOut: { protrusion: 1 },
    tongueTipUp: { tipElevation: 1 },
    tongueTipLeft: { tipLateral: 1 },
    tongueTipRight: { tipLateral: -1 },
  },
};
