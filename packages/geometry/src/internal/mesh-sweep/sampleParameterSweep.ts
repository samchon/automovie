import type { IAutoMovieSweepSurface } from "@automovie/interface";

import type { IAutoMovieSampleParameterSweep } from "../../geometry/sweep/IAutoMovieSampleParameterSweep";
import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import { averageParameterSweepPoints } from "./averageParameterSweepPoints";
import { parameterSweepTentWeights } from "./parameterSweepTentWeights";

/** Bind a fixed-cell writer for parameter-corresponding sweep sections. */
export function sampleParameterSweep(
  props: IAutoMovieSampleParameterSweep.IProps,
): (out: Float64Array, offset: number) => void {
  const us: Array<[number, number]> = parameterSweepTentWeights(
    props.cell[0],
    props.cell[1],
  );
  const vs: Array<[number, number]> = parameterSweepTentWeights(
    props.cell[2],
    props.cell[3],
  );
  const slots: Int32Array = new Int32Array(us.length);
  const xs: Float64Array = new Float64Array(us.length);
  const ys: Float64Array = new Float64Array(us.length);
  const weights: Float64Array = new Float64Array(us.length);
  const vx: Float64Array = new Float64Array(vs.length);
  const vy: Float64Array = new Float64Array(vs.length);
  const parameters: number[] = vs.map(
    ([dv]: [number, number]): number => props.v + dv,
  );
  const vw: Float64Array = Float64Array.from(
    vs,
    (entry: [number, number]): number => entry[1],
  );
  const mean: Float64Array = new Float64Array(2);
  for (let k: number = 0; k < us.length; k++) {
    const at: number = Math.min(1, Math.max(0, props.u + us[k]![0]));
    slots[k] = props.scale(at);
    weights[k] = us[k]![1];
    for (let j: number = 0; j < vs.length; j++) {
      const point: ReturnType<IAutoMovieSweepSurface["shape"]> =
        props.surface.shape(at, parameters[j]!);
      vx[j] = point.x;
      vy[j] = point.y;
    }
    averageParameterSweepPoints(vx, vy, vw, mean);
    xs[k] = mean[0]!;
    ys[k] = mean[1]!;
  }
  const sx: Float64Array = new Float64Array(us.length);
  const sy: Float64Array = new Float64Array(us.length);
  return (out: Float64Array, offset: number): void => {
    for (let k: number = 0; k < slots.length; k++) {
      const scale: number = props.readScale(slots[k]!);
      const x: number = xs[k]! * scale,
        y: number = ys[k]! * scale;
      if (
        scale <= 0 ||
        ((xs[k] !== 0 || ys[k] !== 0) && x === 0 && y === 0) ||
        overflowsBinary64(x) ||
        overflowsBinary64(y)
      )
        throw new Error("scaled parameter sweep sample is not representable");
      sx[k] = x;
      sy[k] = y;
    }
    averageParameterSweepPoints(sx, sy, weights, mean);
    const frame: Float64Array = props.frames();
    const at: number = props.frame;
    const x: number =
      frame[at]! + (frame[at + 3]! * mean[0]! + frame[at + 6]! * mean[1]!);
    const y: number =
      frame[at + 1]! +
      (frame[at + 4]! * mean[0]! + frame[at + 7]! * mean[1]!);
    const z: number =
      frame[at + 2]! +
      (frame[at + 5]! * mean[0]! + frame[at + 8]! * mean[1]!);
    out[offset] = x;
    out[offset + 1] = y;
    out[offset + 2] = z;
  };
}
