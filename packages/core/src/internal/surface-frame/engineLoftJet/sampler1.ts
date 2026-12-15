import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionJet,
  IAutoMovieLoftSectionNative,
  IAutoMovieLoftSurfaceJet,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
  IAutoMovieStationHermite,
  IAutoMovieViewAxisJet,
} from "@automovie/interface";

import { AutoMovieCoreLoftCapSource } from "../../../geometry/AutoMovieCoreLoftCapSource";
import { AutoMovieCoreSolidVector } from "../../../geometry/AutoMovieCoreSolidVector";
import { AutoMovieCoreSplineCurve } from "../../../geometry/AutoMovieCoreSplineCurve";
import { AutoMovieCoreStationHermite } from "../../../geometry/AutoMovieCoreStationHermite";
import { refuseGeometry } from "../../geometry-result/refuseGeometry";
import { jet as readCapJet } from "../../loft/engineLoftCapRead/jet";
import { controls } from "../../loft/engineLoftCoefficientSource/controls";
import { weights as readCoefficientWeights } from "../../loft/engineLoftCoefficientSource/weights";
import { prepareReliefJet1Station } from "../../loft/engineLoftReliefCompose/prepareReliefJet1Station";
import { jet as prepareSectionJet } from "../../loft/engineLoftSection/jet";
import { admitLayerStation } from "../../loft/loftChainSampling/admitLayerStation";
import { readLoftChainLayerBracket } from "../../loft/loftChainSampling/readLoftChainLayerBracket";
import { loftWorldJet1 } from "../../view-loft-inputs/loftWorldJet1";
import { actual as readActualFrame } from "../engineLoftFrameSource/actual";
import type { ISurfaceJet1 } from "./ISurfaceJet1";
import { liftFits } from "./liftFits";
import { sampler } from "./sampler";

/**
 * Prepare a first-order station-scoped jet reader `(p, s, t)` for a
 * jet-carrying chain at station `s`, matching `sampler(chain, s)` bitwise on
 * `(p, s, t)` while skipping unused second-order derivatives.
 */
export function sampler1(
  chain: IAutoMovieLoftChain,
  s: number,
): IAutoMovieResult<
  (t: number) => IAutoMovieResult<ISurfaceJet1, IAutoMovieGeometryError, null>,
  IAutoMovieGeometryError,
  null
