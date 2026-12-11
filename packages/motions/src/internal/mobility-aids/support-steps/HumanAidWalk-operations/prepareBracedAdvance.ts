import type { IAutoMovieMotionHumanAidWalk } from "@automovie/interface";

import type { IBracedAdvance } from "./IBracedAdvance";
import { HumanMotionBound } from "../../../human-refusal-diagnostics/HumanMotionBound";

/** Admit a braced station's clock from aid touchdown through the second footfall. */
export function prepareBracedAdvance(
  station: IAutoMovieMotionHumanAidWalk.IBrace,
  axis: string,
  start: number,
  end: number,
): IBracedAdvance {
  const settled: number = HumanMotionBound.within(
    `${axis}.settle`, station.settle, 0, end - start, "s", "both",
  );
  const brace: number = start + settled;
  const lead: number = HumanMotionBound.within(
    `${axis}.lead`, station.lead, 0, end - brace, "s", "both",
  );
  const load: number = HumanMotionBound.within(
    `${axis}.load`, station.load, 0, 1, "", "both",
  );
  return { start: brace, end, lead, load };
}
