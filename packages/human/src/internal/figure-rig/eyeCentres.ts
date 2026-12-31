import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanFigure } from "./IHumanFigure";

/** The centres of the left and the right eye in the T-pose, or `null` where either is not measured. */
export function eyeCentres(
  joints: IHumanFigure["joints"] | ((bone: string) => IHumanFigure["joints"][number] | undefined),
): readonly [left: IAutoMovieVector3, right: IAutoMovieVector3] | null {
  const [left, right] = (["leftEye", "rightEye"] as const).map(
    (eye): IAutoMovieVector3 | undefined => {
      const found = typeof joints === "function" ? joints(eye) : joints.find(({ bone }) => bone === eye);
      return found && { x: found.position[0], y: found.position[1], z: found.position[2] };
    },
  );
  return left === undefined || right === undefined ? null : [left, right];
}