> {
  const [first, last]: ReturnType<typeof AutoMovieCoreLoftCapSource.bounds> =
    AutoMovieCoreLoftCapSource.bounds(chain);
  if (s < first || s > last)
    return refuseGeometry(
      "surface",
      `The requested jet is outside the loft's owned original domain.`,
      {
        path: "$input.s",
        value: s,
      },
    );
  if (chain.solid !== undefined) {
    const surface: IAutoMovieSolidSurface = chain.solid.surface;
    return {
      success: true,
      value(
        t: number,
      ): IAutoMovieResult<ISurfaceJet1, IAutoMovieGeometryError, null> {
        const result: ReturnType<IAutoMovieSolidSurface["jet"]> = surface.jet(
          s,
          t,
        );
        if (!result.success) return result;
        const j: IAutoMovieSolidSurface.IJet = result.value;
        return {
          ...result,
          value: { p: j.p, s: j.u, t: j.v },
        };
      },
    };
  }
  const cap: ReturnType<typeof readCapJet> = readCapJet(chain, s);
  if (!cap.success) return cap;
  if (cap.value !== null) {
    const full: ReturnType<typeof sampler> = sampler(chain, s);
    if (!full.success) return full;
    const readFull: (
      t: number,
    ) => IAutoMovieResult<
      IAutoMovieLoftSurfaceJet,
      IAutoMovieGeometryError,
      null
    > = full.value;
    return {
      ...full,
      value(
        t: number,
      ): IAutoMovieResult<ISurfaceJet1, IAutoMovieGeometryError, null> {
        const result: ReturnType<typeof readFull> = readFull(t);
        if (!result.success) return result;
        const q: IAutoMovieLoftSurfaceJet = result.value;
        return { ...result, value: { p: q.p, s: q.s, t: q.t } };
      },
    };
  }
  const admitted: ReturnType<typeof admitLayerStation> = admitLayerStation(
    chain,
    s,
  );
  if (!admitted.success) return admitted;
  const [lo, hi]: ReturnType<typeof readLoftChainLayerBracket> =
    readLoftChainLayerBracket(chain, s);
  const a: IAutoMovieLoftChain.ILayer = chain.layers[lo]!;
  const b: IAutoMovieLoftChain.ILayer = chain.layers[hi]!;
  const H: number = b.y - a.y;
  const u: number = Math.min(1, Math.max(0, (s - a.y) / H));
  const prepared: ReturnType<typeof prepareSectionJet> = prepareSectionJet(
    chain,
    s,
  );
  if (!prepared.success) return prepared;
  const native: IAutoMovieLoftSectionNative.Reader<IAutoMovieLoftSectionJet> | null =
    prepared.value;
  const w0: number[] = AutoMovieCoreStationHermite.weights(u, H, 0, true);
  const w1: number[] = AutoMovieCoreStationHermite.weights(u, H, 1, true);

  const source: ReturnType<typeof controls> =
    native === null ? controls(chain, s) : null;
  const cw0: number[] =
    native !== null
      ? []
      : source === null
        ? w0
        : readCoefficientWeights(source, 0);
  const cw1: number[] =
    native !== null
      ? []
      : source === null
        ? w1
        : readCoefficientWeights(source, 1);
  const ca: IAutoMovieStationHermite.IEnd = source?.a ?? {
    value: a.coefficients,
    slope: a.slopes,
    curvature: a.curvatures!,
  };
  const cb: IAutoMovieStationHermite.IEnd = source?.b ?? {
    value: b.coefficients,
    slope: b.slopes,
    curvature: b.curvatures!,
  };
  const n: number = chain.order;
  const lazy: boolean =
    native === null &&
    chain.basis === "spline" &&
    n > 0 &&
    a.coefficients.length === 2 * n &&
    b.coefficients.length === 2 * n &&
    liftFits(a, n) &&
    liftFits(b, n);
  const c0: number[] =
    native !== null
      ? []
      : lazy
        ? new Array<number>(2 * n)
        : AutoMovieCoreStationHermite.combine(ca, cb, cw0);
  const c1: number[] =
    native !== null
      ? []
      : lazy
        ? new Array<number>(2 * n)
        : AutoMovieCoreStationHermite.combine(ca, cb, cw1);

  const frame: ReturnType<typeof readActualFrame> = readActualFrame(a, b, s);
  if (!frame.success)
    return prepared.warnings === undefined
      ? frame
      : {
          ...frame,
          warnings: [...prepared.warnings, ...(frame.warnings ?? [])],
        };
  const actual: typeof frame.value = frame.value;
  let f0: number[];
  let f1: number[];
  if (actual !== null) {
    const v0: IAutoMovieViewAxisJet.IJet["value"] = actual.value;
    const v1: IAutoMovieViewAxisJet.IJet["value"] = actual.first;
    f0 = [...v0.origin, ...v0.u, ...v0.v];
    f1 = [...v1.origin, ...v1.u, ...v1.v];
  } else {
    const fa: IAutoMovieStationHermite.IEnd =
      AutoMovieCoreStationHermite.frameEnd(a);
    const fb: IAutoMovieStationHermite.IEnd =
      AutoMovieCoreStationHermite.frameEnd(b);
    f0 = AutoMovieCoreStationHermite.combine(fa, fb, w0);
    f1 = AutoMovieCoreStationHermite.combine(fa, fb, w1);
  }
  const filled: Uint8Array | undefined = lazy ? new Uint8Array(n) : undefined;
  let liftEa: IAutoMovieStationHermite.IEnd | undefined;
  let liftEb: IAutoMovieStationHermite.IEnd | undefined;
  let liftW0: number[] | undefined;
  let liftW1: number[] | undefined;
  let liftC0: number[] | undefined;
  let liftC1: number[] | undefined;
  let liftDir0: AutoMovieVector3Tuple | undefined;
  let liftDir1: AutoMovieVector3Tuple | undefined;
  if (a.lift !== undefined || b.lift !== undefined) {
    const zero: number[] = new Array<number>(n).fill(0);
    const quintic: boolean =
      a.liftCurvatures !== undefined && b.liftCurvatures !== undefined;
    liftEa = {
      value: a.lift ?? zero,
      slope: a.liftSlopes ?? zero,
      ...(quintic ? { curvature: a.liftCurvatures! } : {}),
    };
    liftEb = {
      value: b.lift ?? zero,
      slope: b.liftSlopes ?? zero,
      ...(quintic ? { curvature: b.liftCurvatures! } : {}),
    };
    liftW0 = AutoMovieCoreStationHermite.weights(u, H, 0, quintic);
    liftW1 = AutoMovieCoreStationHermite.weights(u, H, 1, quintic);
    if (lazy) {
      liftC0 = new Array<number>(2 * n);
      liftC1 = new Array<number>(2 * n);
    } else {
      const r0: number[] = AutoMovieCoreStationHermite.combine(
        liftEa,
        liftEb,
        liftW0,
      );
      const r1: number[] = AutoMovieCoreStationHermite.combine(
        liftEa,
        liftEb,
        liftW1,
      );
      liftC0 = [...r0, ...r0];
      liftC1 = [...r1, ...r1];
    }
    const U0: AutoMovieVector3Tuple = [f0[3]!, f0[4]!, f0[5]!];
    const U1: AutoMovieVector3Tuple = [f1[3]!, f1[4]!, f1[5]!];
    const W0: AutoMovieVector3Tuple = [f0[6]!, f0[7]!, f0[8]!];
    const W1: AutoMovieVector3Tuple = [f1[6]!, f1[7]!, f1[8]!];
    liftDir0 = AutoMovieCoreSolidVector.cross(W0, U0);
    liftDir1 = AutoMovieCoreSolidVector.sum(
      AutoMovieCoreSolidVector.cross(W1, U0),
      AutoMovieCoreSolidVector.cross(W0, U1),
    );
  }
  const applyRelief: ReturnType<typeof prepareReliefJet1Station> =
    prepareReliefJet1Station(chain.reliefs ?? [], s);
  const preparedWarnings: readonly IAutoMovieGeometryError[] | undefined =
    frame.warnings === undefined
      ? prepared.warnings
      : [...(prepared.warnings ?? []), ...frame.warnings];

  return {
    success: true,
    value(
      t: number,
    ): IAutoMovieResult<ISurfaceJet1, IAutoMovieGeometryError, null> {
      if (filled !== undefined) {
        const uPhase: number = ((((t / (2 * Math.PI)) % 1) + 1) % 1) * n;
        const idx: number = Math.min(n - 1, Math.floor(uPhase));
        for (let offset: number = -1; offset <= 2; offset++) {
          const j: number = (idx + offset + n) % n;
          if (filled[j] === 1) continue;
          c0[j] = AutoMovieCoreStationHermite.component(ca, cb, cw0, j);
          c0[n + j] = AutoMovieCoreStationHermite.component(ca, cb, cw0, n + j);
          c1[j] = AutoMovieCoreStationHermite.component(ca, cb, cw1, j);
          c1[n + j] = AutoMovieCoreStationHermite.component(ca, cb, cw1, n + j);
          if (
            liftEa !== undefined &&
            liftEb !== undefined &&
            liftW0 !== undefined &&
            liftW1 !== undefined &&
            liftC0 !== undefined &&
            liftC1 !== undefined
          ) {
            const v0: number = AutoMovieCoreStationHermite.component(
              liftEa,
              liftEb,
              liftW0,
              j,
            );
            liftC0[j] = v0;
            liftC0[n + j] = v0;
            const v1: number = AutoMovieCoreStationHermite.component(
              liftEa,
              liftEb,
              liftW1,
              j,
            );
            liftC1[j] = v1;
            liftC1[n + j] = v1;
          }
          filled[j] = 1;
        }
      }
      let localP: readonly [number, number];
      let localS: readonly [number, number];
      let localT: readonly [number, number];
      let sourceWarnings: readonly IAutoMovieGeometryError[] | undefined;
      if (native !== null) {
        const sourceRead: ReturnType<typeof native> = native(t);
        if (!sourceRead.success)
          return preparedWarnings === undefined
            ? sourceRead
            : {
                ...sourceRead,
                warnings: [
                  ...preparedWarnings,
                  ...(sourceRead.warnings ?? []),
                ],
              };
        sourceWarnings = sourceRead.warnings;
        localP = sourceRead.value.p;
        localS = sourceRead.value.s;
        localT = sourceRead.value.t;
      } else {
        const q0: [number, number, number, number] =
          AutoMovieCoreSplineCurve.evaluate(c0, n, t);
        const q1: [number, number, number, number] =
          AutoMovieCoreSplineCurve.evaluate(c1, n, t);
        localP = [q0[0], q0[1]];
        localS = [q1[0], q1[1]];
        localT = [q0[2], q0[3]];
      }
      const jet: ISurfaceJet1 = loftWorldJet1(localP, localS, localT, f0, f1);
      if (
        liftC0 !== undefined &&
        liftC1 !== undefined &&
        liftDir0 !== undefined &&
        liftDir1 !== undefined
      ) {
        const h0: [number, number, number, number] =
          AutoMovieCoreSplineCurve.evaluate(liftC0, n, t);
        const h1: [number, number, number, number] =
          AutoMovieCoreSplineCurve.evaluate(liftC1, n, t);
        jet.p = AutoMovieCoreSolidVector.sum(
          jet.p,
          AutoMovieCoreSolidVector.scale(liftDir0, h0[0]),
        );
        jet.s = AutoMovieCoreSolidVector.sum(
          jet.s,
          AutoMovieCoreSolidVector.scale(liftDir0, h1[0]),
          AutoMovieCoreSolidVector.scale(liftDir1, h0[0]),
        );
        jet.t = AutoMovieCoreSolidVector.sum(
          jet.t,
          AutoMovieCoreSolidVector.scale(liftDir0, h0[2]),
        );
      }
      let result: IAutoMovieResult<ISurfaceJet1, IAutoMovieGeometryError, null>;
      if (applyRelief === null) {
        result = { success: true, value: jet };
      } else {
        const relief: IAutoMovieResult<null, IAutoMovieGeometryError> =
          applyRelief(jet, t);
        result = relief.success ? { ...relief, value: jet } : relief;
      }
      if (preparedWarnings === undefined && sourceWarnings === undefined)
        return result;
      return {
        ...result,
        warnings: [
          ...(preparedWarnings ?? []),
          ...(sourceWarnings ?? []),
          ...(result.warnings ?? []),
        ],
      };
    },
  };
}
