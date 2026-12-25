import type { IAutoMoviePreserveSweepVolume } from "../../geometry/sweep/IAutoMoviePreserveSweepVolume";
import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import { evaluateMonotoneCubic } from "../monotone-cubic/evaluateMonotoneCubic";
import { writeMonotoneSlopes } from "../monotone-cubic/writeMonotoneSlopes";
import type { IPreparedJointScale } from "./IPreparedJointScale";
import type { ISettledSweepVolume } from "./ISettledSweepVolume";
import { prepareJointScale } from "./prepareJointScale";
import { prepareSweepVolumeGrid } from "./prepareSweepVolumeGrid";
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
    deviation,
  }: typeof props = props;
  // Every pose is summed on the grid that measured the sweep at rest.
  const { steps, moments, volume: target } = prepareSweepVolumeGrid(
    surface,
    deviation,
  );
  const planes: Float64Array = new Float64Array(12 * (2 * steps + 1));
  const middles: Float64Array = new Float64Array(steps);
  const changes: Float64Array = new Float64Array(moments.length);
  const { knots, scaleAtKnot }: IPreparedJointScale = prepareJointScale(
    surface.sweep,
    joints,
  );
  const values: Float64Array = new Float64Array(knots.length);
  const slopes: Float64Array = new Float64Array(knots.length);
  const settled: Float64Array = new Float64Array(scaleU.length);
  function profile(factor: number): void {
    for (let k: number = 0; k < knots.length; ++k)
      values[k] = scaleAtKnot(k, factor);
    writeMonotoneSlopes(knots, values, knots.length, 0, slopes);
  }
  function at(u: number): number {
    return evaluateMonotoneCubic(knots, values, slopes, knots.length, 0, u);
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
    // The search leaves the curve of its final trial in the buffers.
    const unitVolume: number = sumSweepVolume(moments, unitScales, changes);
    const found: ISettledSweepVolume = settleVolumeFromUnitTrial(
      target,
      unitVolume,
      volume,
      deviation,
    );
    for (let k: number = 0; k < scaleU.length; ++k) {
      const value: number = at(scaleU[k]!) * girth[k]!;
      if (!Number.isFinite(value) || value <= 0 || overflowsBinary64(value))
        throw new Error("posed sweep scale is not positive or overflows");
      settled[k] = value;
    }
    scales.set(settled);
    return found.kept ? 1 : found.volume / target;
  };
}
