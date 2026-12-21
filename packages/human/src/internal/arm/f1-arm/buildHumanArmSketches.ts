import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import type { IHumanMeasuredMatch } from "../../conic/measured-section/IHumanMeasuredMatch";
import { buildHumanJointSketches } from "../../conic/measured-section/buildHumanJointSketches";
import type { HumanArmSketch } from "./HumanArmSketch";

/** The first turn leaves the socket. The next two are the elbow and wrist. */
export function buildHumanArmSketches(
  rows: readonly HumanArmSketch[],
  path: Pick<IAutoMovieHumanConicLoft.IFamily, "centres" | "halves">,
  match?: IHumanMeasuredMatch,
): ReturnType<typeof buildHumanJointSketches> {
  return buildHumanJointSketches(rows, path, { shoulder: 0, elbow: 2, wrist: 3 }, match);
}
