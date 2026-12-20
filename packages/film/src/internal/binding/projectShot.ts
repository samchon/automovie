import type {
  IAutoMovieCompilerRegistry, IAutoMovieCompilerQueryContext, IAutoMovieCompilerSelection, IAutoMovieMotionPerformance, IAutoMovieScene, IAutoMovieShot,
} from "@automovie/interface";

import type { IBinding } from "./IBinding";
import { eachOwner } from "./eachOwner";
import { findScope } from "./findScope";

export function projectShot(
  context: IAutoMovieCompilerQueryContext,
  selection: IAutoMovieCompilerSelection<"shot">,
): Omit<IBinding, "range"> | IAutoMovieCompilerRegistry.IRelative<"edit"> {
  function missing(target: IAutoMovieCompilerSelection<"shot" | "scene" | "performance" | "environment">,
    segments: readonly string[]): IAutoMovieCompilerRegistry.IRelative<"edit"> {
    const values: string[] = context.index(target.target, target.scope).map((member): string => member.id);
    return { domain: "compiler", producer: "film.bind", kind: "edit", severity: "error", segments,
      path: "", value: target.id, sources: [], iterations: [], feasible: { kind: "alternatives", values },
      expected: "One declared " + target.target, reason: "The selected " + target.target + " is absent in this scope.",
      fix: "Choose a declared id in the selected scope or supply the missing declaration." };
  }
  const member: IAutoMovieCompilerQueryContext.IMember<IAutoMovieShot> | undefined =
    context.member("shot", selection.id, selection.scope);
  if (!member) return missing(selection, ["id"]);
  const scene: IAutoMovieCompilerSelection<"scene"> =
    findScope(context, "scene", member.field("scene")!.value, eachOwner(selection));
  const stage: IAutoMovieCompilerQueryContext.IMember<IAutoMovieScene> | undefined =
    context.member("scene", scene.id, scene.scope);
  if (!stage) return missing(scene, ["scene"]);
  const performance: IAutoMovieCompilerSelection<"performance"> =
    findScope(context, "performance", stage.field("performance")!.value, eachOwner(scene));
  const source: IAutoMovieCompilerQueryContext.IMember<IAutoMovieMotionPerformance> | undefined =
    context.member("performance", performance.id, performance.scope);
  if (!source) return missing(performance, ["scene", "performance"]);
  const environment: IAutoMovieCompilerQueryContext.IData<IAutoMovieMotionPerformance["environment"]> =
    source.field("environment")?.value;
  const stageKey: IBinding["environment"] = environment ? findScope(context, "environment", environment, eachOwner(performance)) : null;
  if (stageKey && !context.member("environment", stageKey.id, stageKey.scope))
    return missing(stageKey, ["scene", "performance", "environment"]);
  const performers: string[] = [];
  const props: string[] = [];
  const models: IBinding["models"][number][] = [];
  for (const performer of source.field("performers")!.value) {
    performers.push(performer.id);
    if (performer.source.type !== "spawn") continue;
    const use: typeof performer.source.subject = performer.source.subject;
    if (use.type !== "reference" && use.type !== "model" && use.type !== "supplied-model") continue;
    const target = use.type === "reference" ? use.target : use.type;
    if (target === "model" || target === "supplied-model")
      models.push({ id: performer.id, selection: findScope(context, target,
        use, [...eachOwner(performance), { type: "performer", id: performer.id }]) });
  }
  for (const prop of source.field("props")?.value ?? []) {
    props.push(prop.id);
    const use: typeof prop.subject = prop.subject;
    if (!use) continue;
    if (use.type !== "reference" && use.type !== "model" && use.type !== "supplied-model") continue;
    const target = use.type === "reference" ? use.target : use.type;
    if (target === "model" || target === "supplied-model")
      models.push({ id: prop.id, selection: findScope(context, target,
        use, [...eachOwner(performance), { type: "prop", id: prop.id }]) });
  }
  return {
    selection, scene, sceneName: stage.field("name")!.value, performance, performers, props, models,
    environment: stageKey,
    shot: {
      type: "shot", id: selection.id, name: member.field("name")!.value,
      source: member.field("source")!.value, subjects: member.field("subjects")!.value,
      editorialMarkers: member.field("editorialMarkers")?.value ?? [],
      practicalSurfaces: member.field("practicalSurfaces")?.value ?? [],
      surfaceGraphics: member.field("surfaceGraphics")?.value ?? [],
      fonts: member.field("fonts")?.value ?? [],
      flames: member.field("flames")?.value ?? [],
      events: member.field("events")?.value ?? [], placement: member.field("placement")!.value,
      solve: member.field("solve")!.value, lens: member.field("lens")!.value,
      focus: member.field("focus")!.value, exposure: member.field("exposure")!.value,
      clearance: member.field("clearance")!.value, lightSet: member.field("lightSet")!.value,
    },
  };
}
