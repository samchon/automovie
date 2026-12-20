import type {
  IAutoMoviePhysicalJointAxis,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/** Prepare the rotation by an angle about a joint-frame axis. */
export function prepareJointChartTurn(
  axis: IAutoMoviePhysicalJointAxis["axis"],
): (angle: number) => IAutoMovieQuaternion {
  const x: boolean = axis === "x";
  const y: boolean = axis === "y";
  const z: boolean = axis === "z";
  return (angle: number): IAutoMovieQuaternion => {
    const half: number = angle / 2;
    const s: number = Math.sin(half);
    return {
      x: x ? s : 0,
      y: y ? s : 0,
      z: z ? s : 0,
      w: Math.cos(half),
    };
  };
}
