import type { IAutoMovieResolvedSchedule, IAutoMovieResolvedStaging } from "@automovie/interface";

import { AutoMovieKinematicsPhaseCut } from "../../services/AutoMovieKinematicsPhaseCut";
import { acceptStaged } from "./acceptStaged";

/** Phases of a staging whose open moments all lie at one last second, in the order of their bounds. */
export function cutStaged(staging: IAutoMovieResolvedStaging, last: number): IAutoMovieResolvedSchedule {
  const open: number = staging.moments.filter((moment, index) => index > 0 && moment.second === null).length;
  let passed = 0;
  const seconds = Float64Array.from(staging.moments, (moment, index) => {
    if (index === 0) return 0;
    if (index === 1) return moment.second ?? last;
    if (moment.second !== null) return moment.second;
    passed += 1;
    return (last * passed) / (open + 1);
  });
  return acceptStaged(AutoMovieKinematicsPhaseCut.cut({ staging, seconds, missed: [] }));
}
