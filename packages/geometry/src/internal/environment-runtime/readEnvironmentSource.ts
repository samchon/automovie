import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerSelection,
  IAutoMoviePartSpace,
  IAutoMovieResult,
} from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";
import { holdsChoice } from "../family/holdsChoice";
import { detachModelData } from "../model-runtime/detachModelData";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentKind } from "./IEnvironmentKind";
import { environmentKey } from "./environmentKey";
import { resolveEnvironmentKind } from "./resolveEnvironmentKind";

/** Select the entries and their model uses once per declaration revision.
 * A model-free layout has its complete key here. Otherwise the publications
 * and poses still have to be read from the current request. */
export function readEnvironmentSource(
  context: IAutoMovieCompilerQueryContext,
  { input: selection }: { readonly input: IAutoMovieCompilerSelection<"environment"> },
  kinds?: ReadonlyMap<string, IEnvironmentKind<unknown>>,
): IAutoMovieResult<
  readEnvironmentSource.IPlan,
  IAutoMovieCompilerRegistry.IRelative<readEnvironmentSource.Kind>,
  readEnvironmentSource.IPlan | null
> {
  const scope = selection.scope ?? [];
  const node = context.member("environment", selection.id, scope);
  if (!node) return { success: false, value: null, errors: [familyFinding("environment.source", "reference",
    [], selection.id, "Missing environment.", "Select an environment in this scope.")] };
  const faults: ReturnType<typeof familyFinding<"reference" | "unsupported" | "duplicate">>[] = [];
  const names = new Set<string>();
  const choices: Readonly<Record<string, string>> = node.field("choices")?.value ?? {};
  const entries: IEnvironmentInput["source"]["entries"][number][] = [];
  const placed: readEnvironmentSource.IPlan["placed"][number][] = [];
  for (const [i, entry] of node.field("entries")!.value.entries()) {
    const stands: boolean = holdsChoice(choices, entry.when, (
      { finding },
    ) => {
      faults.push(finding("environment.source", ["entries", i]));
    });
    if (!stands) continue;
    if (names.has(entry.id)) {
      faults.push(familyFinding("environment.source", "duplicate", ["entries", i, "id"], entry.id,
        "An earlier entry has this id, so this one is left out.", "Rename one entry."));
      continue;
    }
    names.add(entry.id);
    const kind = resolveEnvironmentKind(entry.content.type, kinds);
    let selected = entry;
    if (entry.type === "place" && kind?.select) {
      const content = kind.select(entry.content, (path, id, reason, fix) => {
        faults.push(familyFinding("environment.source", "duplicate", ["entries", i, "content", ...path],
          id, reason, fix));
      });
      if (content !== entry.content) selected = { ...entry, content };
    }
    entries.push(selected);
    const uses = kind?.models?.(selected.content);
    if (uses?.length) placed.push({ id: entry.id, type: entry.type, still: kind?.still, uses });
  }
  const sights = node.field("sights")?.value;
  const openings = node.field("openings")?.value;
  const links = node.field("links")?.value;
  const source: IEnvironmentInput["source"] = {
    type: "environment",
    id: node.id,
    entries,
    couplings: node.field("couplings")?.value,
    lightSets: node.field("lightSets")?.value,
    seed: node.field("seed")?.value,
    frame: node.field("frame")?.value,
    ...(Object.keys(choices).length ? { choices } : {}),
    ...(sights?.length ? { sights } : {}),
    ...(openings?.length ? { openings } : {}),
    ...(links?.length ? { links } : {}),
  };

  const fills: IEnvironmentKind.IUse[] = [];
  for (const { id, fill } of openings ?? []) {
    if (fill.type !== "model") continue;
    fills.push({
      model: fill.model,
      stands: { name: id, path: ["openings", id, "fill"], values: fill.values },
    });
  }
  if (fills.length) placed.push({ id: source.id, type: "place", rootOpening: true, uses: fills });
  const space = node.field("space")?.value;
  const value: readEnvironmentSource.IPlan = {
    source,
    placed,
    ...(space && { space: detachModelData<IAutoMoviePartSpace>(space) }),
    key: placed.length || space ? undefined : context.digest(environmentKey({
      source, scope, models: { next: new Map() },
      ...(kinds?.size ? { kinds } : {}),
    })),
  };
  return faults.length ? { success: false, value, errors: faults } : { success: true, value };
}

export namespace readEnvironmentSource {
  export type Kind = "reference" | "unsupported" | "duplicate";
  export interface IPlan {
    readonly space?: IAutoMoviePartSpace;
    readonly source: IEnvironmentInput["source"];
    readonly placed: readonly {
      readonly id: string;
      readonly type: IEnvironmentInput["source"]["entries"][number]["type"];
      readonly still?: boolean;
      readonly rootOpening?: boolean;
      readonly uses: readonly IEnvironmentKind.IUse[];
    }[];
    readonly key?: string;
  }
}
