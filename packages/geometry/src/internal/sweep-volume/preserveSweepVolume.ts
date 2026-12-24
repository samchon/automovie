import type { IAutoMovieSweep } from "@automovie/interface";

import type { IAutoMoviePreserveSweepVolume } from "../../geometry/sweep/IAutoMoviePreserveSweepVolume";
import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import { evaluateTensionSpline } from "../tension-spline/evaluateTensionSpline";
import { fitTensionSpline } from "../tension-spline/fitTensionSpline";
import type { IPreparedJointScale } from "./IPreparedJointScale";
import type { ISettledSweepVolume } from "./ISettledSweepVolume";
import { momentSweepSections } from "./momentSweepSections";
import { prepareJointScale } from "./prepareJointScale";
import { readSweepVolumeScales } from "./readSweepVolumeScales";
import { settleVolumeFromUnitTrial } from "./settleVolumeFromUnitTrial";
import { sumSweepVolume } from "./sumSweepVolume";
import { writeSweepVolumeChanges } from "./writeSweepVolumeChanges";

/**
 * Bind an in-place scale writer to a sealed sweep rig.
 *
 * The writer returns the volume that it reaches over the volume at rest, exactly 1
 * where that is kept.
 */
export function preserveSweepVolume(
  props: IAutoMoviePreserveSweepVolume.IProps,
): () => number {
  const {
    surface,
    orientation,
    joints,
    scaleU,
    girth,
    scales,
    writeFrame,
  }: typeof props = props;
  const sweep: IAutoMovieSweep = surface.sweep;
  const moments: Float64Array = momentSweepSections(surface);
  const steps: number = moments.length / 3;
  const planes: Float64Array = new Float64Array(12 * (2 * steps + 1));
  const middles: Float64Array = new Float64Array(steps);
  // the rest volume, from the same moments with the rest planes and scale, as `measureSweepVolume` sums it
  for (let j: number = 0; j <= 2 * steps; ++j)
    writeFrame(surface.frame(j / (2 * steps)), planes, 12 * j);
  for (let i: number = 0; i < steps; ++i)
    middles[i] = surface.scale((i + 0.5) / steps);
  const changes: Float64Array = new Float64Array(moments.length);
  writeSweepVolumeChanges(planes, changes);
  const target: number = sumSweepVolume(moments, middles, changes);
  const { knots, scaleAtKnot }: IPreparedJointScale = prepareJointScale(
    sweep,
    joints,
  );
  const values: Float64Array = new Float64Array(knots.length);
  const curvature: Float64Array = new Float64Array(knots.length);
  const work: Float64Array = new Float64Array(7 * knots.length);
  const settled: Float64Array = new Float64Array(scaleU.length);
  let tension: number = 0;
  function profile(factor: number): void {
    for (let k: number = 0; k < knots.length; ++k)
      values[k] = scaleAtKnot(k, factor);
    tension = fitTensionSpline(
      knots,
      values,
      knots.length,
      0,
      curvature,
      work,
    );
  }
  function at(u: number): number {
    return evaluateTensionSpline(
      knots,
      values,
      curvature,
      knots.length,
      0,
      tension,
      u,
    );
  }
  function volume(factor: number): number {
    profile(factor);
    readSweepVolumeScales(at, middles);
    return sumSweepVolume(moments, middles, changes);
  }
  profile(1);
  const unitScales: Float64Array = new Float64Array(steps);
  readSweepVolumeScales(at, unitScales);
  return (): number => {
    for (let j: number = 0; j <= 2 * steps; ++j)
      orientation.frame(j / (2 * steps), planes, 12 * j);
    writeSweepVolumeChanges(planes, changes);
    // The search leaves its final trial's spline in the fit buffers.
    const unitVolume: number = sumSweepVolume(moments, unitScales, changes);
    const found: ISettledSweepVolume = settleVolumeFromUnitTrial(
      target,
      unitVolume,
      volume,
    );
    for (let k: number = 0; k < scaleU.length; ++k) {
      const value: number = at(scaleU[k]!) * girth[k]!;
      if (value <= 0 || overflowsBinary64(value))
        throw new Error("posed sweep scale is not positive or overflows");
      settled[k] = value;
    }
    scales.set(settled);
    return found.kept ? 1 : found.volume / target;
  };
}
