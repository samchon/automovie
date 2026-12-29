import {
  AutoMovieGeometryPlainContentOperations,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieCompiledEnvironment,
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRequest,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentCollisionWorld,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentLightSet,
  IAutoMovieFilmView,
  IAutoMoviePartSpace,
  IAutoMovieResolvedCamera,
  IAutoMovieRigidTransform,
  IAutoMovieShot,
  IAutoMovieStagedMotion,
  IAutoMovieSurfaceGraphicTrack,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import type { IFilmResult } from "../binding/IFilmResult";
import { eachOwner } from "../binding/eachOwner";
import type { filmQueries } from "../binding/filmQueries";
import { findScope } from "../binding/findScope";
import type { ICameraSample } from "../camera/ICameraSample";
import { activePlacementStations } from "../camera/activePlacementStations";
import { environmentRegionPoints } from "../camera/environmentRegionPoints";
import { exposure } from "../camera/exposure";
import { frameInputs } from "../camera/frameInputs";
import { framesPerformer } from "../camera/framesPerformer";
import { placeCamera } from "../camera/placeCamera";
import { prepareFocus } from "../camera/prepareFocus";
import { preparePlacement } from "../camera/preparePlacement";
import { projection as project } from "../camera/projection";
import { pushPosition } from "../camera/pushPosition";
import { targetPoint } from "../camera/targetPoint";
import type { IFilmFinding } from "../diagnostics/IFilmFinding";
import type { IFindings } from "../diagnostics/IFindings";
import { causedFinding } from "../diagnostics/causedFinding";
import { conclude } from "../diagnostics/conclude";
import { filmFinding } from "../diagnostics/filmFinding";
import { gather } from "../diagnostics/gather";
import type { ISpan } from "../edit-clock/ISpan";
import { addTime } from "../edit-clock/addTime";
import { displayTime } from "../edit-clock/displayTime";
import { exactSeconds } from "../edit-clock/exactSeconds";
import { subtractTime } from "../edit-clock/subtractTime";
import { checkShotBackdropDistance } from "../inspection/checkShotBackdropDistance";
import { prepareCarriedLights } from "../lighting/prepareCarriedLights";
import { prepareEnvironmentMedia } from "../lighting/prepareEnvironmentMedia";
import { prepareFlames } from "../lighting/prepareFlames";
import { resolveShotFlames } from "../lighting/resolveShotFlames";
import type { IStagedScene } from "../staged/IStagedScene";
import type { IStages } from "../staged/IStages";
import { carrySite } from "../staged/carrySite";
import { isTouch } from "../staged/isTouch";
import { namedBodies } from "../staged/namedBodies";
import { prepareStagedScene } from "../staged/prepareStagedScene";
import { stagedBody } from "../staged/stagedBody";
import type { ISceneReader } from "./ISceneReader";
import type { IShotReader } from "./IShotReader";
import { activePlayTime } from "./activePlayTime";
import { cameraParent } from "./cameraParent";
import { contactParticipants } from "./contactParticipants";
import { practicalMaterials } from "./practicalMaterials";
import { prepareAdjustments } from "./prepareAdjustments";
import { prepareCameraPush } from "./prepareCameraPush";
import { prepareOptics } from "./prepareOptics";
import { prepareRidingPlaces } from "./prepareRidingPlaces";
import { prepareWallReleases } from "./prepareWallReleases";
import type { resolveShotScreenLayers } from "./resolveShotScreenLayers";
import { stagedScene } from "./stagedScene";
import { surfaceGraphics } from "./surfaceGraphics";

/**
 * Prepare everything that the frames of a shot read.
 *
 * What cannot be had is left out of the picture and told once here: a light set, a
 * flame, a material, an anchor, the focus, a push. An instant at which the camera
 * has no place has no picture. Null remains where the lens forms no picture, where
 * nothing plays, or where the camera has no place at any time.
 */
export function prepareShot(
  request: IAutoMovieCompilerRequest,
  stages: IStages,
  queries: ReturnType<typeof filmQueries>,
  binding: IBinding,
  samples: readonly number[],
  interval: readonly [number, number],
  display: boolean,
  retainSource: boolean = false,
  span?: ISpan,
  knownShots?: ReadonlyMap<string, resolveShotScreenLayers.IShotDeclaration>,
): IFilmResult<IShotReader, IShotReader | null> {
  const { shot, staging, environment, range } = binding;
  const { lens, clearance, placement, solve } = shot;
  const start: number = displayTime(range.start);
  const end: number = displayTime(range.end);
  const found: IFindings = { errors: [], warnings: [] };
  function finding(field: string, reason: string): IFilmFinding {
    return filmFinding(
      "film.prepare",
      field === "lens" || field === "exposure" || field === "focus"
        ? "optics"
        : field === "clearance"
          ? "clearance"
          : "framing",
      [field],
      shot.id,
      "A supported shot with all dependencies available",
      reason,
      "Review the selected shot field and its referenced inputs.",
    );
  }
  function tell(field: string, reason: string): void {
    found.errors.push(finding(field, reason));
  }
  /** Take what a lower service gives, or tell the reason of each of its findings and what is drawn instead. */
  function take<Value>(field: string, instead: string, result: {
    readonly value: Value | null; readonly errors?: readonly IAutoMovieCompilerFinding[]; readonly warnings?: readonly IAutoMovieCompilerFinding[];
  }, into: IFindings = found): Value | null {
    for (const cause of result.errors ?? []) {
      const told: IFilmFinding = causedFinding(
        "film.prepare",
        cause.kind === "stale" ? "stale" : "service",
        [field],
        shot.id,
        cause,
      );
      into.errors.push(
        result.value === null
          ? { ...told, reason: `${told.reason} ${instead}` }
          : told,
      );
    }
    for (const cause of result.warnings ?? [])
      into.warnings.push(causedFinding("film.prepare", "service", [field], shot.id, cause));
    return result.value;
  }
  const projection: IAutoMovieFilmView.IProjection | null = gather(
    found,
    queries.projection(request, lens),
  );
  if (!projection) {
    if (!found.errors.length)
      tell("lens", "The shifted gate or clip range is degenerate, so the lens forms no picture.");
    return conclude<IShotReader | null>(null, found);
  }
  const { settings, optics } = gather(
    found,
    prepareOptics(request, queries, shot),
  )!;
  const inputs: ReturnType<typeof frameInputs> = frameInputs(shot, start);
  const held: number | null = solve.type === "hold" ? solve.seconds : null;
  const stage: IAutoMovieFilmView["environment"] = environment &&
    take("scene", "The scene is drawn without its environment.", stages.environment(environment));
  function world(): IFilmResult<IAutoMovieEnvironmentCollisionWorld, IAutoMovieEnvironmentCollisionWorld | null> {
    const told: IFindings = { errors: [], warnings: [] };
    return conclude(stage && take(
      "clearance",
      "The camera is held clear of nothing that stands in the environment.",
      request.environment.collisionWorld(stage),
      told,
    ), told);
  }
  const resolveEnvironmentPoints =
    inputs.environmentTargets.size > 0 && stage !== null
      ? environmentRegionPoints({
          anchors:
            take(
              "placement",
              "The environment anchors are unavailable.",
              request.environment.anchors(stage),
            ) ?? [],
          placements: stage.placements,
        })
      : undefined;
  const played: IStagedScene | null = gather(
    found,
    prepareStagedScene(
      request,
      stages,
      { shot, staging },
      inputs,
      stage?.placements ?? [],
      { radius: clearance.radius, world },
      resolveEnvironmentPoints,
    ),
  );
  if (!played) return conclude<IShotReader | null>(null, found);
  if (clearance.type === "push") gather(found, played.links());
  const { placed } = played;
  const scene: ISceneReader = stagedScene(played);

  const plan: ReturnType<typeof preparePlacement>["value"] = gather(
    found,
    preparePlacement(
      placement,
      inputs,
      projection,
      start,
      held === null ? interval : [held, held],
    ),
  );
  if (!plan) return conclude<IShotReader | null>(null, found);
  const basePlan: NonNullable<typeof plan> = plan;
  const stated: ILens = {
    lens,
    projection,
    settings,
    optics,
    evaluate: basePlan,
    errors: [],
  };
  const adjust: ReturnType<typeof prepareAdjustments>["value"] =
    gather(found, prepareAdjustments(shot, end - start));
  let last: { readonly second: number; readonly side: AutoMovieCompilerSide | undefined; readonly at: ILens | null } | null = null;
  /** The lens at a film second. Null where it forms no picture or shows no region as asked. */
  function through(second: number, side?: AutoMovieCompilerSide): ILens | null {
    if (!adjust) return stated;
    if (last && last.second === second && last.side === side) return last.at;
    const turned: ReturnType<typeof adjust> = adjust(second - start, side);
    const sameLens: boolean =
      turned.lens === lens ||
      (turned.lens.focalLength === lens.focalLength &&
        turned.lens.sensorWidth === lens.sensorWidth &&
        turned.lens.sensorHeight === lens.sensorHeight &&
        turned.lens.shiftX === lens.shiftX &&
        turned.lens.shiftY === lens.shiftY &&
        turned.lens.near === lens.near &&
        turned.lens.far === lens.far);
    const gate: IAutoMovieFilmView.IProjection | null = sameLens
      ? projection
      : project(turned.lens);
    const evaluate: ILens["evaluate"] | null =
      gate && (sameLens ? basePlan : basePlan.forProjection(gate));
    let at: ILens | null = null;
    if (gate && evaluate) {
      const exp = turned.exposure;
      const directOptics =
        exp.aperture > 0 &&
        exp.shutter > 0 &&
        exp.iso > 0 &&
        exp.circleOfConfusion > 0
          ? exposure({ settings: exp, focalLength: turned.lens.focalLength })
          : null;
      if (directOptics) {
        at = {
          lens: turned.lens,
          projection: gate,
          evaluate,
          settings: exp,
          optics: directOptics,
          errors: [],
        };
      } else {
        const exposed: ReturnType<typeof prepareOptics> = prepareOptics(
          request,
          {
            exposure: (_request, input) => ({
              success: true,
              value: exposure(input),
            }),
          },
          turned,
        );
        at = {
          lens: turned.lens,
          projection: gate,
          evaluate,
          ...exposed.value,
          errors: exposed.success ? [] : exposed.errors,
        };
      }
    }
    last = { second, side, at };
    return at;
  }
  const focusAt: ReturnType<typeof prepareFocus> = prepareFocus(
    shot.focus,
    inputs,
  );
  if (!focusAt) tell("focus",
    "The focus keys do not increase in time, or an easing leaves the range from 0 to 1. Everything is drawn sharp.");

  let lighting: IAutoMovieFilmView["lighting"] = null;
  let draws: IAutoMovieFilmView["draws"] = [];
  let instances: NonNullable<IAutoMovieFilmView["instances"]> = [];
  if (stage && display) {
    draws =
      take("scene", "The environment is drawn without its surfaces.", stages.display(stage)) ?? [];
    instances =
      typeof request.environment.instances === "function"
        ? take(
            "scene",
            "The environment is drawn without its instanced sets.",
            stages.instances(stage),
          ) ?? []
        : [];
    const set: string | null = shot.lightSet;
    if (set !== null) {
      const sets: readonly IAutoMovieEnvironmentLightSet[] | null =
        take(
          "lightSet",
          "All lights of the environment are lit.",
          request.environment.lightSets(stage),
        );
      lighting = sets?.find(({ id }): boolean => id === set) ?? null;
      if (sets && !lighting)
        tell("lightSet", `Unknown light set "${set}". All lights of the environment are lit.`);
    }
    lighting ??=
      take("lightSet", "The scene is drawn without the lights of its environment.", request.environment.lights(stage));
  } else if (display && shot.lightSet !== null)
    tell("lightSet", "The scene has no environment, so no light set of it can be chosen.");
  const cues: NonNullable<typeof shot.flames> = display
    ? (shot.flames ?? [])
    : [];
  const placements: readonly IAutoMovieEnvironment.IPlacement[] =
    stage?.placements ?? [];
  const resolvedFlames: resolveShotFlames.IResult = resolveShotFlames(
    cues,
    draws,
    placements,
    lighting,
    end - start,
  );
  for (const fault of resolvedFlames.errors)
    found.errors.push({ ...fault, reason: `${fault.reason} The flame is left out.` });
  const burningResolved: readonly resolveShotFlames.IResolvedCue[] =
    resolvedFlames.burning;
  const burning: typeof cues = burningResolved.map(({ cue }) => cue);
  for (const { cue: { id, node, emitter }, site } of burningResolved) {
    const body: number | null = stagedBody(played, node);
    if (
      site.rides !== undefined &&
      body !== null &&
      !carrySite(played, body, site)
    )
      tell("flames", `The rig of the body that stands for "${node}" has no contact "${emitter}". The flame "${id}" burns where that contact is at rest.`);
  }
  const materials = gather(
    found,
    practicalMaterials(display ? shot : {}, draws, end - start),
  )!;
  const screenContext: surfaceGraphics.IScreenContext | undefined =
    display
      ? collectShotScreenContext(
          request,
          binding,
          end - start,
          knownShots,
        )
      : undefined;
  const pictures = gather(
    found,
    surfaceGraphics(display ? shot : {}, draws, end - start, screenContext),
  )!;
  const hasFlames: boolean = burning.length > 0;
  const hasPracticalLights: boolean =
    lighting !== null &&
    lighting.lights.some((item): boolean => item.practical !== undefined);
  const burn: ReturnType<typeof prepareFlames> = prepareFlames(
    burning,
    draws,
    placements,
    lighting,
    burningResolved,
  );
  const carryLights: ReturnType<typeof prepareCarriedLights> =
    prepareCarriedLights(draws, placements, resolvedFlames);

  // Precompile distinct timed environment layouts once when D2 `environmentStates` are active
  // (0 work when absent; 0 layouts compiled during frame sampling). Matches ONLY occurrence paths
  // belonging to this shot's environment (never falling back to an unrelated first key or applying
  // child-space choices to root), and preserves compile/display/instances findings through `take`.
  interface IStateVisual {
    readonly stage: IAutoMovieCompiledEnvironment;
    readonly draws: readonly IAutoMovieCompilerEnvironment.IDraw[];
    readonly instances: readonly IAutoMovieCompilerEnvironment.IInstances[];
  }
  const envTimeline: readonly IAutoMovieStagedMotion.IEnvironmentState[] | undefined =
    played.motion.environmentStates;
  const timedVisuals = new Map<string, IStateVisual>();
  const allowedEnvRoots = new Set<string>();
  if (environment !== null) {
    allowedEnvRoots.add(environment.id);
    if (staging && staging.grounds.size === 1) {
      for (const g of staging.grounds) allowedEnvRoots.add(g);
    }
  }
  const matchingEntriesOf = (
    snapChoices: Readonly<Record<string, Readonly<Record<string, string>>>>,
  ): readonly { readonly subPath: readonly string[]; readonly choices: Readonly<Record<string, string>> }[] => {
    const matched: { readonly subPath: readonly string[]; readonly choices: Readonly<Record<string, string>> }[] = [];
    for (const occKey of Object.keys(snapChoices).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))) {
      try {
        const parsed: unknown = JSON.parse(occKey);
        if (!Array.isArray(parsed) || parsed.length === 0) continue;
        const segments: string[] = [];
        let valid: boolean = true;
        for (const item of parsed) {
          if (typeof item !== "string") {
            valid = false;
            break;
          }
          segments.push(item);
        }
        if (!valid || segments.length === 0) continue;
        const rootId: string = segments[0]!;
        if (!allowedEnvRoots.has(rootId)) continue;
        matched.push({ subPath: segments.slice(1), choices: snapChoices[occKey]! });
      } catch {
        continue;
      }
    }
    return matched;
  };
  const applySubPathChoices = (
    decl: IAutoMovieEnvironmentDeclaration,
    subPath: readonly string[],
    choices: Readonly<Record<string, string>>,
  ): IAutoMovieEnvironmentDeclaration => {
    if (subPath.length === 0) return { ...decl, choices: { ...decl.choices, ...choices } };
    if (!decl.space) return decl;
    const updateSpace = (
      space: IAutoMoviePartSpace,
      remaining: readonly string[],
    ): IAutoMoviePartSpace => {
      if (remaining.length === 0) {
        return space.layout
          ? { ...space, layout: { ...space.layout, choices: { ...space.layout.choices, ...choices } } }
          : space;
      }
      if (!space.children?.length) return space;
      const [head, ...tail] = remaining;
      let changed: boolean = false;
      const nextChildren = space.children.map((child) => {
        if (child.name !== head) return child;
        const updated = updateSpace(child.space, tail);
        if (updated === child.space) return child;
        changed = true;
        return { ...child, space: updated };
      });
      return changed ? { ...space, children: nextChildren } : space;
    };
    return { ...decl, space: updateSpace(decl.space, subPath) };
  };
  function detachEnvironmentData(
    input: IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentDeclaration>,
  ): IAutoMovieEnvironmentDeclaration;
  function detachEnvironmentData(input: unknown): unknown {
    return AutoMovieGeometryPlainContentOperations.copyPlainContent(input);
  }
  const timedSpanVisuals: { readonly from: number; readonly visual: IStateVisual | null }[] = [];
  const needsBaseDecl: boolean =
    environment !== null &&
    stage !== null &&
    ((envTimeline !== undefined && envTimeline.length > 0) ||
      typeof request.run === "function");
  const baseDecl: IAutoMovieEnvironmentDeclaration | null =
    needsBaseDecl && typeof request.run === "function"
      ? request.run<IAutoMovieEnvironmentDeclaration | null, never>({}, (ctx) => {
          const node = ctx.member("environment", environment!.id, environment!.scope);
          const entries = node?.field("entries")?.value;
          if (!node || !entries) return { success: true as const, value: null };
          const axes = node.field("axes")?.value;
          const choices = node.field("choices")?.value;
          const couplings = node.field("couplings")?.value;
          const lightSets = node.field("lightSets")?.value;
          const seed = node.field("seed")?.value;
          const frame = node.field("frame")?.value;
          const space = node.field("space")?.value;
          const links = node.field("links")?.value;
          const controlLimits = node.field("controlLimits")?.value;
          const sights = node.field("sights")?.value;
          const data: IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentDeclaration> = {
            type: "environment",
            id: node.id,
            entries,
            ...(axes ? { axes } : {}),
            ...(choices ? { choices } : {}),
            ...(couplings ? { couplings } : {}),
            ...(lightSets ? { lightSets } : {}),
            ...(seed !== undefined ? { seed } : {}),
            ...(frame ? { frame } : {}),
            ...(space ? { space } : {}),
            ...(links ? { links } : {}),
            ...(controlLimits ? { controlLimits } : {}),
            ...(sights ? { sights } : {}),
          };
          return { success: true as const, value: detachEnvironmentData(data) };
        }).value
      : null;
  const replacedPaths: (readonly string[])[] = [];
  for (const [bodyId, placedBody] of played.placed) {
    // Only unconditional replacements (without `replaces.from`) are excluded statically
    // from rest riding placement buckets; timed `replaces.from` placements ride before
    // takeover and are dynamically excluded once present in `sample.moved`.
    if (staging.replaces.get(bodyId)?.from === undefined) {
      replacedPaths.push(placedBody.path);
    }
  }
  const ridingPlaces: prepareRidingPlaces.IPrepared | null =
    baseDecl !== null && stage !== null
      ? prepareRidingPlaces(baseDecl, stage, replacedPaths)
      : null;
  if (ridingPlaces !== null) {
    for (const reason of ridingPlaces.findings) {
      tell("scene", reason);
    }
  }
  if (envTimeline && envTimeline.length > 0 && baseDecl !== null && stage !== null) {
      for (const snap of envTimeline) {
        const matched = matchingEntriesOf(snap.choices);
        if (matched.length === 0) {
          timedSpanVisuals.push({ from: snap.from, visual: null });
          continue;
        }
        const comboKey = JSON.stringify(matched);
        let visual = timedVisuals.get(comboKey);
        if (!visual) {
          let declForState: IAutoMovieEnvironmentDeclaration = baseDecl;
          for (const item of matched) {
            declForState = applySubPathChoices(declForState, item.subPath, item.choices);
          }
          const compiled = take(
            "scene",
            "The environment state layout is unavailable.",
            request.environment.compile(declForState),
          );
          if (compiled) {
            const stateDraws = display
              ? (take(
                  "scene",
                  "The environment state is drawn without its surfaces.",
                  stages.display(compiled),
                ) ?? [])
              : [];
            const stateInstances =
              display && typeof request.environment.instances === "function"
                ? (take(
                    "scene",
                    "The environment state is drawn without its instanced sets.",
                    stages.instances(compiled),
                  ) ?? [])
                : [];
            visual = {
              stage: compiled,
              draws: stateDraws,
              instances: stateInstances,
            };
            timedVisuals.set(comboKey, visual);
          }
        }
        timedSpanVisuals.push({ from: snap.from, visual: visual ?? null });
      }
  }
  const environmentMedia: prepareEnvironmentMedia.IHandle | null =
    display && baseDecl !== null ? prepareEnvironmentMedia(baseDecl) : null;
  if (environmentMedia !== null) {
    for (const reason of environmentMedia.faults) tell("scene", reason);
  }
  const wallReleases: prepareWallReleases.IHandle | null =
    baseDecl !== null ? prepareWallReleases(baseDecl) : null;
  if (wallReleases !== null) {
    for (const reason of wallReleases.faults) tell("scene", reason);
  }
  const visualAt = (
    shotSecond: number,
    side?: AutoMovieCompilerSide,
  ): {
    readonly stage: IAutoMovieFilmView["environment"];
    readonly draws: readonly IAutoMovieCompilerEnvironment.IDraw[];
    readonly instances: readonly IAutoMovieCompilerEnvironment.IInstances[];
  } => {
    if (timedSpanVisuals.length === 0) {
      return { stage, draws, instances };
    }
    let chosen = timedSpanVisuals[0]!;
    for (let i: number = 1; i < timedSpanVisuals.length; ++i) {
      const entry = timedSpanVisuals[i]!;
      if (side === "left") {
        if (entry.from < shotSecond) chosen = entry;
        else break;
      } else {
        if (entry.from <= shotSecond) chosen = entry;
        else break;
      }
    }
    return chosen.visual ?? { stage, draws, instances };
  };
  function anchor(
    path: IAutoMovieEnvironmentAnchor["path"],
    field: "placement" | "clearance",
  ): IAutoMovieRigidTransform | null {
    return stage
      ? (take(
          field,
          field === "placement" ? "The world axes are used." : "The safe point is unavailable.",
          request.environment.anchor({ environment: stage, path }),
        )?.frame ?? null)
      : null;
  }
  const parents: Map<object, IAutoMovieRigidTransform> = new Map();
  const parentPaths: Map<object, IAutoMovieEnvironmentAnchor["path"]> = new Map();
  let hasRidingCameraParent: boolean = false;
  const activeStations = activePlacementStations(
    placement,
    start,
    held === null ? interval : [held, held],
  );
  for (const station of activeStations) {
    const parentPath: IAutoMovieEnvironmentAnchor["path"] | undefined = cameraParent(
      station,
    );
    const parent: IAutoMovieRigidTransform | null = parentPath
      ? anchor(parentPath, "placement")
      : null;
    if (parent && parentPath) {
      parents.set(station, parent);
      parentPaths.set(station, parentPath);
      if (ridingPlaces?.ownsAnchor(parentPath) === true) {
        hasRidingCameraParent = true;
      }
    } else if (parentPath)
      tell("placement", "The parent anchor is unavailable. The camera is placed in the axes of the world.");
  }
  const safeAnchorPath: IAutoMovieEnvironmentAnchor["path"] | null =
    clearance.type === "push" && clearance.safe.type === "anchor"
      ? clearance.safe.anchor
      : null;
  const safeAnchor: IAutoMovieRigidTransform | null =
    safeAnchorPath !== null ? anchor(safeAnchorPath, "clearance") : null;
  const hasRidingPlaces: boolean =
    ridingPlaces !== null && ridingPlaces.ridingCount > 0;
  const hasRidingSafeAnchor: boolean =
    safeAnchorPath !== null &&
    ridingPlaces?.ownsAnchor(safeAnchorPath) === true;
  const hasRidingEnvironmentTarget: boolean =
    hasRidingPlaces &&
    [...inputs.environmentTargets.values()].some((targets): boolean =>
      targets.some((target): boolean => ridingPlaces!.ownsAnchor(target.path)),
    );
  const needsRidingCameraRead: boolean =
    hasRidingCameraParent || hasRidingEnvironmentTarget;

  function ridingTableAt(
    second: number,
    side?: AutoMovieCompilerSide,
    existingSample?: ISceneReader.ISample | null,
  ): prepareRidingPlaces.IPosedTable | null {
    if (!hasRidingPlaces) return null;
    const s: ISceneReader.ISample | null =
      existingSample !== undefined ? existingSample : scene.read(second, side);
    if (!s) return null;
    return ridingPlaces!.poseTableAt(s.moved);
  }

  function posedCameraSample(
    sample: ICameraSample,
    table: prepareRidingPlaces.IPosedTable | null,
  ): ICameraSample {
    if (
      table === null ||
      table.deltas === null ||
      !hasRidingEnvironmentTarget ||
      sample.environmentPoints === undefined
    ) {
      return sample;
    }
    const basePoints = sample.environmentPoints;
    return {
      ...sample,
      environmentPoints: (
        path: readonly [string, ...string[]],
      ): readonly IAutoMovieVector3[] | null => {
        const pts = basePoints(path);
        if (pts === null) return null;
        const delta = table.deltaForPath(path);
        if (delta === undefined) return pts;
        const apply = AutoMovieGeometryRigidTransform.preparePoint(delta);
        return pts.map(apply);
      },
    };
  }

  function activeParentsFor(
    table: prepareRidingPlaces.IPosedTable | null,
  ): Map<object, IAutoMovieRigidTransform> {
    if (
      table === null ||
      table.deltas === null ||
      !hasRidingCameraParent
    ) {
      return parents;
    }
    const posedParents: Map<object, IAutoMovieRigidTransform> = new Map();
    for (const [station, restFrame] of parents) {
      const path = parentPaths.get(station);
      posedParents.set(
        station,
        path === undefined ? restFrame : table.transformFrame(path, restFrame),
      );
    }
    return posedParents;
  }

  function desired(
    sample: ICameraSample,
    table: prepareRidingPlaces.IPosedTable | null = null,
  ): IAutoMovieResolvedCamera | null {
    return through(sample.filmSecond, sample.side)?.evaluate(
      posedCameraSample(sample, table),
      activeParentsFor(table),
      (key) => take("placement", "This camera placement is unavailable.", queries.placement(request, key)),
    ) ?? null;
  }
  const openingSecond: number = held ?? interval[0];
  const opening: ISceneReader.ISample | null = scene.read(openingSecond);
  const openingTable: prepareRidingPlaces.IPosedTable | null =
    needsRidingCameraRead
      ? ridingTableAt(openingSecond, undefined, opening)
      : null;
  // A camera that follows nobody has its place without a pose of the scene.
  const initial: IAutoMovieResolvedCamera | null = desired(
    opening?.camera ?? { filmSecond: openingSecond, ...NOBODY },
    openingTable,
  );
  const rests: boolean =
    (held !== null || placement.type === "fixed") && !needsRidingCameraRead;
  const unresolved = placement.type === "group"
    ? "The group cannot be framed at this orientation. Check its extent and the near and far clipping planes."
    : "The camera placement is unresolved at this time.";
  const unplaced: string = placement.type === "single"
    ? "The region has no height, or it reaches outside the clipping planes at the requested edges."
    : placement.type === "pair"
      ? "The regions have one centre, lie along the up guide or leave the clipping planes."
      : placement.type === "group"
        ? unresolved
        : "A target, path or orientation is degenerate.";
  if (!opening) tell("source", `The scene has no pose at ${openingSecond} s.`);
  else if (!initial) tell("placement", `${through(openingSecond) ? unplaced : BLIND} The camera has no place at ${openingSecond} s, ${
    rests ? "so there is no camera to hold" : "and the picture is black while that lasts"}.`);
  if (rests && !initial) return conclude<IShotReader | null>(null, found);
  const fixed: IAutoMovieResolvedCamera | null = rests ? initial : null;

  const pushes: IShotReader["pushes"][number][] = [];
  if (clearance.type === "push") {
    const { safe } = clearance;
    /** Why the push could not hold the camera: the field, the first second and how often. */
    const free: Map<string, { readonly field: string; readonly first: number; count: number }> = new Map();
    function push(second: number): IShotReader["pushes"][number] {
      let sweep: IAutoMovieCompilerFilm.ISweep | null = null;
      function give(
        field: string,
        reason: string,
      ): IShotReader["pushes"][number] {
        const known = free.get(reason);
        if (known) ++known.count;
        else free.set(reason, { field, first: second, count: 1 });
        return { second, position: null, sweep };
      }
      const sample: ISceneReader.ISample | null = second === openingSecond
        ? opening
        : scene.read(second);
      if (!sample) return give("clearance", "The scene has no pose there.");
      const sampleTable: prepareRidingPlaces.IPosedTable | null =
        needsRidingCameraRead || hasRidingSafeAnchor
          ? second === openingSecond
            ? openingTable ?? ridingTableAt(second, undefined, sample)
            : ridingTableAt(second, undefined, sample)
          : null;
      const pose: IAutoMovieResolvedCamera | null = fixed ??
        (sample === opening ? initial : desired(sample.camera, sampleTable));
      if (!pose)
        return give("placement", "The intended camera has no place there.");
      const from: IAutoMovieVector3 | null = safe.type === "anchor"
        ? (safeAnchor === null
            ? null
            : hasRidingSafeAnchor && safeAnchorPath !== null && sampleTable !== null
              ? sampleTable.transformFrame(safeAnchorPath, safeAnchor).position
              : safeAnchor.position)
        : targetPoint(inputs, posedCameraSample(sample.camera, sampleTable), safe);
      if (!from) return give("clearance", "The safe point is unavailable.");
      sweep = sample.sweep({
        from,
        to: pose.position,
        excluded: safe.type === "frame" ? namedBodies(safe.frame) : new Set(),
      });
      const position: IAutoMovieVector3 | null = sweep &&
        pushPosition(from, pose.position, sweep);
      return position
        ? { second, position, sweep }
        : give("clearance", "The safe point is blocked.");
    }
    for (const second of samples) pushes.push(push(second));
    if (!samples.length) tell("clearance",
      "Push requires a production grid or a standalone grid. The camera stands where it is intended.");
    for (const [reason, { field, first, count }] of free)
      tell(field, `${reason} The camera stands where it is intended, in ${count} of ${samples.length} samples from ${first} s on.`);
  }
  const pushAt: IShotReader["pushAt"] = prepareCameraPush(pushes);
  const follows: boolean = fixed === null && framesPerformer(placement);
  function nothing(field: string, reason: string): IFilmResult<never> {
    return { success: false, value: null, errors: [finding(field, reason)] };
  }
  function covers(second: number): boolean {
    return second >= start &&
      second <= end &&
      second >= interval[0] &&
      second <= interval[1];
  }
  function place(
    sample: ICameraSample,
    { evaluate }: ILens,
    second: number,
    side?: AutoMovieCompilerSide,
    table: prepareRidingPlaces.IPosedTable | null = null,
  ): IAutoMovieResolvedCamera | null {
    const ridingActive: boolean =
      table !== null && table.deltas !== null && needsRidingCameraRead;
    let pose: IAutoMovieResolvedCamera | null = ridingActive
      ? null
      : (fixed ?? (!side && second === openingSecond ? initial : null));
    if (!pose) {
      pose = evaluate(
        posedCameraSample(sample, table),
        activeParentsFor(table),
        placeCamera,
      );
    }
    if (!pose) return null;
    const position: IAutoMovieVector3 | null | undefined = pushAt(second, side)?.position;
    return { ...pose, position: position ?? pose.position };
  }
  function camera(
    second: number,
    side?: AutoMovieCompilerSide,
  ): ReturnType<IShotReader["camera"]> {
    if (!covers(second))
      return nothing("source", "The requested pose lies outside the source.");
    let sample: ICameraSample = {
      filmSecond: second,
      ...(side ? { side } : {}),
      ...NOBODY,
    };
    let table: prepareRidingPlaces.IPosedTable | null = null;
    if (needsRidingCameraRead) {
      const full: ISceneReader.ISample | null = scene.read(second, side);
      if (!full)
        return nothing("source", "The requested pose or limit is unavailable.");
      sample = full.camera;
      table = ridingTableAt(second, side, full);
    } else if (follows) {
      const posed: ICameraSample | null = scene.camera(second, side);
      if (!posed)
        return nothing("source", "The requested pose or limit is unavailable.");
      sample = posed;
    }
    const at: ILens | null = through(second, side);
    if (!at) return nothing("lens", BLIND);
    const pose: IAutoMovieResolvedCamera | null = place(
      sample,
      at,
      second,
      side,
      table,
    );
    return pose
      ? { success: true, value: { camera: pose, projection: at.projection } }
      : nothing("placement", unresolved);
  }
  function read(
    second: number,
    side?: AutoMovieCompilerSide,
  ): ReturnType<IShotReader["read"]> {
    if (!covers(second))
      return nothing("source", "The requested pose lies outside the source.");
    const sample: ISceneReader.ISample | null = scene.read(second, side);
    if (!sample)
      return nothing("source", "The requested pose or limit is unavailable.");
    const at: ILens | null = through(second, side);
    if (!at) return nothing("lens", BLIND);
    const activeVisual = visualAt(second - start, side);
    const moved: readonly ISceneReader.IMoved[] =
      hasFlames || hasPracticalLights || hasRidingPlaces ? sample.moved : [];
    const posed = hasRidingPlaces
      ? ridingPlaces!.poseAt(moved, activeVisual.stage)
      : {
          stage: activeVisual.stage,
          table: null,
          deltas: null,
          placementDeltas: undefined,
        };
    const pose: IAutoMovieResolvedCamera | null = place(
      sample.camera,
      at,
      second,
      side,
      posed.table,
    );
    if (!pose) return nothing("placement", unresolved);
    const focused: ReturnType<NonNullable<typeof focusAt>> = focusAt &&
      focusAt(posedCameraSample(sample.camera, posed.table), pose, second - start);
    const sharp: boolean = !focused || focused.depth <= 0;
    const fire: ReturnType<typeof burn> = hasFlames
      ? burn(second - start, side, moved, posed.table)
      : { flames: [], lighting };
    const posedStage: IAutoMovieFilmView["environment"] = posed.stage;
    const screenErrors: IFilmFinding[] = [];
    const activeGraphics: IAutoMovieFilmView.IGraphic[] = pictures(
      second - start,
      side,
      (err: IFilmFinding): void => void screenErrors.push(err),
    );
    const dynamicMedia =
      environmentMedia !== null
        ? environmentMedia.mediaAt(pose.position, second - start)
        : undefined;
    return conclude<IAutoMovieFilmView | null>({
      shotId: shot.id, shotSecond: second - start, ...sample.view(),
      practicalSurfaces: materials(second - start, side),
      surfaceGraphics: activeGraphics, fonts: shot.fonts ?? [],
      environment: posedStage,
      draws: activeVisual.draws,
      ...(activeVisual.instances.length === 0 ? {} : { instances: activeVisual.instances }),
      ...(hasRidingPlaces ? { ridingPlacementDeltas: posed.placementDeltas } : {}),
      ...(dynamicMedia === undefined ? {} : { media: dynamicMedia }),
      camera: pose, projection: at.projection,
      lens: at.lens, settings: at.settings, ...at.optics,
      ...(sharp ? { focus: at.projection.far, focusPoint: null, pupilDiameter: 0 } : { focus: focused!.depth, focusPoint: focused!.point }),
      flames: fire.flames,
      lighting:
        hasPracticalLights || (hasRidingPlaces && fire.lighting !== null)
          ? carryLights(fire.lighting, moved, posed.table)
          : fire.lighting,
    }, { errors: [...at.errors, ...screenErrors, ...(focusAt && sharp ?
      [finding("focus", "Focus must lie in front of the actual camera. Everything is drawn sharp.")] : [])], warnings: [] });
  }
  function probe(
    second: number,
    side?: AutoMovieCompilerSide,
  ): IFilmResult<true, true | null> {
    if (!covers(second))
      return nothing("source", "The requested pose lies outside the source.");
    let camSample: ICameraSample | null;
    let table: prepareRidingPlaces.IPosedTable | null = null;
    if (needsRidingCameraRead) {
      const full: ISceneReader.ISample | null = scene.read(second, side);
      if (!full)
        return nothing("source", "The requested pose or limit is unavailable.");
      camSample = full.camera;
      table = ridingTableAt(second, side, full);
    } else {
      camSample = scene.camera(second, side);
      if (!camSample)
        return nothing("source", "The requested pose or limit is unavailable.");
    }
    const at: ILens | null = through(second, side);
    if (!at) return nothing("lens", BLIND);
    const pose: IAutoMovieResolvedCamera | null = place(
      camSample,
      at,
      second,
      side,
      table,
    );
    if (!pose) return nothing("placement", unresolved);
    const focused: ReturnType<NonNullable<typeof focusAt>> = focusAt &&
      focusAt(posedCameraSample(camSample, table), pose, second - start);
    const sharp: boolean = !focused || focused.depth <= 0;
    return conclude<true | null>(true, {
      errors: [
        ...at.errors,
        ...(focusAt && sharp
          ? [finding("focus", "Focus must lie in front of the actual camera. Everything is drawn sharp.")]
          : []),
      ],
      warnings: [],
    });
  }
  let contacts: IShotReader["contacts"];
  if (retainSource) {
    const activeDeclaredIds: Set<string> = new Set();
    for (const event of range.events) {
      const active: boolean =
        span !== undefined
          ? activePlayTime(span, event.second) !== null
          : (() => {
              const second: number = displayTime(addTime(range.start, event.second));
              return second >= interval[0] && second < interval[1];
            })();
      if (active) activeDeclaredIds.add(event.id);
    }
    const touching: string[] = played.motion.events
      .filter((event): boolean => {
        if (!isTouch(event)) return false;
        if (span !== undefined)
          return (
            activePlayTime(
              span,
              subtractTime(exactSeconds(event.second), span.origin),
            ) !== null
          );
        return event.second >= interval[0] && event.second < interval[1];
      })
      .flatMap(({ bodies }) =>
        [...bodies].map((body): string => played.motion.bodies[body]!.id),
      );
    contacts = contactParticipants(
      request.model,
      binding,
      stage,
      placed,
      touching,
      activeDeclaredIds,
    );
  } else {
    contacts = new Map();
  }
  if (binding.backdropLimits && binding.backdropLimits.size > 0 && stage !== null) {
    const backdrops: checkShotBackdropDistance.IBackdrop[] = [];
    for (const item of stage.placements) {
      if (item.path.length !== 1 || !item.bounds) continue;
      const limit: number | undefined = binding.backdropLimits.get(item.path[0]!);
      if (limit === undefined) continue;
      backdrops.push({
        id: item.path[0]!,
        bounds: item.bounds,
        minimumViewingDistance: limit,
      });
    }
    if (backdrops.length > 0) {
      const clipStart: number = Math.max(start, interval[0]);
      const clipEnd: number = Math.min(end, interval[1]);
      if (clipStart <= clipEnd) {
        const keyTimes: readonly number[] =
          placement.type === "move"
            ? [start + placement.start, start + placement.end]
            : placement.type === "keys"
              ? placement.keys.map((key) => start + key.seconds)
              : [];
        const uniqueTimes: number[] = [
          ...new Set([clipStart, ...samples, ...keyTimes, clipEnd]),
        ]
          .filter((time) => covers(time))
          .sort((a, b) => a - b);
        // Split on failed camera reads so an unavailable gap is never bridged as an invented segment.
        const runs: checkShotBackdropDistance.ICameraPathSample[][] = [];
        let current: checkShotBackdropDistance.ICameraPathSample[] = [];
        for (const time of uniqueTimes) {
          const posed = camera(time);
          if (posed.success) {
            current.push({ time, position: posed.value.camera.position });
          } else if (current.length > 0) {
            runs.push(current);
            current = [];
          }
        }
        if (current.length > 0) runs.push(current);
        for (const run of runs) {
          const checked = checkShotBackdropDistance({
            backdrops,
            samples: run,
          });
          for (const item of checked.findings) found.errors.push(item);
        }
      }
    }
  }
  let carriedImageIds: Map<string, Set<string>> | undefined;
  if (display && draws.length > 0 && (shot.surfaceGraphics?.length ?? 0) > 0) {
    const hasImageLayer: boolean = shot.surfaceGraphics!.some((track) =>
      track.keys.some((key) =>
        key.graphic.layers.some((layer) => layer.kind === "image"),
      ),
    );
    if (hasImageLayer) {
      carriedImageIds = new Map();
      for (const draw of draws) {
        if (!draw.model.images?.length) continue;
        let ids: Set<string> | undefined = carriedImageIds.get(draw.placement);
        if (ids === undefined) {
          ids = new Set();
          carriedImageIds.set(draw.placement, ids);
        }
        for (const image of draw.model.images) ids.add(image.id);
      }
    }
  }
  return conclude<IShotReader | null>(
    {
      binding,
      stage,
      staged: played,
      inputs,
      pushes,
      pushAt,
      contacts,
      ...(carriedImageIds !== undefined ? { carriedImageIds } : {}),
      read,
      camera,
      probe,
    },
    found,
  );
}

