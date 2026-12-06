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
): IAutoMoviePrepareJointRotationCoefficientDots.IReader {
  const factors: IFactor[] = [];
  const nullable: IFixed[] = [];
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
    const row: IFixed = {
      kind: "fixed",
      read: axis.read,
      factor,
      bit: mayRest && !Object.is(angle, 0) ? 1 << nullable.length : 0,
      rest: turn(0),
    };
    factors.push(row);
    if (row.bit !== 0) nullable.push(row);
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
    const dots: readonly IAutoMoviePrepareJointRotationCoefficientDots.IDot[] =
      coefficients.map(
        (
          coefficient: IAutoMovieQuaternion,
        ): IAutoMoviePrepareJointRotationCoefficientDots.IDot =>
          prepareFiniteQuaternionDot(coefficient),
      );
    return {
      dots,
      roots: prepareBilinearQuaternionSwivelRoots(dots[1]!(coefficients[2]!)),
    };
  }
  for (let mode: number = 0; mode < 1 << nullable.length; ++mode)
    variants[mode] = build(mode);
  const canonical: IVariant = variants[0]!;
  const read: (reference: IAutoMovieJointPose) => IVariant =
    nullable.length === 0
      ? (): IVariant => canonical
      : (reference: IAutoMovieJointPose): IVariant => {
          let mode: number = 0;
          for (const row of nullable)
            if (row.read(reference) === null) mode |= row.bit;
          return variants[mode]!;
        };
  const swivels: IAutoMoviePrepareJointRotationCoefficientDots.IReader["swivels"] =
    props.mobile.length !== 2
      ? (): null => null
      : (
          reference: IAutoMovieJointPose,
          cosine: IAutoMovieQuaternion,
          sine: IAutoMovieQuaternion,
        ): readonly number[] | "all" | null => {
          const { dots, roots }: IVariant = read(reference);
          return roots(
            [
              dots[0]!(cosine),
              dots[1]!(cosine),
              dots[2]!(cosine),
              dots[3]!(cosine),
            ],
            [dots[0]!(sine), dots[1]!(sine), dots[2]!(sine), dots[3]!(sine)],
          );
        };
  return Object.assign(
    (
      reference: IAutoMovieJointPose,
    ): readonly IAutoMoviePrepareJointRotationCoefficientDots.IDot[] =>
      read(reference).dots,
    { swivels },
  );
}
