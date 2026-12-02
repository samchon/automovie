import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";

/** World-space derivatives of points and directions carried by revolute joints. */
export namespace AutoMovieEngineJacobian {
  /** One revolute coordinate affecting the goal. */
  export interface IVariable {
    /** World unit axis oriented toward increasing coordinate values. */
    axis: IAutoMovieVector3;

    /** World joint origin in metres. */
    origin: IAutoMovieVector3;
  }

  /** One joint driven directly by an independent coordinate. */
  export interface ICoupling {
    /** Index of the driven joint among the variables. */
    driven: number;

    /** Index of the independent driver among the variables. */
    driver: number;

    /** Driven degrees per driver degree. */
    ratio: number;
  }

  /** Fixed joint couplings for a column reader. */
  export interface IProps {
    /** Each driven index occurs once. Driver indices are independent. */
    couplings?: readonly ICoupling[];
  }

  /**
   * Prepare a world point's derivative in metres per degree.
   *
   * Read the current axes, origins and world point. The result has one
   * column per input joint, with driven contributions added to their
   * drivers and zeros at the driven indices.
   */
  export function preparePoint(
    props: IProps,
  ): (
    variables: readonly IVariable[],
    point: IAutoMovieVector3,
  ) => IAutoMovieVector3[] {
    const fold: IFold = prepareFold(props);
    return (
      variables: readonly IVariable[],
      point: IAutoMovieVector3,
    ): IAutoMovieVector3[] =>
      fold(
        variables.map(
          ({ axis, origin }: IVariable): IAutoMovieVector3 =>
            column(axis, AutoMovieEngineVector3.subtract(point, origin)),
        ),
      );
  }

  /**
   * Prepare a world direction's derivative per degree.
   *
   * Read the current axes and world unit direction. The result uses the
   * same column order and coupling rule as {@link preparePoint}.
   */
  export function prepareDirection(
    props: IProps,
  ): (
    variables: readonly IVariable[],
    direction: IAutoMovieVector3,
  ) => IAutoMovieVector3[] {
    const fold: IFold = prepareFold(props);
    return (
      variables: readonly IVariable[],
      direction: IAutoMovieVector3,
    ): IAutoMovieVector3[] =>
      fold(
        variables.map(
          ({ axis }: IVariable): IAutoMovieVector3 => column(axis, direction),
        ),
      );
  }
}

/** Shift a revolute column to the goal with world-aligned axes. */
function column(
  axis: IAutoMovieVector3,
  offset: IAutoMovieVector3,
): IAutoMovieVector3 {
  // Pinocchio b4a22836a550 (BSD-2-Clause), getFrameJacobian and
  // translateJointJacobian, include/pinocchio/src/algorithm/{frames,jacobian}.hxx.
  // LOCAL_WORLD_ALIGNED shifts the linear part by -p × w. A revolute
  // column at the world origin is o × w (spatial/motion-dense.hxx,
  // se3Action_impl), so the point column is w × (p - o).
  // A transported direction uses the same angular column without translation.
  return AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.cross(axis, offset),
    AutoMovieEngineQuaternion.DEG2RAD,
  );
}

/** Fold into fresh columns owned by the current read. */
type IFold = (columns: IAutoMovieVector3[]) => IAutoMovieVector3[];

function prepareFold(props: AutoMovieEngineJacobian.IProps): IFold {
  const couplings: readonly AutoMovieEngineJacobian.ICoupling[] =
    props.couplings?.map(
      (
        coupling: AutoMovieEngineJacobian.ICoupling,
      ): AutoMovieEngineJacobian.ICoupling => ({ ...coupling }),
    ) ?? [];
  return (columns: IAutoMovieVector3[]): IAutoMovieVector3[] => {
    for (const { driver, driven, ratio } of couplings) {
      columns[driver] = AutoMovieEngineVector3.addScaled(
        columns[driver]!,
        columns[driven]!,
        ratio,
      );
      columns[driven] = AutoMovieEngineVector3.create(0, 0, 0);
    }
    return columns;
  };
}
