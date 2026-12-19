import type { IAutoMovieEnvironmentFinish } from "@automovie/interface";

import { paintModelPart } from "../model-compiler/paintModelPart";
import type { IEnvironmentFinding } from "./IEnvironmentFinding";

/** Whether a finish can be painted; reports one that cannot. */
export function admitEnvironmentFinish(
  finish: IAutoMovieEnvironmentFinish,
  path: string,
  report: (finding: IEnvironmentFinding) => void,
): boolean {
  try {
    paintModelPart(finish);
    return true;
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    report({
      kind: "parameter",
      axis: path,
      value: finish,
      reason: error.message,
      fix: "state a swatch such as #c0c0c0, and a metallic factor and roughness from 0 to 1",
    });
    return false;
  }
}
