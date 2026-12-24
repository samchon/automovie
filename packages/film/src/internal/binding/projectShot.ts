import type {
  IAutoMovieCompilerRegistry, IAutoMovieCompilerQueryContext, IAutoMovieCompilerSelection, IAutoMovieMotionPerformance,
  IAutoMovieScene, IAutoMovieSceneStaged, IAutoMovieShot, IAutoMovieStaging,
} from "@automovie/interface";

import type { IBinding } from "./IBinding";
import { eachOwner } from "./eachOwner";
import { findScope } from "./findScope";
import { projectPerformance } from "./projectPerformance";
import { projectStaging } from "./projectStaging";

export function projectShot(
  context: IAutoMovieCompilerQueryContext,
  selection: IAutoMovieCompilerSelection<"shot">,
): Omit<IBinding, "range"> | IAutoMovieCompilerRegistry.IRelative<"edit"> {
  function missing(target: IAutoMovieCompilerSelection<"shot" | "scene" | "performance" | "staging" | "environment">,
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
  let cast: Pick<IBinding, "performance" | "staging" | "environment" | "performers" | "props" | "models">;
  const played: IAutoMovieCompilerQueryContext.IData<IAutoMovieSceneStaged["staging"]> | undefined =
    stage.field("staging")?.value;
  if (played) {
    const staging: IAutoMovieCompilerSelection<"staging"> = findScope(context, "staging", played, eachOwner(scene));
    const source: IAutoMovieCompilerQueryContext.IMember<IAutoMovieStaging> | undefined =
      context.member("staging", staging.id, staging.scope);
    if (!source) return missing(staging, ["scene", "staging"]);
    const around: IAutoMovieCompilerQueryContext.IData<IAutoMovieSceneStaged["environment"]> =
      stage.field("environment")!.value;
    const environment: IBinding["environment"] = around ? findScope(context, "environment", around, eachOwner(scene)) : null;
    if (environment && !context.member("environment", environment.id, environment.scope))
      return missing(environment, ["scene", "environment"]);
    cast = { ...projectStaging(context, staging, source), performance: null, environment };
  } else {
    const performance: IAutoMovieCompilerSelection<"performance"> =
      findScope(context, "performance", stage.field("performance")!.value, eachOwner(scene));
    const source: IAutoMovieCompilerQueryContext.IMember<IAutoMovieMotionPerformance> | undefined =
      context.member("performance", performance.id, performance.scope);
    if (!source) return missing(performance, ["scene", "performance"]);
    const around: IAutoMovieCompilerQueryContext.IData<IAutoMovieMotionPerformance["environment"]> =
      source.field("environment")?.value;
    const environment: IBinding["environment"] =
      around ? findScope(context, "environment", around, eachOwner(performance)) : null;
    if (environment && !context.member("environment", environment.id, environment.scope))
      return missing(environment, ["scene", "performance", "environment"]);
    cast = { ...projectPerformance(context, performance, source), performance, staging: null, environment };
  }
  return {
    selection, scene, sceneName: stage.field("name")!.value, ...cast,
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
