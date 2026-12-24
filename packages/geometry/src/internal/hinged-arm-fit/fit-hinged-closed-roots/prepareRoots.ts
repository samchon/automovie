import type {
  IAutoMovieAxisFrame,
  IAutoMovieQuaternion,
  IAutoMovieSwivelArcs,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometrySwivelArcs } from "../../../kinematics/inverse/AutoMovieGeometrySwivelArcs";
import { AutoMovieGeometrySwivelJointReadings } from "../../../kinematics/inverse/AutoMovieGeometrySwivelJointReadings";
import { AutoMovieGeometryQuaternion } from "../../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../../math/algebra/AutoMovieGeometryVector3";
import type { IPropsEnd as IFitHingedClosedRootsPropsEnd } from "./IPropsEnd";

/**
 * A reader of the swivels at which the immobile axis reads its clinical zero, by
 * the effector joint's rotation sampled at `SAMPLES`.
 */
export function prepareRoots(
  { basis, frame }: IFitHingedClosedRootsPropsEnd,
  axis: AutoMovieGeometrySwivelJointReadings.Axis,
): (sampled: readonly IAutoMovieQuaternion[]) => number[] {
  const handed: 1 | -1 =
    AutoMovieGeometryVector3.dot(
      basis.twist,
      AutoMovieGeometryVector3.cross(basis.flexion, basis.abduction),
    ) >= 0
      ? 1
      : -1;
  const axes: readonly IAutoMovieVector3[] = [
    basis.flexion,
    basis.abduction,
    AutoMovieGeometryVector3.scale(basis.twist, handed),
  ];
  const prepareEntry =
    (
      i: number,
      j: number,
    ): ((
      sampled: readonly IAutoMovieQuaternion[],
    ) => IAutoMovieSwivelArcs.ISinusoid) =>
    (
      sampled: readonly IAutoMovieQuaternion[],
    ): IAutoMovieSwivelArcs.ISinusoid =>
      AutoMovieGeometrySwivelArcs.fitted(
        AutoMovieGeometryVector3.dot(
          axes[i]!,
          AutoMovieGeometryQuaternion.rotateVector(sampled[0]!, axes[j]!),
        ),
        AutoMovieGeometryVector3.dot(
          axes[i]!,
          AutoMovieGeometryQuaternion.rotateVector(sampled[1]!, axes[j]!),
        ),
        AutoMovieGeometryVector3.dot(
          axes[i]!,
          AutoMovieGeometryQuaternion.rotateVector(sampled[2]!, axes[j]!),
        ),
      );
  const distal: boolean = basis.twistPlacement === "distal";
  const axisFrame: IAutoMovieAxisFrame | undefined =
    axis === "flexion"
      ? frame?.flexion
      : axis === "abduction"
        ? frame?.abduction
        : frame?.twist;
  const neutral: number =
    AutoMovieGeometrySwivelJointReadings.rig({ min: 0, max: 0 }, axisFrame)[0] *
    AutoMovieGeometryQuaternion.DEG2RAD;
  // The reading of each clinical axis, as `AutoMovieGeometrySwivelJointReadings.prepareOf` gives it.
  if (axis === (distal ? "flexion" : "abduction")) {
    const entry: (
      sampled: readonly IAutoMovieQuaternion[],
    ) => IAutoMovieSwivelArcs.ISinusoid = distal
      ? prepareEntry(1, 2)
      : prepareEntry(2, 0);
    const shift: number = Math.sin(neutral);
    return (sampled: readonly IAutoMovieQuaternion[]): number[] => {
      const sine: IAutoMovieSwivelArcs.ISinusoid =
        AutoMovieGeometrySwivelArcs.scaled(entry(sampled), -1);
      return AutoMovieGeometrySwivelArcs.roots({ ...sine, a: sine.a - shift });
    };
  }
  const y: (
    sampled: readonly IAutoMovieQuaternion[],
  ) => IAutoMovieSwivelArcs.ISinusoid =
    axis === "twist"
      ? prepareEntry(1, 0)
      : distal
        ? prepareEntry(0, 2)
        : prepareEntry(2, 1);
  const x: (
    sampled: readonly IAutoMovieQuaternion[],
  ) => IAutoMovieSwivelArcs.ISinusoid =
    axis === "twist"
      ? distal
        ? prepareEntry(1, 1)
        : prepareEntry(0, 0)
      : prepareEntry(2, 2);
  const turn: 1 | -1 = axis === "twist" ? handed : 1;
  const cosine: number = Math.cos(neutral * turn);
  const sine: number = -Math.sin(neutral * turn);
  return (sampled: readonly IAutoMovieQuaternion[]): number[] =>
    AutoMovieGeometrySwivelArcs.roots(
      AutoMovieGeometrySwivelArcs.combined(y(sampled), cosine, x(sampled), sine),
    );
}