/** What the camera takes its picture through at one instant. */
interface ILens extends Pick<
  IAutoMovieFilmView,
  "lens" | "projection" | "settings"
> {
  readonly optics: Pick<IAutoMovieFilmView, "pupilDiameter" | "exposure">;
  readonly evaluate: NonNullable<ReturnType<typeof preparePlacement>["value"]>;
  /** What was assumed at this instant. */
  readonly errors: readonly IFilmFinding[];
}

const BLIND: string = "As it is turned at this time, the lens forms no picture or shows no region as the placement asks.";

/** What a camera that follows no body reads of the scene. */
const NOBODY: Omit<ICameraSample, "filmSecond" | "side"> = {
  place: () => null,
};

function collectDynamicLayers(
  tracks: readonly IAutoMovieSurfaceGraphicTrack[] | undefined,
): resolveShotScreenLayers.DynamicLayer[] {
  const result: resolveShotScreenLayers.DynamicLayer[] = [];
  if (!tracks?.length) return result;
  for (const track of tracks) {
    for (const key of track.keys) {
      for (const layer of key.graphic.layers) {
        if (
          layer.kind === "feed" ||
          layer.kind === "shot" ||
          layer.kind === "footage"
        ) {
          result.push(layer);
        }
      }
    }
  }
  return result;
}

