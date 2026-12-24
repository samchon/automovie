import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";

import { CLIP_FITTING } from "./CLIP_FITTING";

/** One finding about a recording, its map or the rig. Its path starts at the request. */
export function clipFinding(
  severity: Finding["severity"],
  finding: Pick<Finding, "kind" | "segments" | "value" | "expected" | "reason" | "fix">,
): Finding {
  return {
    domain: "compiler",
    producer: CLIP_FITTING,
    severity,
    path: "",
    sources: [],
    iterations: [],
    ...finding,
  };
}

type Finding = IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>;
