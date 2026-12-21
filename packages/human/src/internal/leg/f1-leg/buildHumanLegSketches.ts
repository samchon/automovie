import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import { buildHumanJointSketches } from "../../conic/measured-section/buildHumanJointSketches";
import type { HumanLegSketch } from "./HumanLegSketch";

/** Compile the thigh, shin and foot on the same transported path. */
export function buildHumanLegSketches(
  rows: readonly HumanLegSketch[],
  path: Pick<IAutoMovieHumanConicLoft.IFamily, "centres" | "halves">,
): ReturnType<typeof buildHumanJointSketches> {
  return buildHumanJointSketches(rows, path, { hip: 0, knee: 1, ankle: 2, ball: 3 });
}