function collectShotScreenContext(
  request: IAutoMovieCompilerRequest,
  binding: IBinding,
  duration: number,
  knownShots?: ReadonlyMap<string, resolveShotScreenLayers.IShotDeclaration>,
): surfaceGraphics.IScreenContext | undefined {
  const ownLayers: resolveShotScreenLayers.DynamicLayer[] = collectDynamicLayers(
    binding.shot.surfaceGraphics,
  );
  if (ownLayers.length === 0) return undefined;

  const shots: Map<string, resolveShotScreenLayers.IShotDeclaration> = new Map();
  shots.set(binding.shot.id, { duration, layers: ownLayers });
  const queue: string[] = [];
  const queued: Set<string> = new Set([binding.shot.id]);
  for (const layer of ownLayers) {
    if (layer.kind === "shot" && layer.shot.trim() && !queued.has(layer.shot)) {
      queued.add(layer.shot);
      queue.push(layer.shot);
    }
  }
  if (queue.length === 0) {
    return { shotId: binding.shot.id, shots };
  }

  const owners = eachOwner(binding.selection);
  const unresolved: string[] = [];
  while (queue.length > 0) {
    const id: string = queue.shift()!;
    const known: resolveShotScreenLayers.IShotDeclaration | undefined =
      knownShots?.get(id);
    if (known !== undefined) {
      shots.set(id, known);
      for (const layer of known.layers) {
        if (layer.kind === "shot" && layer.shot.trim() && !queued.has(layer.shot)) {
          queued.add(layer.shot);
          queue.push(layer.shot);
        }
      }
    } else {
      unresolved.push(id);
    }
  }

  if (unresolved.length > 0 && typeof request.run === "function") {
    request.run<true, never>({}, (context: IAutoMovieCompilerQueryContext) => {
      const pending: string[] = [...unresolved];
      while (pending.length > 0) {
        const id: string = pending.shift()!;
        const target = findScope(
          context,
          "shot",
          { type: "reference", id },
          owners,
        );
        const member: IAutoMovieCompilerQueryContext.IMember<IAutoMovieShot> | undefined =
          context.member("shot", target.id, target.scope);
        if (!member) continue;
        const tracks = member.field("surfaceGraphics")?.value;
        const layers: resolveShotScreenLayers.DynamicLayer[] =
          collectDynamicLayers(tracks);
        const source = member.field("source")?.value;
        let targetDuration: number | undefined;
        if (
          source?.start.type === "second" &&
          source.end.type === "second" &&
          source.end.seconds > source.start.seconds
        ) {
          targetDuration = source.end.seconds - source.start.seconds;
        }
        shots.set(id, {
          ...(targetDuration === undefined ? {} : { duration: targetDuration }),
          layers,
        });
        for (const layer of layers) {
          if (layer.kind === "shot" && layer.shot.trim() && !queued.has(layer.shot)) {
            queued.add(layer.shot);
            const known: resolveShotScreenLayers.IShotDeclaration | undefined =
              knownShots?.get(layer.shot);
            if (known !== undefined) {
              shots.set(layer.shot, known);
              for (const nested of known.layers) {
                if (nested.kind === "shot" && nested.shot.trim() && !queued.has(nested.shot)) {
                  queued.add(nested.shot);
                  pending.push(nested.shot);
                }
              }
            } else {
              pending.push(layer.shot);
            }
          }
        }
      }
      return { success: true as const, value: true as const };
    });
  }

  return { shotId: binding.shot.id, shots };
}
