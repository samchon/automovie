import type {
  IAutoMovieAxisFrame,
  IAutoMovieQuaternion,
  IAutoMovieSwivelArcs,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineSwivelArcs } from "../../../kinematics/AutoMovieEngineSwivelArcs";
import { AutoMovieEngineSwivelJointReadings } from "../../../kinematics/AutoMovieEngineSwivelJointReadings";
import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";
import type { IPropsEnd as IFitHingedClosedRootsPropsEnd } from "./IPropsEnd";

/**
 * A reader of the swivels at which the immobile axis reads its clinical zero, by
 * the effector joint's rotation sampled at `SAMPLES`.
 */
export function prepareRoots(
  { basis, frame }: IFitHingedClosedRootsPropsEnd,
  axis: AutoMovieEngineSwivelJointReadings.Axis,
): (sampled: readonly IAutoMovieQuaternion[]) => number[] {
  const handed: 1 | -1 =
    AutoMovieEngineVector3.dot(
      basis.twist,
      AutoMovieEngineVector3.cross(basis.flexion, basis.abduction),
    ) >= 0
      ? 1
      : -1;
  const axes: readonly IAutoMovieVector3[] = [
    basis.flexion,
    basis.abduction,
    AutoMovieEngineVector3.scale(basis.twist, handed),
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
      AutoMovieEngineSwivelArcs.fitted(
        AutoMovieEngineVector3.dot(
          axes[i]!,
          AutoMovieEngineQuaternion.rotateVector(sampled[0]!, axes[j]!),
        ),
        AutoMovieEngineVector3.dot(
          axes[i]!,
          AutoMovieEngineQuaternion.rotateVector(sampled[1]!, axes[j]!),
        ),
        AutoMovieEngineVector3.dot(
          axes[i]!,
          AutoMovieEngineQuaternion.rotateVector(sampled[2]!, axes[j]!),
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
    AutoMovieEngineSwivelJointReadings.rig({ min: 0, max: 0 }, axisFrame)[0] *
    AutoMovieEngineQuaternion.DEG2RAD;
  // The reading of each clinical axis, as `AutoMovieEngineSwivelJointReadings.prepareOf` gives it.
  if (axis === (distal ? "flexion" : "abduction")) {
    const entry: (
      sampled: readonly IAutoMovieQuaternion[],
    ) => IAutoMovieSwivelArcs.ISinusoid = distal
      ? prepareEntry(1, 2)
      : prepareEntry(2, 0);
    const shift: number = Math.sin(neutral);
    return (sampled: readonly IAutoMovieQuaternion[]): number[] => {
      const sine: IAutoMovieSwivelArcs.ISinusoid =
        AutoMovieEngineSwivelArcs.scaled(entry(sampled), -1);
      return AutoMovieEngineSwivelArcs.roots({ ...sine, a: sine.a - shift });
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
    AutoMovieEngineSwivelArcs.roots(
      AutoMovieEngineSwivelArcs.combined(y(sampled), cosine, x(sampled), sine),
    );
}
