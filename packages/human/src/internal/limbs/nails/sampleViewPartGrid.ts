import { AutoMovieGeometryLoftViewSource } from "@automovie/geometry";
import type {
  IAutoMovieLoftSectionFrame,
  IAutoMovieLoftViewSource,
  IAutoMovieViewAxis,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { prepareHumanNailRing } from "./prepareHumanNailRing";

/**
 * Sample a uniform `rows x phaseSamples` distal digit skin grid directly from
 * an unrelieved `IAutoMovieViewPart` via `AutoMovieGeometryLoftViewSource.create`
 * and `part.axis`, bypassing `AutoMovieGeometryViewLoft.create` B-spline fitting
 * completely while matching `AutoMovieGeometryLoftPoint.sampler` to machine
 * precision (`<= 1e-12`).
 *
 * Returns `null` when the part has reliefs, lacks an analytic axis, does not
 * produce a direct view source, or encounters any un-admitted station/phase so
 * the caller can fall back cleanly to `AutoMovieGeometryViewLoft.create`.
 */
export function sampleViewPartGrid(
  part: IAutoMovieViewPart,
  first: number,
  end: number,
  rows: number,
  pitch: number,
  phaseSamples: number,
  hasTopTip: boolean,
): Float64Array | null {
  if (
    part.axis === undefined ||
    (part.reliefs !== undefined && part.reliefs.length > 0)
  )
    return null;

  const viewSourceRes: IAutoMovieLoftViewSource.IResult | null =
    AutoMovieGeometryLoftViewSource.create(part);
  if (viewSourceRes === null || !viewSourceRes.success) return null;
  const viewSource: IAutoMovieLoftViewSource.ISource = viewSourceRes.value;
  const axis: IAutoMovieViewAxis.IAxis = part.axis;

  const twoPi: number = 2 * Math.PI;
  const phaseAngles: Float64Array = new Float64Array(phaseSamples);
  for (let j: number = 0; j < phaseSamples; ++j)
    phaseAngles[j] = (twoPi * j) / phaseSamples;
  const net: Float64Array = new Float64Array(rows * phaseSamples * 3);

  const write: (
    row: number,
    station: number,
    frame: IAutoMovieLoftSectionFrame,
  ) => boolean = prepareHumanNailRing(viewSource, phaseAngles, net);
  for (let i: number = 0; i < rows; ++i) {
    const station: number = i === rows - 1 ? end : first + pitch * i;
    const frame: IAutoMovieLoftSectionFrame = axis.at(station);
    // At a closed distal tip pole, all four guide extents vanish identically
    // (`g(0) = 0`), collapsing every phase on the cap pole to `axis.at(end).origin`.
    if (hasTopTip && i === rows - 1) {
      const [ox, oy, oz] = frame.origin;
      const rowBase: number = i * phaseSamples;
      for (let j: number = 0; j < phaseSamples; ++j) {
        const off: number = (rowBase + j) * 3;
        net[off] = ox;
        net[off + 1] = oy;
        net[off + 2] = oz;
      }
      continue;
    }

    if (!write(i, station, frame)) return null;
  }
  return net;
}
