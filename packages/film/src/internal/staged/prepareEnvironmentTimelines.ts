import { AutoMovieGeometryEnvironment } from "@automovie/geometry";
import type {
  IAutoMovieCompilerRequest,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import { traceRequest } from "../binding/traceRequest";
import type { IStages } from "./IStages";

type States = readonly IAutoMovieStagedMotion.IEnvironmentState[];

interface ITimeline {
  readonly spans: IStages.ISpan[];
  readonly uses: IStages.ILayout[];
}

interface IRoot {
  readonly layouts: Map<string, IStages.ILayout>;
  readonly timelines: Map<States, ITimeline>;
}

interface IChoice {
  readonly path: readonly string[];
  readonly values: Readonly<Record<string, string>>;
}

/** Share layout requests within one production. Each scoped input has its own detached declaration. */
export function prepareEnvironmentTimelines(
  request: Pick<IAutoMovieCompilerRequest, "environment" | "trace" | "debit">,
): IStages["timeline"] {
  const sources = new Map<IAutoMovieEnvironmentDeclaration, Map<string, IRoot>>();
  return (declaration, root, states, visit) => {
    let roots = sources.get(declaration);
    if (!roots) sources.set(declaration, roots = new Map());
    let source = roots.get(root);
    if (!source) roots.set(root, source = { layouts: new Map(), timelines: new Map() });
    const known: ITimeline | undefined = source.timelines.get(states);
    if (known) {
      for (const layout of known.uses) visit(layout);
      return known.spans;
    }
    const timeline: ITimeline = { spans: [], uses: [] };
    const used = new Set<IStages.ILayout>();
    const boundaries = request.debit && new Set<number>();
    for (const state of states) {
      request.debit?.("occurrences");
      const { from, choices } = state;
      if (boundaries && !boundaries.has(from)) {
        request.debit?.("boundaries");
        boundaries.add(from);
      }
      const selected: IChoice[] = [];
      for (const key of Object.keys(choices).sort()) {
        request.debit?.("operations");
        let path: unknown;
        try {
          path = JSON.parse(key);
        } catch {
          continue;
        }
        if (Array.isArray(path) && path[0] === root && path.every((item) => typeof item === "string"))
          selected.push({ path: path.slice(1), values: choices[key]! });
      }
      if (!selected.length) {
        timeline.spans.push({ from, layout: null });
        continue;
      }
      const key: string = JSON.stringify(selected);
      let layout: IStages.ILayout | undefined = source.layouts.get(key);
      if (!layout) {
        let input: IAutoMovieEnvironmentDeclaration = declaration;
        for (const { path, values } of selected) {
          request.debit?.("operations");
          input = AutoMovieGeometryEnvironment.applyChoices(input, path, values);
        }
        const traced = traceRequest(request, () => request.environment.compile(input));
        layout = { declaration: input, result: traced.value, dependency: traced.dependency };
        source.layouts.set(key, layout);
      }
      // Clock occurrences retain their own findings even when sharing a layout.
      if (!used.has(layout) || !layout.result.success || layout.result.warnings?.length) {
        used.add(layout);
        timeline.uses.push(layout);
        visit(layout);
      }
      timeline.spans.push({ from, layout });
    }
    timeline.spans.sort((a, b) => a.from - b.from);
    source.timelines.set(states, timeline);
    return timeline.spans;
  };
}
