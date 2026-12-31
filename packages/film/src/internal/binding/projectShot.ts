import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerSelection,
  IAutoMovieResult,
  IAutoMovieScene,
  IAutoMovieShot,
  IAutoMovieStaging,
} from "@automovie/interface";

import { traverseEnvironmentEntries } from "../reader/traverseEnvironmentEntries";
import type { IBindCache } from "./IBindCache";
import type { IBinding } from "./IBinding";
import { eachOwner } from "./eachOwner";
import { findScope } from "./findScope";
import { projectEarlier } from "./projectEarlier";
import { projectPopulations } from "./projectPopulations";
import { projectStaging } from "./projectStaging";

/**
 * Read a shot and everything that its scene names.
 *
 * A scene whose environment does not exist is read without one, and one whose
 * earlier scene does not exist as if nothing went before. Null remains
 * where the shot, its scene or what plays in the scene does not exist.
 */
export function projectShot(
  context: IAutoMovieCompilerQueryContext,
  selection: IAutoMovieCompilerSelection<"shot">,
  mode: "full" | "clock" | "events" = "full",
  cache?: IBindCache,
): IAutoMovieResult<IBinding.IProjected, IAutoMovieCompilerRegistry.IRelative<"edit">, IBinding.IProjected | null> {
  const clockOnly: boolean = mode !== "full";
  type IMissing = IAutoMovieCompilerRegistry.IRelative<"edit">;
  function missing(target: IAutoMovieCompilerSelection<"shot" | "scene" | "staging" | "environment">,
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
  const staging: IAutoMovieCompilerSelection<"staging"> = findScope(
    context,
    "staging",
    stage.field("staging")!.value,
    eachOwner(scene),
  );
  const source: IAutoMovieCompilerQueryContext.IMember<IAutoMovieStaging> | undefined =
    context.member("staging", staging.id, staging.scope);
  if (!source) return nothing(missing(staging, ["scene", "staging"]));
  const environment: IBinding["environment"] =
    surroundings(stage.field("environment")!.value, scene, [
      "scene",
      "environment",
    ]);
  let backdropLimits: Map<string, number> | undefined;
  let backdropPatterns: IBinding["backdropPatterns"];
  if (!clockOnly && environment !== null) {
    const envMember = context.member(
      "environment",
      environment.id,
      environment.scope,
    );
    const collected = traverseEnvironmentEntries.backdropLimits(
      envMember?.field("entries")?.value,
      envMember?.field("space")?.value,
    );
    if (collected.exact.size > 0) backdropLimits = collected.exact;
    if (collected.patterns.length > 0) backdropPatterns = collected.patterns;
  }
  const sceneSky = clockOnly ? undefined : stage.field("sky")?.value;
  const sceneMedia = clockOnly ? undefined : stage.field("media")?.value;
  const crowds: ReturnType<typeof projectPopulations> | undefined =
    clockOnly ? undefined : projectPopulations(context, scene, stage);
  if (crowds) errors.push(...crowds.errors);
  const earlier: ReturnType<typeof projectEarlier> = projectEarlier(
    context,
    scene,
    stage,
    missing,
    staging,
    cache,
  );
  errors.push(...earlier.errors);
  const events = member.field("events")?.value ?? [];
  // Event facts can name a replacement or a timed set. Preserve those
  // bindings without requesting models, optics or staging reports.
  const facts = mode === "events" && environment !== null &&
    events.some((event) => event.predicates?.length);
  const stagingKey: string | undefined =
    cache === undefined
      ? undefined
      : `${facts ? "facts" : mode}\0${JSON.stringify(eachOwner(staging))}\0${
          environment === null ? "" : JSON.stringify(eachOwner(environment))
        }`;
  let projectedStaging: Pick<IBinding.IProjected, "staging" | "models"> | undefined =
    stagingKey === undefined ? undefined : cache?.stagings.get(stagingKey);
  if (projectedStaging === undefined) {
    const read = () => projectStaging(
      context,
      staging,
      source,
      environment,
      clockOnly,
      facts,
    );
    projectedStaging = cache?.capture ? cache.capture(read, (value) => value.staging) : read();
    if (stagingKey !== undefined) cache?.stagings.set(stagingKey, projectedStaging);
  }
  const value: IBinding.IProjected = {
    selection,
    scene,
    sceneName: clockOnly ? null : stage.field("name")!.value,
    staging: projectedStaging.staging,
    models: projectedStaging.models,
    chain: earlier.chain,
    get before(): IBinding["before"] {
      return earlier.before;
    },
    environment,
    ...(backdropLimits ? { backdropLimits } : {}),
    ...(backdropPatterns ? { backdropPatterns } : {}),
    ...(sceneSky !== undefined ? { sceneSky } : {}),
    ...(sceneMedia !== undefined && sceneMedia.length > 0 ? { sceneMedia } : {}),
    ...(crowds?.populations.length ? { scenePopulations: crowds.populations } : {}),
    shot: {
      type: "shot",
      id: selection.id,
      name: clockOnly ? null : member.field("name")!.value,
      source: member.field("source")!.value,
      subjects: member.field("subjects")!.value,
      editorialMarkers: member.field("editorialMarkers")?.value ?? [],
      practicalSurfaces: clockOnly ? [] : member.field("practicalSurfaces")?.value ?? [],
      surfaceGraphics: clockOnly ? [] : member.field("surfaceGraphics")?.value ?? [],
      fonts: clockOnly ? [] : member.field("fonts")?.value ?? [],
      flames: clockOnly ? [] : member.field("flames")?.value ?? [],
      events,
      placement: clockOnly ? CLOCK_PLACEMENT : member.field("placement")!.value,
      solve: member.field("solve")!.value,
      lens: clockOnly ? CLOCK_LENS : member.field("lens")!.value,
      focus: clockOnly ? CLOCK_FOCUS : member.field("focus")!.value,
      exposure: clockOnly ? CLOCK_EXPOSURE : member.field("exposure")!.value,
      adjustments: clockOnly ? [] : member.field("adjustments")?.value ?? [],
      clearance: member.field("clearance")!.value,
      lightSet: clockOnly ? null : member.field("lightSet")!.value,
    },
  };
  return errors.length
    ? { success: false, value, errors }
    : { success: true, value };
}

const CLOCK_PLACEMENT: IBinding["shot"]["placement"] = {
  type: "fixed",
  frame: {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
};

const CLOCK_LENS: IBinding["shot"]["lens"] = {
  focalLength: 50,
  sensorWidth: 36,
  sensorHeight: 24,
  shiftX: 0,
  shiftY: 0,
  near: 0.1,
  far: 100,
};

const CLOCK_FOCUS: IBinding["shot"]["focus"] = {
  type: "distance",
  metres: 1,
};

const CLOCK_EXPOSURE: IBinding["shot"]["exposure"] = {
  aperture: 4,
  shutter: 1 / 48,
  iso: 100,
  circleOfConfusion: 0.03,
};
