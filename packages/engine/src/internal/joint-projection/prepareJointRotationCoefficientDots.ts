import type { IAutoMovieJointPose, IAutoMoviePrepareJointRotationCoefficientDots, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import { prepareBilinearQuaternionSwivelRoots } from "../../internal/rotation/prepareBilinearQuaternionSwivelRoots";
import { prepareFiniteQuaternionDot } from "../../internal/rotation/prepareFiniteQuaternionDot";
import { prepareClinicalAxis } from "../hinged-arm-fit/prepareClinicalAxis";
import type { IClinicalAxis as IPrepareClinicalAxisClinicalAxis } from "../hinged-arm-fit/prepare-clinical-axis/IClinicalAxis";
import { identity, multiply, prepareAxisAngle } from "../rotation/quaternion";
import type { IProps } from "./IProps";
import type { IFactor } from "./IFactor";
import type { IFixed } from "./IFixed";
import type { IVariant } from "./IVariant";

function singleNonZeroIndex(c: IAutoMovieQuaternion): number {
  const x: boolean = c.x !== 0;
  const y: boolean = c.y !== 0;
  const z: boolean = c.z !== 0;
  const w: boolean = c.w !== 0;
  if (x && !y && !z && !w) return 0;
  if (!x && y && !z && !w) return 1;
  if (!x && !y && z && !w) return 2;
  if (!x && !y && !z && w) return 3;
  return -1;
}

function dotCoeff(
  coeffs: Float64Array,
  off: number,
  single: number,
  lx: number,
  ly: number,
  lz: number,
  lw: number,
): number {
  if (single >= 0) {
    const p: number =
      (single === 0 ? lx : single === 1 ? ly : single === 2 ? lz : lw) *
      coeffs[off + single]!;
    if (p !== 0) return p;
  }
  return (
    lx * coeffs[off]! +
    ly * coeffs[off + 1]! +
    lz * coeffs[off + 2]! +
    lw * coeffs[off + 3]!
  );
}

/**
 * Coefficient reader extended with a direct scalar bilinear matrix writer.
 */
export interface IJointRotationCoefficientReader
  extends IAutoMoviePrepareJointRotationCoefficientDots.IReader {
  /**
   * Write `[dot(C0, l), dot(C2, l), dot(C1, l), dot(C3, l)]` into `out[0..3]`
   * for the reference pose's null-axis variant without closures or allocations.
   */
  fillMatrix(
    flexion: number | null,
    abduction: number | null,
    twist: number | null,
    lx: number,
    ly: number,
    lz: number,
    lw: number,
    out: Float64Array,
  ): void;
}

/**
 * Prepare the box objective's fixed-rig coefficients for actual fixed outputs.
 * Numeric immobile outputs mean clinical zero, as the ordinary clamp emits; an
 * explicitly null output instead means rig zero, as joint composition reads.
 * Only null-ROM fixed coordinates can select between these two declared modes.
 * The explicit two-axis companion also keeps the source-fixed Gram cross term.
 * Its four product columns have unit norm, C1.C2=-C0.C3, and all remaining
 * cross-dots zero. Two actual half-angle quaternion coefficients therefore map
 * through the structured adjugate to the shared rank-one sinusoid solver. Its
 * roots are proposals, not ROM or objective admission.
 */
export function prepareJointRotationCoefficientDots(
  props: IProps,
): IJointRotationCoefficientReader {
  const factors: IFactor[] = [];
  const nullable: IFixed[] = [];
  let nullableFBit: number = 0;
  let nullableABit: number = 0;
  let nullableTBit: number = 0;
  for (const name of props.order) {
    const axis: IPrepareClinicalAxisClinicalAxis = prepareClinicalAxis(
      props.frame,
      name,
    );
    const direction: IAutoMovieVector3 = axis.direction(props.basis);
    const index: number = props.mobile.indexOf(name);
    if (index >= 0) {
      factors.push({ kind: "mobile", bit: 1 << index, direction });
      continue;
    }
    const angle: number = axis.rig(axis.read(props.fixed)) ?? 0;
    const turn: (degrees: number) => IAutoMovieQuaternion =
      prepareAxisAngle(direction);
    const factor: IAutoMovieQuaternion = turn(angle);
    const mayRest: boolean = props.immobile.includes(name);
    const bit: number =
      mayRest && !Object.is(angle, 0) ? 1 << nullable.length : 0;
    const row: IFixed = {
      kind: "fixed",
      read: axis.read,
      factor,
      bit,
      rest: turn(0),
    };
    factors.push(row);
    if (bit !== 0) {
      nullable.push(row);
      if (name === "flexion") nullableFBit = bit;
      else if (name === "abduction") nullableABit = bit;
      else nullableTBit = bit;
    }
  }
  const variants: IVariant[] = [];

  /**
   * Original four coefficient masks, with only fixed rig representation
   * varying.
   */
  function build(mode: number): IVariant {
    const coefficients: IAutoMovieQuaternion[] = [0, 1, 2, 3].map(
      (mask: number): IAutoMovieQuaternion => {
        if (props.mobile.length === 1 && mask >= 2)
          return { x: 0, y: 0, z: 0, w: 0 };
        let product: IAutoMovieQuaternion =
          identity();
        for (const factor of factors)
          product = multiply(
            product,
            factor.kind === "fixed"
              ? (mode & factor.bit) === 0
                ? factor.factor
                : factor.rest
              : (mask & factor.bit) === 0
                ? identity()
                : { ...factor.direction, w: 0 },
          );
        return product;
      },
    );
    const coeffs: Float64Array = new Float64Array(16);
    const single: Int8Array = new Int8Array(4);
    for (let i: number = 0; i < 4; ++i) {
      const c: IAutoMovieQuaternion = coefficients[i]!;
      const off: number = i * 4;
      coeffs[off] = c.x;
      coeffs[off + 1] = c.y;
      coeffs[off + 2] = c.z;
      coeffs[off + 3] = c.w;
      single[i] = singleNonZeroIndex(c);
    }
    const dots: readonly IAutoMoviePrepareJointRotationCoefficientDots.IDot[] =
      coefficients.map(
        (
          coefficient: IAutoMovieQuaternion,
        ): IAutoMoviePrepareJointRotationCoefficientDots.IDot =>
          prepareFiniteQuaternionDot(coefficient),
      );
    return {
      dots,
      coeffs,
      single,
      roots: prepareBilinearQuaternionSwivelRoots(dots[1]!(coefficients[2]!)),
    };
  }
  for (let mode: number = 0; mode < 1 << nullable.length; ++mode)
    variants[mode] = build(mode);
  const canonical: IVariant = variants[0]!;
  const canonicalCoeffs: Float64Array = canonical.coeffs;
  const canonicalSingle: Int8Array = canonical.single;
  const cs0: number = canonicalSingle[0]!;
  const cs1: number = canonicalSingle[1]!;
  const cs2: number = canonicalSingle[2]!;
  const cs3: number = canonicalSingle[3]!;
  const hasNullable: boolean = nullable.length > 0;
  const read: (reference: IAutoMovieJointPose) => IVariant =
    !hasNullable
      ? (): IVariant => canonical
      : (reference: IAutoMovieJointPose): IVariant => {
          let mode: number = 0;
          if (nullableFBit !== 0 && reference.flexion === null)
            mode |= nullableFBit;
          if (nullableABit !== 0 && reference.abduction === null)
            mode |= nullableABit;
          if (nullableTBit !== 0 && reference.twist === null)
            mode |= nullableTBit;
          return variants[mode]!;
        };
  const fillMatrix: IJointRotationCoefficientReader["fillMatrix"] = !hasNullable
    ? (
        _f: number | null,
        _a: number | null,
        _t: number | null,
        lx: number,
        ly: number,
        lz: number,
        lw: number,
        out: Float64Array,
      ): void => {
        out[0] = dotCoeff(canonicalCoeffs, 0, cs0, lx, ly, lz, lw);
        out[1] = dotCoeff(canonicalCoeffs, 8, cs2, lx, ly, lz, lw);
        out[2] = dotCoeff(canonicalCoeffs, 4, cs1, lx, ly, lz, lw);
        out[3] = dotCoeff(canonicalCoeffs, 12, cs3, lx, ly, lz, lw);
      }
    : (
        f: number | null,
        a: number | null,
        t: number | null,
        lx: number,
        ly: number,
        lz: number,
        lw: number,
        out: Float64Array,
      ): void => {
        let mode: number = 0;
        if (nullableFBit !== 0 && f === null) mode |= nullableFBit;
        if (nullableABit !== 0 && a === null) mode |= nullableABit;
        if (nullableTBit !== 0 && t === null) mode |= nullableTBit;
        const v: IVariant = variants[mode]!;
        const vc: Float64Array = v.coeffs;
        const vs: Int8Array = v.single;
        out[0] = dotCoeff(vc, 0, vs[0]!, lx, ly, lz, lw);
        out[1] = dotCoeff(vc, 8, vs[2]!, lx, ly, lz, lw);
        out[2] = dotCoeff(vc, 4, vs[1]!, lx, ly, lz, lw);
        out[3] = dotCoeff(vc, 12, vs[3]!, lx, ly, lz, lw);
      };
  const swivels: IAutoMoviePrepareJointRotationCoefficientDots.IReader["swivels"] =
    props.mobile.length !== 2
      ? (): null => null
      : (
          reference: IAutoMovieJointPose,
          cosine: IAutoMovieQuaternion,
          sine: IAutoMovieQuaternion,
        ): readonly number[] | "all" | null => {
          const { coeffs, single, roots }: IVariant = read(reference);
          const cx: number = cosine.x;
          const cy: number = cosine.y;
          const cz: number = cosine.z;
          const cw: number = cosine.w;
          const sx: number = sine.x;
          const sy: number = sine.y;
          const sz: number = sine.z;
          const sw: number = sine.w;
          const s0: number = single[0]!;
          const s1: number = single[1]!;
          const s2: number = single[2]!;
          const s3: number = single[3]!;
          return roots(
            [
              dotCoeff(coeffs, 0, s0, cx, cy, cz, cw),
              dotCoeff(coeffs, 4, s1, cx, cy, cz, cw),
              dotCoeff(coeffs, 8, s2, cx, cy, cz, cw),
              dotCoeff(coeffs, 12, s3, cx, cy, cz, cw),
            ],
            [
              dotCoeff(coeffs, 0, s0, sx, sy, sz, sw),
              dotCoeff(coeffs, 4, s1, sx, sy, sz, sw),
              dotCoeff(coeffs, 8, s2, sx, sy, sz, sw),
              dotCoeff(coeffs, 12, s3, sx, sy, sz, sw),
            ],
          );
        };
  return Object.assign(
    (
      reference: IAutoMovieJointPose,
    ): readonly IAutoMoviePrepareJointRotationCoefficientDots.IDot[] =>
      read(reference).dots,
    { swivels, fillMatrix },
  );
}
