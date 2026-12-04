import "../../../generation/AutoMovieHumanF1Placing";
import { AutoMovieHumanPathRuns } from "../../../generation/AutoMovieHumanPathRuns";

import type { ISites } from "./ISites";
import type { IInput } from "./IInput";
import { runs } from "./runs";

export function maps(reference: ISites, person: IInput): Record<keyof ISites["runs"], AutoMovieHumanPathRuns.IMap> {
  const own: ISites["runs"] = runs(person);
  function map(path: keyof ISites["runs"]): AutoMovieHumanPathRuns.IMap {
    return AutoMovieHumanPathRuns.smooth(
      reference.runs[path],
      own[path],
      reference.windows?.[path] ?? reference.runs[path].slice(2).map((): number => 0),
    );
  }
  return {
    trunk: map("trunk"),
    arm: map("arm"),
    hand: map("hand"),
    leg: map("leg"),
  };
}
