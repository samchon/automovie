import type { IAutoMovieLoftSectionJet } from "@automovie/interface";

import { AutoMovieEngineSplineCurve } from "../../../geometry/AutoMovieEngineSplineCurve";
import type { IControls } from "./IControls";
import type { SectionJetRow } from "./SectionJetRow";

/** Read a section's local 2-jet at phase `t` from the basis controls. */
export function section(
  controls: IControls,
  n: number,
  t: number,
): IAutoMovieLoftSectionJet {
  const q0: SectionJetRow = AutoMovieEngineSplineCurve.jet(
    controls.c[0]!,
    n,
    t,
  );
  const q1: SectionJetRow = AutoMovieEngineSplineCurve.jet(
    controls.c[1]!,
    n,
    t,
  );
  const q2: SectionJetRow = AutoMovieEngineSplineCurve.jet(
    controls.c[2]!,
    n,
    t,
  );
  return {
    p: [q0[0], q0[1]],
    s: [q1[0], q1[1]],
    t: [q0[2], q0[3]],
    ss: [q2[0], q2[1]],
    st: [q1[2], q1[3]],
    tt: [q0[4], q0[5]],
  };
}
