import type { IAutoMovieJointAxes, IAutoMovieQuaternion, IAutoMovieSwivelArcs, IAutoMovieVector3 } from "@automovie/interface";

import { rotateVector } from "../../rotation/quaternion";
import { fittedSinusoid } from "../../swivel-arcs/fittedSinusoid";
import { scaledSinusoid } from "../../swivel-arcs/scaledSinusoid";
import { cross, dot, scale } from "../../vectors/vector3";
import type { ISwivelJointRead } from "./ISwivelJointRead";
import type { SwivelReadingAxis } from "./SwivelReadingAxis";

export function prepareSwivelJointReading(
  basis: IAutoMovieJointAxes,
): (
  rotation: (swivel: number) => IAutoMovieQuaternion,
) => Record<SwivelReadingAxis, ISwivelJointRead> {
  const handed: 1 | -1 =
    dot(
      basis.twist,
      cross(basis.flexion, basis.abduction),
    ) >= 0
      ? 1
      : -1;
  const axes: IAutoMovieVector3[] = [
    basis.flexion,
    basis.abduction,
    scale(basis.twist, handed),
  ];

  return (
    rotation: (swivel: number) => IAutoMovieQuaternion,
  ): Record<SwivelReadingAxis, ISwivelJointRead> => {
    // The entries R'[i][j] = axis_i · (R axis_j) at swivels 0, 90 and 180.
    const sampled: number[][][] = [0, 90, 180].map(
      (swivel: number): number[][] => {
        const q: IAutoMovieQuaternion = rotation(swivel);
        const turned: IAutoMovieVector3[] = axes.map(
          (axis: IAutoMovieVector3): IAutoMovieVector3 =>
            rotateVector(q, axis),
        );
        return axes.map((row: IAutoMovieVector3): number[] =>
          turned.map((column: IAutoMovieVector3): number =>
            dot(row, column),
          ),
        );
      },
    );
    function entry(i: number, j: number): IAutoMovieSwivelArcs.ISinusoid {
      const [zero, quarter, half] = sampled.map(
        (m: number[][]): number => m[i]![j]!,
      ) as [number, number, number];
      return fittedSinusoid(zero, quarter, half);
    }
    // On the handed clinical basis, F·A·T is Rx(f)·Ry(a)·Rz(t).
    if (basis.rotationOrder === "flexion-abduction-twist")
      return {
        flexion: {
          type: "outer",
          y: scaledSinusoid(entry(1, 2), -1),
          x: entry(2, 2),
          turn: 1,
        },
        abduction: { type: "middle", sine: entry(0, 2) },
        twist: {
          type: "outer",
          y: scaledSinusoid(entry(0, 1), -1),
          x: entry(0, 0),
          turn: handed,
        },
      };
    return basis.twistPlacement === "distal"
      ? {
          flexion: {
            type: "middle",
            sine: scaledSinusoid(entry(1, 2), -1),
          },
          abduction: {
            type: "outer",
            y: entry(0, 2),
            x: entry(2, 2),
            turn: 1,
          },
          twist: {
            type: "outer",
            y: entry(1, 0),
            x: entry(1, 1),
            turn: handed,
          },
        }
      : {
          flexion: { type: "outer", y: entry(2, 1), x: entry(2, 2), turn: 1 },
          abduction: {
            type: "middle",
            sine: scaledSinusoid(entry(2, 0), -1),
          },
          twist: {
            type: "outer",
            y: entry(1, 0),
            x: entry(0, 0),
            turn: handed,
          },
        };
  };
}
