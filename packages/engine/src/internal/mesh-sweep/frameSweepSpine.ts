import type {
  IAutoMovieSweepPath,
  IAutoMovieSweepSpine,
} from "@automovie/interface";

import { loadSweepSpine } from "./loadSweepSpine";
import { pathSweepTransport } from "./pathSweepTransport";

/** Compile a spine curve, tangent and rotation-minimizing frames. */
export function frameSweepSpine(
  spine: IAutoMovieSweepSpine,
): IAutoMovieSweepPath {
  return pathSweepTransport(loadSweepSpine(spine, true));
}
