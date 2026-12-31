import type {
  AutoMovieVector3Tuple,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieViewAxis } from "../../geometry/loft/IAutoMovieViewAxis";
import type { IAutoMovieViewAxisJet } from "../../geometry/loft/IAutoMovieViewAxisJet";
import { weldDistance } from "../mesh-topology/weldDistance";
import { dot, length } from "../vectors/vector3";
import type { ISectionRates } from "./ISectionRates";
import { planeOfSection } from "./planeOfSection";

/**
 * Read the section plane at the first or the last station in metres with its first derivatives.
 *
 * The derivatives follow the station where they are finite. At the pole of an outline that leads
 * its origin they follow the distance that the section plane advances, because the way of the
 * axis has a direction there although its speed over the station is infinite.
 *
 * Returns null where neither exists, as where the origin runs within the section plane at a pole.
 */
export function readSectionRates(
  axis: IAutoMovieViewAxis.IAxis,
  station: number,
  end: "first" | "last",
): ISectionRates | null {
  const at: number = 1000 * station;
  const jet: IAutoMovieViewAxisJet.IJet | null = axis.jet?.(at) ?? null;
  const rates: ISectionRates | null = jet && ratesOf(jet, 1, 1);
  if (rates !== null) return rates;

  // The root of the distance from a pole passes it at a finite speed. It rises with the station
  // at both ends, because below a top pole it is negative.
  const pole: IAutoMovieViewAxisJet.IJet | null =
    axis.jet?.(at, { type: "root", pole: at, end: end === "first" ? "bottom" : "top" }) ?? null;
  if (pole === null) return null;
  const way: IAutoMovieVector3 = vectorOf(pole.first.origin);
  const advance: number = Math.abs(dot(way, planeOfSection(pole.value).normal));
  if (advance <= weldDistance(length(way))) return null;
  return ratesOf(pole, advance, 0);
}

/** Tell the derivatives of a frame for each `unit` of their coordinate, or null beyond binary64. */
function ratesOf(
  { value, first }: IAutoMovieViewAxisJet.IJet,
  unit: number,
  station: ISectionRates["station"],
): ISectionRates | null {
  // Millimetres for each millimetre are metres for each metre.
  const origin: IAutoMovieVector3 = vectorOf(first.origin, unit);
  const x: IAutoMovieVector3 = vectorOf(first.u, unit, 1000);
  const y: IAutoMovieVector3 = vectorOf(first.v, unit, 1000);
  // An axis that turns within a very short way can exceed binary64 for a whole metre.
  if ([x, y].some((rate) => [rate.x, rate.y, rate.z].some((value) => Math.abs(value) === Infinity)))
    return null;
  return { frame: planeOfSection(value), origin, x, y, station };
}

function vectorOf(
  [x, y, z]: Readonly<AutoMovieVector3Tuple>,
  unit: number = 1,
  scale: number = 1,
): IAutoMovieVector3 {
  return { x: (scale * x) / unit, y: (scale * y) / unit, z: (scale * z) / unit };
}
