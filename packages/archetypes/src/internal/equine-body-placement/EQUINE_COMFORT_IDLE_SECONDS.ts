import type { EquineComfortIdleBounds } from "./EquineComfortIdleBounds";
import type { EquineComfortIdleKind } from "./EquineComfortIdleKind";

/** Each idle comfort act's length bounds, seconds: authored. */
export const EQUINE_COMFORT_IDLE_SECONDS: Readonly<
  Record<EquineComfortIdleKind, EquineComfortIdleBounds>
> = {
  rest: [8, 14],
  doze: [6, 10],
  swish: [1.5, 3],
  twitch: [0.5, 1],
  paw: [2, 3.5],
  stamp: [0.6, 0.9],
  shake: [1.5, 2.5],
  cowKick: [0.8, 1.2],
  yawn: [2.5, 4],
  flehmen: [3, 5],
};
