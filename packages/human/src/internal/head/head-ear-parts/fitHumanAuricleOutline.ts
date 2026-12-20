import { AutoMovieGeometryViewCurves } from "@automovie/geometry";
import type {
  IAutoMovieHumanHeadEarFrame,
  IAutoMovieHumanHeadLayout,
  IAutoMovieViewOutline,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanHeadMassPartSectionAt } from "../head-mass-part/humanHeadMassPartSectionAt";
import { prepareHumanAuricleCuts } from "./prepareHumanAuricleCuts";
import { prepareHumanAuricleSeat } from "./prepareHumanAuricleSeat";

/**
 * The measured sa-sba chord connects the vertical supports in space.
 * Fit the projected semi-axis before allocating the spline nets. Start
 * with the flat estimate and use the secant of successive measurements.
 */
export function fitHumanAuricleOutline(
  f: IAutoMovieHumanHeadEarFrame.IFrame,
  plan: IAutoMovieHumanHeadLayout,
  mass: IAutoMovieViewPart,
  count: number,
) {
  // The scalp is immutable throughout this fit. Only the stations
  // change as the projected semi-axis moves.
  const curves = AutoMovieGeometryViewCurves.create(mass);
  const fullness = new Map<IAutoMovieViewPart.IOutline, IAutoMovieViewOutline.IOutline>();
  const sectionAt = (part: IAutoMovieViewPart, y: number) =>
    humanHeadMassPartSectionAt(part, y, curves, fullness);
  let major = f.length / 2;
  let previous = 0;
  let residual = -f.length;
  for (let step = 0; step < 16; ++step) {
    const cuts = prepareHumanAuricleCuts(f, major);
    const seat = prepareHumanAuricleSeat(f, plan, mass, cuts, count, sectionAt);
    const error = seat.length - f.length;
    if (Math.abs(error) <= 1e-9) return { cuts, seat };
    const next = major - error * (major - previous) / (error - residual);
    if (!(Number.isFinite(next) && next > 0 && next !== major)) break;
    previous = major;
    residual = error;
    major = next;
  }
  throw new Error("The tilted auricle cannot attain its measured length");
}
