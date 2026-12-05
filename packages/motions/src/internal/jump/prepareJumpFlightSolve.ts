import { AutoMovieEngineGravity } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import {
  AutoMovieMotionHumanRefusal,
} from "../../law/AutoMovieMotionHumanRefusal";
import type { IJumpFlightFlight } from "./IJumpFlightFlight";

/**
 * Solve the flight between the centre's take-off and touchdown places.
 * Parameter comT: The centre at take-off, world metres.
 * Parameter asked: The apex asked, metres; the default when absent.
 * Parameter l: The hip height, metres.
 * Parameter rise: The landing surface's height, metres, for the refusal's words.
 * Returns: The flight's reader, at the centre's touchdown place, world metres.
 * The reader refuses when the apex is not positive, or does not rise past
 * the landing's climb.
 */
export function prepareJumpFlightSolve(
  comT: IAutoMovieVector3,
  asked: number | undefined,
  l: number,
  rise: number,
): (comL: IAutoMovieVector3) => IJumpFlightFlight {
  const base: number = APEX_BASE * l;
  return (comL: IAutoMovieVector3): IJumpFlightFlight => {
    const length: number = Math.hypot(comL.x - comT.x, comL.z - comT.z);
    // A flight that lands higher must rise past the landing height first: the default apex clears it by the floor jump's own, and a given apex that does not reach it is refused.
    const climb: number = Math.max(0, comL.y - comT.y);
    const apex: number = asked ?? base + APEX_PER_LENGTH * length + climb;
    AutoMovieMotionHumanRefusal.Bound.above("apex", apex, 0, "m");
    if (apex <= climb)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "apex",
        value: apex,
        feasible: {
          kind: "range",
          minimum: climb,
          maximum: null,
          unit: "m",
          open: "minimum",
        },
        reason: `the landing lies ${rise.toFixed(3)} m up and the body's centre must rise ${climb.toFixed(3)} m to reach it, above the ${apex.toFixed(3)} m apex asked`,
        fix: "jump higher, or onto a lower surface",
      });
    const vy: number = Math.sqrt(2 * AutoMovieEngineGravity.STANDARD * apex);
    const T: number =
      (vy +
        Math.sqrt(
          Math.max(
            0,
            vy * vy - 2 * AutoMovieEngineGravity.STANDARD * (comL.y - comT.y),
          ),
        )) /
      AutoMovieEngineGravity.STANDARD;
    const launch: IAutoMovieVector3 = {
      x: (comL.x - comT.x) / T,
      y: vy,
      z: (comL.z - comT.z) / T,
    };
    return {
      apex,
      vy,
      T,
      launch,
      land: {
        x: launch.x,
        y: vy - AutoMovieEngineGravity.STANDARD * T,
        z: launch.z,
      },
    };
  };
}

/**
 * The default apex's part independent of the jump's length, hip heights
 * (provisional).
 */
const APEX_BASE: number = 0.06;

/**
 * The default apex's rise per metre of the jump's horizontal length, metres per
 * metre (provisional).
 */
const APEX_PER_LENGTH: number = 0.1;
