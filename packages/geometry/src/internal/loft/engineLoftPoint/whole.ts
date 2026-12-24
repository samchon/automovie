import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieGeometrySplineCurve } from "../../../geometry/curve/AutoMovieGeometrySplineCurve";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieLoftSectionNative } from "../../../geometry/loft/IAutoMovieLoftSectionNative";
import * as AutoMovieGeometryLoftChainSamplingOperations from "../../../operations/AutoMovieGeometryLoftChainSamplingOperations";
import * as AutoMovieGeometryLoftReliefComposeOperations from "../../../operations/AutoMovieGeometryLoftReliefComposeOperations";
import * as AutoMovieGeometrySurfaceFrameOperations from "../../../operations/AutoMovieGeometrySurfaceFrameOperations";
import { point as capPoint } from "../engineLoftCapRead/point";
import { point as sectionPoint } from "../engineLoftSection/point";

const normal = AutoMovieGeometrySurfaceFrameOperations.normal;
const place = AutoMovieGeometrySurfaceFrameOperations.place;
const prepareReliefPointStation = AutoMovieGeometryLoftReliefComposeOperations.prepareReliefPointStation;
const admitLayerStation = AutoMovieGeometryLoftChainSamplingOperations.admitLayerStation;
const locateLayerBracket = AutoMovieGeometryLoftChainSamplingOperations.locateLayerBracket;
const readLoftChainCoefficients = AutoMovieGeometryLoftChainSamplingOperations.readLoftChainCoefficients;
const readLoftChainFrame = AutoMovieGeometryLoftChainSamplingOperations.readLoftChainFrame;
const readLoftChainLift = AutoMovieGeometryLoftChainSamplingOperations.readLoftChainLift;
const readLoftChainSection = AutoMovieGeometryLoftChainSamplingOperations.readLoftChainSection;

/** Sampler that combines the section and lift rows whole, once. */
export function whole(
  chain: IAutoMovieLoftChain,
  s: number,
  phaseWeights?: Map<number, number[]>,
): IAutoMovieResult<IAutoMovieLoftSectionNative.Reader<AutoMovieVector3Tuple>, IAutoMovieGeometryError, null> {
  const cap: ReturnType<typeof capPoint> = capPoint(chain, s);
  if (!cap.success) return cap;
  const capRead: IAutoMovieLoftSectionNative.Reader<AutoMovieVector3Tuple> | null =
    cap.value;
  if (capRead !== null) return { ...cap, value: capRead };
  const admitted: ReturnType<typeof admitLayerStation> = admitLayerStation(
    chain,
    s,
  );
  if (!admitted.success) return admitted;
  const bracket = locateLayerBracket(chain.layers, s);
  const source: ReturnType<typeof sectionPoint> = sectionPoint(
    chain,
    s,
    bracket,
  );
  if (!source.success) return source;
  const c: number[] | null =
    source.value === null ? readLoftChainCoefficients(chain, s, bracket) : null;
  const frame = readLoftChainFrame(chain, s, bracket);
  if (!frame.success) return frame;
  const f = frame.value;

  // A lifted section leaves its plane along the frame normal by the
  // spline of its lift values, evaluated as the x block of a section
  // whose z block repeats it.
  const l: number[] | null = readLoftChainLift(chain, s, bracket);
  const lifted: number[] | null = l === null ? null : [...l, ...l];
  const n: [number, number, number] | null = lifted === null ? null : normal(f);
  const applyRelief: ReturnType<typeof prepareReliefPointStation> =
    prepareReliefPointStation(chain.reliefs ?? [], s, false, phaseWeights);

  return { ...source, value(
    t: number,
  ): IAutoMovieResult<AutoMovieVector3Tuple, IAutoMovieGeometryError, null> {
    const at = source.value?.(t);
    if (at?.success === false) return at;
    const p: readonly number[] =
      at === undefined ? readLoftChainSection(chain, c!, t) : at.value;
    const q: [number, number, number] = place(f, p[0]!, p[1]!);
    if (lifted !== null) {
      const h: number = AutoMovieGeometrySplineCurve.evaluate(
        lifted,
        chain.order,
        t,
      )[0];
      q[0] += h * n![0];
      q[1] += h * n![1];
      q[2] += h * n![2];
    }
    if (applyRelief === null) return { success: true, value: q };
    const relieved: ReturnType<typeof applyRelief> = applyRelief(q, t);
    return relieved.success ? { ...relieved, value: q } : relieved;
  } };
}
