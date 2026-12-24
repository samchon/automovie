import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerSelection,
  IAutoMovieMotionPerformance,
  IAutoMovieResult,
  IAutoMovieScene,
  IAutoMovieSceneStaged,
  IAutoMovieShot,
  IAutoMovieStaging,
} from "@automovie/interface";

import type { IBinding } from "./IBinding";
import { eachOwner } from "./eachOwner";
import { findScope } from "./findScope";
import { projectPerformance } from "./projectPerformance";
import { projectStaging } from "./projectStaging";

/**
 * Read a shot and everything that its scene names.
 *
 * A scene whose environment does not exist is read without one. Null remains
 * where the shot, its scene or what plays in the scene does not exist.
 */
export function projectShot(
  context: IAutoMovieCompilerQueryContext,
  selection: IAutoMovieCompilerSelection<"shot">,
): IAutoMovieResult<Omit<IBinding, "range">, IAutoMovieCompilerRegistry.IRelative<"edit">, Omit<IBinding, "range"> | null> {
  type IMissing = IAutoMovieCompilerRegistry.IRelative<"edit">;
  function missing(target: IAutoMovieCompilerSelection<"shot" | "scene" | "performance" | "staging" | "environment">,
    segments: readonly string[], instead: string = ""): IMissing {
    const values: string[] = context.index(target.target, target.scope).map(
      (member): string => member.id,
    );
    return {
      domain: "compiler",
      producer: "film.bind",
      kind: "edit",
      severity: "error",
      segments,
      path: "",
      value: target.id,
      sources: [],
      iterations: [],
      feasible: { kind: "alternatives", values },
      expected: "One declared " + target.target,
      reason: "The selected " + target.target + " is absent in this scope." + instead,
      fix: "Choose a declared id in the selected scope or supply the missing declaration.",
    };
  }
  function nothing(error: IMissing): IAutoMovieResult.IFailure<null, IMissing> {
    return { success: false, value: null, errors: [error] };
  }
  const errors: IMissing[] = [];
  function surroundings(around: Parameters<typeof findScope<"environment">>[2] | null | undefined, owner: Parameters<typeof eachOwner>[0],
    segments: readonly string[]): IBinding["environment"] {
    if (!around) return null;
    const environment: IAutoMovieCompilerSelection<"environment"> = findScope(
      context,
      "environment",
      around,
      eachOwner(owner),
    );
    if (context.member("environment", environment.id, environment.scope))
      return environment;
    errors.push(
      missing(environment, segments, " The scene is drawn without it."),
    );
    return null;
  }
  const member: IAutoMovieCompilerQueryContext.IMember<IAutoMovieShot> | undefined =
    context.member("shot", selection.id, selection.scope);
  if (!member) return nothing(missing(selection, ["id"]));
  const scene: IAutoMovieCompilerSelection<"scene"> =
    findScope(
      context,
      "scene",
      member.field("scene")!.value,
      eachOwner(selection),
    );
  const stage: IAutoMovieCompilerQueryContext.IMember<IAutoMovieScene> | undefined =
    context.member("scene", scene.id, scene.scope);
  if (!stage) return nothing(missing(scene, ["scene"]));
  let cast: Pick<IBinding, "performance" | "staging" | "environment" | "performers" | "props" | "models">;
  const played: IAutoMovieCompilerQueryContext.IData<IAutoMovieSceneStaged["staging"]> | undefined =
    stage.field("staging")?.value;
  if (played) {
    const staging: IAutoMovieCompilerSelection<"staging"> = findScope(
      context,
      "staging",
      played,
      eachOwner(scene),
    );
    const source: IAutoMovieCompilerQueryContext.IMember<IAutoMovieStaging> | undefined =
      context.member("staging", staging.id, staging.scope);
    if (!source) return nothing(missing(staging, ["scene", "staging"]));
    cast = { ...projectStaging(context, staging, source), performance: null,
      environment: surroundings(stage.field("environment")!.value, scene, ["scene", "environment"]) };
  } else {
    const performance: IAutoMovieCompilerSelection<"performance"> =
      findScope(
        context,
        "performance",
        stage.field("performance")!.value,
        eachOwner(scene),
      );
    const source: IAutoMovieCompilerQueryContext.IMember<IAutoMovieMotionPerformance> | undefined =
      context.member("performance", performance.id, performance.scope);
    if (!source) return nothing(missing(performance, ["scene", "performance"]));
    cast = { ...projectPerformance(context, performance, source), performance, staging: null,
      environment: surroundings(source.field("environment")?.value, performance, ["scene", "performance", "environment"]) };
  }
  const value: Omit<IBinding, "range"> = {
    selection,
    scene,
    sceneName: stage.field("name")!.value,
    ...cast,
    shot: {
      type: "shot",
      id: selection.id,
      name: member.field("name")!.value,
      source: member.field("source")!.value,
      subjects: member.field("subjects")!.value,
      editorialMarkers: member.field("editorialMarkers")?.value ?? [],
      practicalSurfaces: member.field("practicalSurfaces")?.value ?? [],
      surfaceGraphics: member.field("surfaceGraphics")?.value ?? [],
      fonts: member.field("fonts")?.value ?? [],
      flames: member.field("flames")?.value ?? [],
      events: member.field("events")?.value ?? [],
      placement: member.field("placement")!.value,
      solve: member.field("solve")!.value,
      lens: member.field("lens")!.value,
      focus: member.field("focus")!.value,
      exposure: member.field("exposure")!.value,
      clearance: member.field("clearance")!.value,
      lightSet: member.field("lightSet")!.value,
    },
  };
  return errors.length
    ? { success: false, value, errors }
    : { success: true, value };
}
