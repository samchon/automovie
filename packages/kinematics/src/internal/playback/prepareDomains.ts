import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieCompilerRequest,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import type { installReplay } from "./installReplay";
import { prepareMaterials } from "./prepareMaterials";
import { prepareWindows } from "./prepareWindows";

export function prepareDomains(
  request: IAutoMovieCompilerRequest,
  snapshot: IPerformanceSnapshot,
  reader: Reader,
  replay?: ReturnType<typeof installReplay>,
): Binding {
  const unavailable = new Set<string>();
  const physical = prepareWindows(request, snapshot, reader, unavailable);
  if (!physical.value) return physical;
  const cloth = prepareMaterials(
    physical.value,
    snapshot.props,
    snapshot.timing.performers,
    replay
      ? (input, path) =>
          request.run({ segments: path }, (context) =>
            replay(context, { type: "content", input }),
          )
      : undefined,
    unavailable,
    { model: request.model, selection: snapshot.selection },
  );
  if (physical.success) return cloth;
  return {
    success: false,
    value: cloth.value,
    errors: [...physical.errors, ...(cloth.success ? [] : cloth.errors)],
  };
}

type Binding = IAutoMovieResult<Reader, Finding, Reader | null>;
