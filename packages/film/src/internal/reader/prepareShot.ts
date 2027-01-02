import {
  AutoMovieGeometryEnvironment,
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
  IAutoMovieDirectionalLight,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentCollisionWorld,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentLightSet,
  IAutoMovieFilmView,
  IAutoMovieMedium,
  IAutoMovieModelPublication,
  IAutoMovieResolvedCamera,
  IAutoMovieRigidTransform,
  IAutoMovieShot,
  IAutoMovieSurfaceGraphicTrack,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";
import { AutoMovieKinematicsStagedSampling } from "@automovie/kinematics";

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
import * as projectionModule from "../camera/projection";
import { pushPosition } from "../camera/pushPosition";
import { targetPoint } from "../camera/targetPoint";
import type { IFilmFinding } from "../diagnostics/IFilmFinding";
import type { IFindings } from "../diagnostics/IFindings";
import { causedFinding } from "../diagnostics/causedFinding";
import { conclude } from "../diagnostics/conclude";
import { filmFinding } from "../diagnostics/filmFinding";
import { gather } from "../diagnostics/gather";
import { gatherCauses } from "../diagnostics/gatherCauses";
import type { ISpan } from "../edit-clock/ISpan";
import { addTime } from "../edit-clock/addTime";
import { displayTime } from "../edit-clock/displayTime";
import { exactSeconds } from "../edit-clock/exactSeconds";
import { subtractTime } from "../edit-clock/subtractTime";
import { checkShotBackdropDistance } from "../inspection/checkShotBackdropDistance";
import { prepareCarriedLights } from "../lighting/prepareCarriedLights";
import { prepareEnvironmentMedia } from "../lighting/prepareEnvironmentMedia";
import { prepareFlames } from "../lighting/prepareFlames";
import { prepareSceneMedia } from "../lighting/prepareSceneMedia";
import { prepareSceneSky } from "../lighting/prepareSceneSky";
import { resolveShotFlames } from "../lighting/resolveShotFlames";
import { findCarrierLink } from "../populations/findCarrierLink";
import { prepareCrowdViews } from "../populations/prepareCrowdViews";
import { prepareReplacedOwner } from "../populations/prepareReplacedOwner";
import type { IStagedScene } from "../staged/IStagedScene";
import type { IStages } from "../staged/IStages";
import { carrySite } from "../staged/carrySite";
import { isTouch } from "../staged/isTouch";
import { namedBodies } from "../staged/namedBodies";
import { prepareStagedScene } from "../staged/prepareStagedScene";
import { stagedBody } from "../staged/stagedBody";
import type { IPosedStageResult } from "./IPosedStageResult";
import type { ISceneReader } from "./ISceneReader";
import type { IShotReader } from "./IShotReader";
import type { ITextureUses } from "./ITextureUses";
import { activePlayTime } from "./activePlayTime";
import { cameraParent } from "./cameraParent";
import { contactParticipants } from "./contactParticipants";
import { indexMovedPlacements } from "./indexMovedPlacements";
import { practicalMaterials } from "./practicalMaterials";
import { prepareAdjustments } from "./prepareAdjustments";
import { prepareCameraPush } from "./prepareCameraPush";
import { prepareOptics } from "./prepareOptics";
import { prepareRidingPlaces } from "./prepareRidingPlaces";
import { prepareStagePoses } from "./prepareStagePoses";
import { readSceneEnvironment } from "./readSceneEnvironment";
import { replacedPaths } from "./replacedPaths";
import { unsupportedReleases } from "./unsupportedReleases";
import type { resolveShotScreenLayers } from "./resolveShotScreenLayers";
import { hasTimedLayout } from "./hasTimedLayout";
import { multiGroundStateIssues } from "./multiGroundStateIssues";
import { selectTimedLayout } from "./selectTimedLayout";
import { sceneTimeline } from "./sceneTimeline";
import { selectShotOccurrences } from "./selectShotOccurrences";
import type { shareFontFindings } from "./shareFontFindings";
import { shotDemandBounds } from "./shotDemandBounds";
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
  admitFonts?: ReturnType<typeof shareFontFindings>,
  textures?: ITextureUses,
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
  function world(layout?: IAutoMovieCompiledEnvironment | null): IFilmResult<IAutoMovieEnvironmentCollisionWorld, IAutoMovieEnvironmentCollisionWorld | null> {
    const told: IFindings = { errors: [], warnings: [] };
    const selected = layout ?? stage;
    return conclude(selected && take(
      "clearance",
      "The camera is held clear of nothing that stands in the environment.",
      request.environment.collisionWorld(selected),
      told,
    ), told);
  }
  const baseDecl: IAutoMovieEnvironmentDeclaration | null =
    environment !== null && stage !== null && typeof request.run === "function"
      ? take("scene", "The environment declaration is unavailable.",
        readSceneEnvironment(request, stages, environment))
      : null;
  function buildEnvironmentPointsFor(
    targetStage: IAutoMovieCompiledEnvironment,
    targetDecl: IAutoMovieEnvironmentDeclaration | null,
  ): (path: readonly [string, ...string[]]) => readonly IAutoMovieVector3[] | null {
    const anchors =
      typeof request.environment.anchors === "function"
        ? (take(
            "placement",
            "The environment anchors are unavailable.",
            request.environment.anchors(targetStage),
          ) ?? [])
        : [];
    const regions = shotDemandBounds.collectEnvironmentRegions(targetStage, targetDecl);
    return environmentRegionPoints({
      anchors,
      regions,
      placements: targetStage.placements,
    });
  }
  const layouts: IStages.ILayout[] = [];
  const timedSpans = sceneTimeline(stages, binding, baseDecl, staging.compiled.motion,
    (layout) => layouts.push(layout));
  const hasTimedStates = hasTimedLayout(timedSpans);
  const activeTimedSpans = hasTimedStates ? timedSpans : [];
  const clipFirst = Math.max(start, interval[0]);
  const clipLast = Math.min(end, interval[1]);
  const cuts = [clipFirst];
  for (const { from } of activeTimedSpans)
    if (from > cuts[cuts.length - 1]! && from < clipLast) cuts.push(from);
  const reachable = { base: false, timed: new Set<IStages.ILayout>() };
  function layoutAt(second: number, side?: AutoMovieCompilerSide): IStages.ILayout | null {
    const layout = selectTimedLayout(activeTimedSpans, second, side);
    return layout?.result.value ? layout : null;
  }
  // Each distinct right limit owns the interval up to the next left limit.
  const cutLayouts = cuts.map((second) => layoutAt(second, "right"));
  for (const layout of cutLayouts) {
    if (layout) reachable.timed.add(layout);
    else reachable.base = true;
  }
  const heldLayout = held === null ? null : layoutAt(held);
  const baseNeeded = reachable.base || (held !== null && heldLayout === null);
  const resolveEnvironmentPoints =
    inputs.environmentTargets.size > 0 && stage !== null && baseNeeded
      ? buildEnvironmentPointsFor(stage, baseDecl)
      : undefined;
  const pointReaders = new Map<IStages.ILayout, ReturnType<typeof buildEnvironmentPointsFor>>();
  if (inputs.environmentTargets.size > 0) {
    for (const layout of layouts) {
      if (!layout.result.value || pointReaders.has(layout) ||
          !(reachable.timed.has(layout) || layout === heldLayout)) continue;
      pointReaders.set(layout, buildEnvironmentPointsFor(layout.result.value, layout.declaration));
    }
    const readers = [...pointReaders.values()];
    if (resolveEnvironmentPoints) readers.push(resolveEnvironmentPoints);
    for (let i: number = 0; i < shot.subjects.length; ++i) {
      const subject = shot.subjects[i]!;
      const envTargets = subject.environment ?? [];
      for (let j: number = 0; j < envTargets.length; ++j) {
        const target = envTargets[j]!;
        if (target.path.length > 0 && readers.some((read) => read(target.path) === null)) {
          found.errors.push(
            filmFinding(
              "film.prepare",
              "framing",
              ["subjects", i, "environment", j, "path"],
              target.path,
              "A declared environment anchor, region or placement path",
              `The environment target "${target.path.join("/")}" does not exist in the shot's environment.`,
              "Name an existing anchor, region or placement path in the scene's environment.",
            ),
          );
        }
      }
    }
  }
  function claimLayoutAt(second: number, side?: AutoMovieCompilerSide): IAutoMovieCompiledEnvironment | null {
    return layoutAt(second, side)?.result.value ?? null;
  }
  const played: IStagedScene | null = gather(
    found,
    prepareStagedScene(
      request,
      stages,
      { shot, staging },
      inputs,
      stage?.placements ?? [],
      {
        radius: clearance.radius,
        world,
        layoutAt: claimLayoutAt,
      },
      resolveEnvironmentPoints,
      baseDecl?.space,
    ),
  );
  if (!played) return conclude<IShotReader | null>(null, found);
  const activePlayed: IStagedScene = played;
  const { placed } = activePlayed;
  const unconditionalReplacedIds: Set<string> = new Set();
  for (const placement of activePlayed.placed.values()) {
    if (activePlayed.timedReplaces?.has(placement.id)) continue;
    unconditionalReplacedIds.add(placement.id);
  }
  // Within a set the authored transform id names the candidate. Repeated parent
  // occurrences follow the layout's placement order, independent of buffer slots.
  type InstanceOwners = readonly (readonly (string | undefined)[])[];
  const instanceOwners = new WeakMap<IAutoMovieCompiledEnvironment,
    WeakMap<IStateVisual["instances"], InstanceOwners>>();
  function ownersOf(layout: IStateVisual["stage"], sets: IStateVisual["instances"]): InstanceOwners {
    const cached = layout && instanceOwners.get(layout);
    const known = cached?.get(sets);
    if (known) return known;
    const byPath = new Map<string, string[]>();
    for (const row of layout?.placements ?? []) {
      const key = JSON.stringify(row.path);
      const ids = byPath.get(key);
      if (ids) ids.push(row.id);
      else byPath.set(key, [row.id]);
    }
    for (const ids of byPath.values()) ids.reverse();
    const owners = sets.map((set) =>
      set.transforms.map((transform) =>
        byPath.get(JSON.stringify([...set.path, transform.id]))?.pop(),
      ),
    );
    if (layout) {
      const bySet = cached ?? new WeakMap<IStateVisual["instances"], InstanceOwners>();
      bySet.set(sets, owners);
      if (!cached) instanceOwners.set(layout, bySet);
    }
    return owners;
  }
  const scene: ISceneReader = stagedScene(activePlayed);

  const plan: ReturnType<typeof preparePlacement>["value"] = gather(
    found,
    preparePlacement(
      placement,
      inputs,
      projection,
      start,
      held === null ? interval : [held, held],
      request.work,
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
      : projectionModule.projection(turned.lens);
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

  function resolveLightingFor(
    targetStage: IAutoMovieCompiledEnvironment,
    reportMissingSet: boolean,
  ): IAutoMovieFilmView["lighting"] {
    let resolved: IAutoMovieFilmView["lighting"] = null;
    const set: string | null = shot.lightSet;
    if (set !== null) {
      const sets: readonly IAutoMovieEnvironmentLightSet[] | null =
        typeof request.environment.lightSets === "function"
          ? take(
              "lightSet",
              "All lights of the environment are lit.",
              request.environment.lightSets(targetStage),
            )
          : null;
      resolved = sets?.find(({ id }): boolean => id === set) ?? null;
      if (reportMissingSet && sets && !resolved)
        tell("lightSet", `Unknown light set "${set}". All lights of the environment are lit.`);
    }
    if (resolved === null && typeof request.environment.lights === "function") {
      resolved = take(
        "lightSet",
        "The scene is drawn without the lights of its environment.",
        request.environment.lights(targetStage),
      );
    }
    return resolved;
  }
  function hasPracticalEmitters(
    lightSet: IAutoMovieFilmView["lighting"],
  ): boolean {
    return (
      lightSet !== null &&
      lightSet.lights.some(
        (item): boolean => item.practical !== null && item.practical !== undefined,
      )
    );
  }
  let lighting: IAutoMovieFilmView["lighting"] = null;
  if (stage && display && reachable.base) {
    lighting = resolveLightingFor(stage, true);
  } else if (!stage && display && shot.lightSet !== null) {
    tell("lightSet", "The scene has no environment, so no light set of it can be chosen.");
  }

  const excludedRides = replacedPaths(played, staging);
  const bindRiding = request.environment?.prepareRiding
    ? (layout: IAutoMovieCompiledEnvironment) => take(
        "scene", "The riding places are unavailable.", request.environment.prepareRiding!(layout),
      ) ?? null
    : undefined;
  const ridingPlaces: prepareRidingPlaces.IPrepared | null =
    baseNeeded && baseDecl !== null && stage !== null
      ? prepareRidingPlaces(baseDecl, stage, excludedRides, bindRiding)
      : null;
  if (ridingPlaces !== null) {
    for (const reason of ridingPlaces.findings) {
      tell("scene", reason);
    }
  }
  const stagingWaterInfo =
    display && environment !== null && stage !== null && typeof request.run === "function"
      ? take("scene", "The water keeps its declared level.", request.run<
          ReturnType<typeof prepareEnvironmentMedia.readStagingWater> | null,
          never
        >({}, (ctx) => {
          const stNode = ctx.member(
            "staging",
            staging.selection.id,
            staging.selection.scope,
          );
          if (!stNode) return { success: true as const, value: null };
          const statements = stNode.field("statements")?.value;
          const gravity = stNode.field("gravity")?.value;
          if (!statements) return { success: true as const, value: null };
          return {
            success: true as const,
            value: prepareEnvironmentMedia.readStagingWater(
              {
                statements,
                ...(gravity !== undefined ? { gravity } : { gravity: { x: 0, y: -9.80665, z: 0 } }),
              },
              environment!.id,
            ),
          };
        }))
      : null;
  const resolveMediaAnchor = (
    targetStage: IAutoMovieCompiledEnvironment | null,
  ) =>
    targetStage === null
      ? undefined
      : (path: readonly [string, ...string[]]): IAutoMovieVector3 | null =>
          request.environment.anchor({ environment: targetStage, path }).value
            ?.frame.position ?? null;
  const mediaOptionsFor = (
    targetStage: IAutoMovieCompiledEnvironment | null,
  ): prepareEnvironmentMedia.IOptions => ({
    ...(targetStage !== null ? { resolveAnchor: resolveMediaAnchor(targetStage) } : {}),
    ...(targetStage !== null ? { placements: targetStage.placements } : {}),
    ...(stagingWaterInfo !== null ? { gravity: stagingWaterInfo.gravity } : {}),
    ...(stagingWaterInfo !== null && stagingWaterInfo.overrides.length > 0
      ? { stagedWaterOverrides: stagingWaterInfo.overrides }
      : {}),
  });
  const environmentMedia: prepareEnvironmentMedia.IHandle | null =
    display && reachable.base && baseDecl !== null
      ? prepareEnvironmentMedia(baseDecl, mediaOptionsFor(stage))
      : null;
  if (environmentMedia !== null) {
    for (const reason of environmentMedia.faults) tell("scene", reason);
  }
  if (baseDecl !== null)
    for (const reason of unsupportedReleases(baseDecl)) tell("scene", reason);

  function anchorOn(
    targetStage: IAutoMovieCompiledEnvironment | null,
    path: IAutoMovieEnvironmentAnchor["path"],
    field: "placement" | "clearance",
  ): IAutoMovieRigidTransform | null {
    return targetStage
      ? (take(
          field,
          field === "placement" ? "The world axes are used." : "The safe point is unavailable.",
          request.environment.anchor({ environment: targetStage, path }),
        )?.frame ?? null)
      : null;
  }
  function anchor(
    path: IAutoMovieEnvironmentAnchor["path"],
    field: "placement" | "clearance",
  ): IAutoMovieRigidTransform | null {
    return anchorOn(stage, path, field);
  }
  const parents: Map<object, IAutoMovieRigidTransform> = new Map();
  const parentPaths: Map<object, IAutoMovieEnvironmentAnchor["path"]> = new Map();
  const activeStations = activePlacementStations(
    placement,
    start,
    held === null ? interval : [held, held],
  );
  for (const station of activeStations) {
    const parentPath: IAutoMovieEnvironmentAnchor["path"] | undefined = cameraParent(
      station,
    );
    if (!parentPath) continue;
    parentPaths.set(station, parentPath);
    if (!baseNeeded) continue;
    const parent = anchor(parentPath, "placement");
    if (parent) parents.set(station, parent);
    else
      tell("placement", "The parent anchor is unavailable. The camera is placed in the axes of the world.");
  }
  const safeAnchorPath: IAutoMovieEnvironmentAnchor["path"] | null =
    clearance.type === "push" && clearance.safe.type === "anchor"
      ? clearance.safe.anchor
      : null;
  const safeAnchor: IAutoMovieRigidTransform | null =
    reachable.base && safeAnchorPath !== null ? anchor(safeAnchorPath, "clearance") : null;
  function cameraBindings(
    riding: prepareRidingPlaces.IPrepared | null,
    safe: IAutoMovieRigidTransform | null,
  ) {
    const parentRides = riding !== null &&
      [...parentPaths.values()].some((path) => riding.ownsAnchor(path));
    const targetRides = riding !== null &&
      [...inputs.environmentTargets.values()].some((targets) =>
        targets.some((target) => riding.ownsAnchor(target.path)),
      );
    return {
      ridingPlaces: riding,
      safeAnchor: safe,
      safeRides: safeAnchorPath !== null && riding?.ownsAnchor(safeAnchorPath) === true,
      targetRides,
      cameraRides: parentRides || targetRides,
    };
  }
  const baseCamera = {
    ...cameraBindings(ridingPlaces, safeAnchor),
    parents,
    environmentPoints: resolveEnvironmentPoints,
  };
  type CameraLayout = typeof baseCamera;

  // Precompile distinct timed environment layouts once when D2 `environmentStates` are active
  // (0 work when absent; 0 layouts compiled during frame sampling). Matches ONLY occurrence paths
  // belonging to this shot's environment and keeps stage, draws, instances, lighting, media,
  // parents, anchors and riding places synchronized on the staging clock (#8919, #9039).
  interface IStateVisual extends CameraLayout {
    readonly stage: IAutoMovieFilmView["environment"];
    readonly draws: readonly IAutoMovieCompilerEnvironment.IDraw[];
    readonly instances: readonly IAutoMovieCompilerEnvironment.IInstances[];
    readonly lighting: IAutoMovieFilmView["lighting"];
    readonly hasPracticalLights: boolean;
    readonly media: prepareEnvironmentMedia.IHandle | null;
    readonly crowds: prepareCrowdViews.IPrepared | null;
  }
  interface IStateTracks {
    readonly carryLights: ReturnType<typeof prepareCarriedLights>;
    readonly materials: (second: number, side?: AutoMovieCompilerSide) => readonly IAutoMovieFilmView.ISurface[];
    readonly pictures: (
      second: number,
      side: AutoMovieCompilerSide | undefined,
      onError?: (error: IFilmFinding) => void,
    ) => readonly IAutoMovieFilmView.IGraphic[];
    readonly burn: ReturnType<typeof prepareFlames>;
    readonly hasFlames: boolean;
  }
  /** The crowds of the scene in one of its layouts. Null when a picture shows none. */
  function crowdsIn(
    targetStage: IAutoMovieCompiledEnvironment | null,
    riding: prepareRidingPlaces.IPrepared | null,
  ): prepareCrowdViews.IPrepared | null {
    const declared = binding.scenePopulations;
    if (!display || !declared?.length || !stages.populations) return null;
    const replaced: ReadonlySet<string> = new Set(
      Array.from(activePlayed.placed.values(), ({ path }) => JSON.stringify(path)),
    );
    const ownerOf = prepareReplacedOwner(replaced.size === 0 ? [] :
      (targetStage?.placements ?? []).filter(({ path }) => replaced.has(JSON.stringify(path))));
    /** The innermost part of the riding place of a path that a body stands for. Without one the place never moves. */
    const rideOf = (path: readonly string[]) =>
      riding?.carriersForPath(path).find(({ part }) => replaced.has(JSON.stringify(part)));
    const { crowds, errors, warnings } = stages.populations({
      scene: binding.scene,
      declared,
      bodies: activePlayed.names.bodies,
      environment: environment && targetStage && { id: environment.id, compiled: targetStage },
      rides: (path): boolean => ownerOf(path) !== null || rideOf(path) !== undefined,
    });
    found.errors.push(...errors);
    found.warnings.push(...warnings);
    if (textures)
      for (const { crowd } of crowds)
        for (const model of crowd.models.values()) textures.model(model);
    return crowds.length === 0 ? null : prepareCrowdViews(crowds, ownerOf, (model) =>
      take("scene", "The seats on this placement go with its root.",
        request.model.product(model, { type: "affordances" })) ?? [],
      (path, place) => findCarrierLink(activePlayed, path, place),
      (path) => {
        const ride = rideOf(path);
        return ride
          ? findCarrierLink(activePlayed, ride.part, ride.port === null ? null : { id: ride.port })
          : null;
      });
  }
  const timedVisuals = new Map<IStages.ILayout, IStateVisual>();
  for (const layout of layouts) prepareState(layout);
  for (const issue of multiGroundStateIssues(binding, played.motion)) {
    found.errors.push(filmFinding(
      "film.prepare",
      "edit",
      ["scene", "environment"],
      issue.key,
      "One environment ground body whose timed states the scene can draw",
      `Timed environment state for ${issue.key} targets ground "${issue.root}" among several grounds of the scene (${issue.grounds.join(", ")}); the scene draws one environment layout, so this state cannot be shown.`,
      "Select one environment ground body for the scene or change the environment declaration instead.",
    ));
  }
  function prepareState(layout: IStages.ILayout): void {
    const declForState: IAutoMovieEnvironmentDeclaration = layout.declaration;
    const compiled = take("scene", "The environment state layout is unavailable.", layout.result);
    const visible = reachable.timed.has(layout);
    if (compiled && (visible || layout === heldLayout) && !timedVisuals.has(layout)) {
      const stateDraws = display && visible
        ? (take(
            "scene",
            "The environment state is drawn without its surfaces.",
            stages.display(compiled),
          ) ?? [])
        : [];
      const stateInstances =
        display && visible && typeof request.environment.instances === "function"
          ? (take(
              "scene",
              "The environment state is drawn without its instanced sets.",
              stages.instances(compiled),
            ) ?? [])
          : [];
      const stateLighting = display && visible
        ? resolveLightingFor(compiled, true)
        : null;
      const stateHasPractical = hasPracticalEmitters(stateLighting);
      const stateMedia = display && visible
        ? prepareEnvironmentMedia(declForState, mediaOptionsFor(compiled))
        : null;
      if (stateMedia !== null) {
        for (const reason of stateMedia.faults) tell("scene", reason);
      }
      const stateRiding = prepareRidingPlaces(
        declForState,
        compiled,
        excludedRides,
        bindRiding,
      );
      if (stateRiding !== null) {
        for (const reason of stateRiding.findings) tell("scene", reason);
      }
      const stateParents: Map<object, IAutoMovieRigidTransform> = new Map();
      if (parentPaths.size > 0) {
        for (const [station, path] of parentPaths) {
          const p = anchorOn(compiled, path, "placement");
          if (p !== null) stateParents.set(station, p);
          else tell("placement", "The parent anchor is unavailable. The camera is placed in the axes of the world.");
        }
      }
      const stateEnvPoints = pointReaders.get(layout);
      timedVisuals.set(layout, {
        stage: compiled,
        draws: stateDraws,
        instances: stateInstances,
        lighting: stateLighting,
        hasPracticalLights: stateHasPractical,
        media: stateMedia,
        ...cameraBindings(
          stateRiding,
          !visible || safeAnchorPath === null ? null : anchorOn(compiled, safeAnchorPath, "clearance"),
        ),
        crowds: visible ? crowdsIn(compiled, stateRiding) : null,
        parents: stateParents,
        environmentPoints: stateEnvPoints,
      });
    }
  }
  function activeStateAt(
    stagingSecond: number,
    side?: AutoMovieCompilerSide,
  ): IStateVisual | null {
    if (!hasTimedStates) return null;
    const layout = selectTimedLayout(timedSpans, stagingSecond, side);
    return layout ? timedVisuals.get(layout) ?? null : null;
  }

  function cameraLayoutAt(second: number, side?: AutoMovieCompilerSide): CameraLayout {
    return activeStateAt(second, side) ?? baseCamera;
  }

  function ridingTableAt(
    layout: CameraLayout,
    sample: ISceneReader.ISample | null,
  ): prepareRidingPlaces.IPosedTable | null {
    return sample && layout.ridingPlaces && (layout.cameraRides || layout.safeRides)
      ? layout.ridingPlaces.poseTableAt(sample.moved)
      : null;
  }

  function posedCameraSample(
    sample: ICameraSample,
    table: prepareRidingPlaces.IPosedTable | null,
    layout: CameraLayout,
  ): ICameraSample {
    const basePoints = layout.environmentPoints ?? sample.environmentPoints;
    if (basePoints === undefined) return sample;
    if (table === null || table.deltas === null || !layout.targetRides) {
      return basePoints === sample.environmentPoints
        ? sample
        : { ...sample, environmentPoints: basePoints };
    }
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
    baseParents: Map<object, IAutoMovieRigidTransform>,
  ): Map<object, IAutoMovieRigidTransform> {
    if (table === null || table.deltas === null || baseParents.size === 0) {
      return baseParents;
    }
    const posedParents: Map<object, IAutoMovieRigidTransform> = new Map();
    for (const [station, restFrame] of baseParents) {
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
    table: prepareRidingPlaces.IPosedTable | null,
    layout: CameraLayout,
  ): IAutoMovieResolvedCamera | null {
    return through(sample.filmSecond, sample.side)?.evaluate(
      posedCameraSample(sample, table, layout),
      activeParentsFor(table, layout.parents),
      (key) => take("placement", "This camera placement is unavailable.", queries.placement(request, key)),
    ) ?? null;
  }
  const openingSecond: number = held ?? interval[0];
  const opening: ISceneReader.ISample | null = scene.read(openingSecond);
  const openingState = cameraLayoutAt(openingSecond);
  const openingTable = ridingTableAt(openingState, opening);
  // A camera that follows nobody has its place without a pose of the scene.
  const initial: IAutoMovieResolvedCamera | null = desired(
    opening?.camera ?? { filmSecond: openingSecond, ...NOBODY },
    openingTable,
    openingState,
  );
  const rests: boolean =
    held !== null || (placement.type === "fixed" &&
      !baseCamera.cameraRides && !(hasTimedStates && parentPaths.size > 0));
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
  const pushLinks = clearance.type === "push" ? new Set<ReturnType<IStagedScene["links"]>>() : null;
  if (clearance.type === "push" && pushLinks) {
    const { safe } = clearance;
    const excluded = new Set<number>();
    if (safe.type === "frame" && samples.length)
      for (const id of namedBodies(safe.frame)) {
        const body = activePlayed.names.bodies.get(id);
        if (body !== undefined) excluded.add(body);
      }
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
      const layout = sample === opening ? openingState : cameraLayoutAt(second);
      const sampleTable = sample === opening ? openingTable : ridingTableAt(layout, sample);
      const pose: IAutoMovieResolvedCamera | null = fixed ??
        (sample === opening ? initial : desired(sample.camera, sampleTable, layout));
      if (!pose)
        return give("placement", "The intended camera has no place there.");
      const from: IAutoMovieVector3 | null = safe.type === "anchor"
        ? (layout.safeAnchor === null
            ? null
            : layout.safeRides && safeAnchorPath !== null && sampleTable !== null
              ? sampleTable.transformFrame(safeAnchorPath, layout.safeAnchor).position
              : layout.safeAnchor.position)
        : targetPoint(inputs, posedCameraSample(sample.camera, sampleTable, layout), safe);
      if (!from) return give("clearance", "The safe point is unavailable.");
      sweep = sample.sweep({
        from,
        to: pose.position,
        excluded,
      });
      const position: IAutoMovieVector3 | null = sweep &&
        pushPosition(from, pose.position, sweep);
      return position
        ? { second, position, sweep }
        : give("clearance", "The safe point is blocked.");
    }
    for (const second of samples) {
      const links = activePlayed.links(second);
      if (!pushLinks.has(links)) {
        pushLinks.add(links);
        gather(found, links);
      }
      pushes.push(push(second));
    }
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
    side: AutoMovieCompilerSide | undefined,
    table: prepareRidingPlaces.IPosedTable | null,
    layout: CameraLayout,
    receipt?: Parameters<IShotReader["read"]>[2],
  ): IAutoMovieResolvedCamera | null {
    let pose: IAutoMovieResolvedCamera | null =
      fixed ?? (!side && second === openingSecond ? initial : null);
    if (!pose) {
      pose = evaluate(
        posedCameraSample(sample, table, layout),
        activeParentsFor(table, layout.parents),
        placeCamera,
      );
    }
    if (!pose) return null;
    const push = pushAt(second, side);
    if (receipt) receipt.push = push;
    return { ...pose, position: push?.position ?? pose.position };
  }
  function camera(
    second: number,
    side?: AutoMovieCompilerSide,
  ): ReturnType<IShotReader["camera"]> {
    request.work?.()?.debit("operations");
    if (!covers(second))
      return nothing("source", "The requested pose lies outside the source.");
    let sample: ICameraSample = {
      filmSecond: second,
      ...(side ? { side } : {}),
      ...NOBODY,
    };
    let table: prepareRidingPlaces.IPosedTable | null = null;
    const layout = cameraLayoutAt(second, side);
    if (fixed === null && layout.cameraRides) {
      const full: ISceneReader.ISample | null = scene.read(second, side);
      if (!full)
        return nothing("source", "The requested pose or limit is unavailable.");
      sample = full.camera;
      table = ridingTableAt(layout, full);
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
      layout,
    );
    return pose
      ? { success: true, value: { camera: pose, projection: at.projection } }
      : nothing("placement", unresolved);
  }
  function follow(
    second: number,
    side?: AutoMovieCompilerSide,
  ): ICameraSample | null {
    const layout = cameraLayoutAt(second, side);
    const full = layout.targetRides ? scene.read(second, side) : null;
    return posedCameraSample(
      full?.camera ?? activePlayed.follow(second, side),
      ridingTableAt(layout, full),
      layout,
    );
  }

  // Select demanded occurrences via the shared per-stage spatial index BEFORE
  // materializing rest draws/instances (`#8945`), retaining unknown bounds,
  // shadow/reflection/probe/panoramic/contact/sound/cue demands conservatively.
  let draws: IAutoMovieFilmView["draws"] = [];
  let instances: NonNullable<IAutoMovieFilmView["instances"]> = [];
  let keptPlacementIds: ReadonlySet<string> | null = null;
  let knownStagePlacementIds: ReadonlySet<string> | null = null;
  if (stage && display && reachable.base) {
    let skipEmptyDisplay: boolean = false;
    const stagePlacements: readonly IAutoMovieEnvironment.IPlacement[] =
      Array.isArray(stage.placements) ? stage.placements : [];
    // A union of isolated frusta cannot bound an interpolated camera or lens.
    const canSpatiallyCull: boolean =
      fixed !== null && !adjust && pushes.length === 0 && binding.sceneSky === undefined &&
      stagePlacements.length > 0 &&
      stagePlacements.every(
        (p): boolean =>
          typeof p.id === "string" &&
          (p.bounds === null ||
            (p.bounds !== undefined &&
              p.bounds.min !== undefined &&
              p.bounds.max !== undefined)),
      );
    if (canSpatiallyCull) {
      const sharedIndex = stages.occurrenceIndex
        ? stages.occurrenceIndex(stage)
        : AutoMovieGeometryEnvironment.prepareOccurrenceIndex(stagePlacements);
      const needsOffscreen = lighting !== null &&
        (lighting.image !== null ||
          lighting.lights.some(({ light }) => light.castShadow === true));
      const view = needsOffscreen ? null : camera(Math.max(start, interval[0]));
      const frustumBox: IAutoMovieWorldBounds | null = view?.success
        ? shotDemandBounds.cameraFrustumWorldBounds([view.value])
        : null;
      const demandPasses: selectShotOccurrences.IProps["passes"] =
        frustumBox === null
          ? [{ kind: "panoramic", volume: null }]
          : [{ kind: "beauty", volume: frustumBox }];
      const selected = selectShotOccurrences({
        stage,
        draws: [],
        passes: demandPasses,
        index: sharedIndex,
      });
      const mustKeepIds: Set<string> = new Set(selected.keptIds);
      for (const cue of shot.flames ?? []) mustKeepIds.add(cue.node);
      for (const track of shot.practicalSurfaces ?? []) mustKeepIds.add(track.node);
      for (const track of shot.surfaceGraphics ?? []) mustKeepIds.add(track.node);
      if (lighting !== null) {
        for (const item of lighting.lights) {
          if (item.practical !== null && item.practical !== undefined) {
            mustKeepIds.add(item.practical.entryId);
          }
        }
      }
      for (const placedBody of played.placed.values()) {
        mustKeepIds.add(placedBody.id);
      }
      // A bound at rest does not enclose the child's path on its carrier.
      if (ridingPlaces?.ridingCount)
        for (const item of stagePlacements)
          if (ridingPlaces.ownsAnchor(item.path)) mustKeepIds.add(item.id);
      if (mustKeepIds.size === 0) {
        skipEmptyDisplay = true;
      } else if (mustKeepIds.size < stage.placements.length) {
        keptPlacementIds = mustKeepIds;
      }
    }
    if (!skipEmptyDisplay) {
      const rawDraws =
        take("scene", "The environment is drawn without its surfaces.", stages.display(stage)) ?? [];
      if (keptPlacementIds !== null) {
        knownStagePlacementIds = new Set(
          stage.placements.map((p) => p.id),
        );
        draws = rawDraws.filter(
          (d): boolean =>
            keptPlacementIds!.has(d.placement) || !knownStagePlacementIds!.has(d.placement),
        );
      } else {
        draws = rawDraws;
      }
    }
    instances =
      typeof request.environment.instances === "function"
        ? take(
            "scene",
            "The environment is drawn without its instanced sets.",
            stages.instances(stage),
          ) ?? []
        : [];
  }
  const cues: NonNullable<typeof shot.flames> = display
    ? (shot.flames ?? [])
    : [];
  const placements: readonly IAutoMovieEnvironment.IPlacement[] =
    stage?.placements ?? [];
  const screenContext: surfaceGraphics.IScreenContext | undefined =
    display
      ? collectShotScreenContext(
          request,
          binding,
          end - start,
          found,
          knownShots,
          span?.entry.entryId,
        )
      : undefined;
  // Intersect each held material interval with all layouts it reaches.
  const keyOwners = display && hasTimedStates ? shot.practicalSurfaces?.map(({ keys }) => {
    const valid: number[] = [];
    let previous = -Infinity;
    const owners = keys.map(({ time }, index) => {
      if (!(time >= 0 && time > previous && time < end - start)) return null;
      previous = time;
      valid.push(index);
      return new Set<IStateVisual | null>();
    });
    let key = 0;
    for (const [cut, from] of cuts.entries()) {
      const to = cuts[cut + 1] ?? clipLast;
      const layout = cutLayouts[cut];
      const visual = layout ? timedVisuals.get(layout)! : null;
      while (key + 1 < valid.length && keys[valid[key + 1]!]!.time <= from - start) ++key;
      if (valid.length) owners[valid[key]!]!.add(visual);
      while (key + 1 < valid.length && keys[valid[key + 1]!]!.time < to - start)
        owners[valid[++key]!]!.add(visual);
    }
    return owners;
  }) : undefined;
  let firstLayout = true;
  const prepareTracks = (
    layoutDraws: readonly IAutoMovieCompilerEnvironment.IDraw[],
    layoutPlacements: readonly IAutoMovieEnvironment.IPlacement[],
    layoutLighting: IAutoMovieFilmView["lighting"],
    findings: IFindings,
    owner: IStateVisual | null,
  ): IStateTracks => {
    const resolved = resolveShotFlames(cues, layoutDraws, layoutPlacements, layoutLighting, end - start);
    for (const fault of resolved.errors)
      findings.errors.push({ ...fault, reason: `${fault.reason} The flame is left out.` });
    const burningResolved = resolved.burning;
    const burning: typeof cues = burningResolved.map(({ cue }) => cue);
    for (const { cue: { id, node, emitter }, site } of burningResolved) {
      const body: number | null = stagedBody(played, node);
      if (
        site.rides !== undefined &&
        body !== null &&
        !(played.carriedSite ? played.carriedSite(body, site) : carrySite(played, body, site))
      ) findings.errors.push(finding("flames",
        `The rig of the body that stands for "${node}" has no contact "${emitter}". The flame "${id}" burns where that contact is at rest.`));
    }
    const materials = gather(
      findings,
      practicalMaterials(display ? shot : {}, layoutDraws, end - start, keyOwners && ((i, j) => {
        const owners = keyOwners[i]?.[j];
        if (owners === null) return "invalid";
        return owners?.has(owner) ?? true;
      }), firstLayout),
    )!;
    firstLayout = false;
    const pictures = gather(
      findings,
      surfaceGraphics(display ? shot : {}, layoutDraws, end - start, screenContext, admitFonts),
    )!;
    return {
      materials,
      pictures,
      carryLights: prepareCarriedLights(layoutDraws, layoutPlacements, resolved),
      burn: prepareFlames(burning, layoutDraws, layoutPlacements, layoutLighting, burningResolved),
      hasFlames: burning.length > 0,
    };
  };
  const hasPracticalLights: boolean = hasPracticalEmitters(lighting);
  let baseTracksCandidate: IStateTracks | undefined;
  if (reachable.base) {
    const baseFindings: IFindings = { errors: [], warnings: [] };
    const prepared = prepareTracks(
      draws,
      placements,
      lighting,
      baseFindings,
      null,
    );
    baseTracksCandidate = prepared;
    found.errors.push(...baseFindings.errors);
    found.warnings.push(...baseFindings.warnings);
  }
  const stateTracks = new Map<IStateVisual, IStateTracks>();
  for (const [layout, visual] of timedVisuals.entries()) {
    if (!reachable.timed.has(layout)) continue;
    const stateFindings: IFindings = { errors: [], warnings: [] };
    const prepared = prepareTracks(
      visual.draws,
      visual.stage?.placements ?? [],
      visual.lighting,
      stateFindings,
      visual,
    );
    stateTracks.set(visual, prepared);
    found.errors.push(...stateFindings.errors);
    found.warnings.push(...stateFindings.warnings);
  }
  if (baseTracksCandidate === undefined) {
    const fallbackVisual = stateTracks.keys().next().value as IStateVisual | undefined;
    if (fallbackVisual !== undefined) {
      baseTracksCandidate = stateTracks.get(fallbackVisual)!;
    } else {
      const fallbackFindings: IFindings = { errors: [], warnings: [] };
      const prepared = prepareTracks(draws, placements, lighting, fallbackFindings, null);
      baseTracksCandidate = prepared;
      found.errors.push(...fallbackFindings.errors);
      found.warnings.push(...fallbackFindings.warnings);
    }
  }
  const baseTracks: IStateTracks = baseTracksCandidate!;

  const baseVisual: IStateVisual = {
    stage,
    draws,
    instances,
    lighting,
    hasPracticalLights,
    media: environmentMedia,
    ...baseCamera,
    crowds: reachable.base ? crowdsIn(stage, ridingPlaces) : null,
  };
  if (textures) {
    for (const { selection } of binding.models) {
      const publication: IAutoMovieModelPublication | null = take(
        "scene",
        "The staged model's image bindings are unavailable.",
        request.model.compile(selection),
      );
      if (publication) textures.model(publication.model);
    }
    if (reachable.base) textures.visual(shot, baseVisual);
    for (const visual of stateTracks.keys()) textures.visual(shot, visual);
  }
  function visualAt(
    stagingSecond: number,
    side?: AutoMovieCompilerSide,
  ): IStateVisual {
    return activeStateAt(stagingSecond, side) ?? baseVisual;
  }

  // Physical scene sky (`#8924`): constant skies evaluate ONCE per shot.
  const authoredDirectionalLights: readonly IAutoMovieDirectionalLight[] =
    lighting === null
      ? []
      : lighting.lights
          .map((item) => item.light)
          .filter(
            (l): l is IAutoMovieDirectionalLight => l.type === "directional",
          );
  const skyHandle =
    display && binding.sceneSky !== undefined
      ? prepareSceneSky({
          sky: binding.sceneSky,
          ...(baseDecl?.northBearingDeg === undefined
            ? {}
            : { northBearingDeg: baseDecl.northBearingDeg }),
          authoredLights: authoredDirectionalLights,
          authoredImage:
            lighting?.image?.image !== undefined && lighting.image.image !== null
              ? (typeof lighting.image.image === "string"
                  ? lighting.image.image
                  : "authored-image")
              : null,
        })
      : null;
  if (skyHandle !== null && skyHandle.constant) {
    const initialSky = skyHandle.read(start);
    for (const f of initialSky.findings) {
      tell("lightSet", `${f.path}: ${f.reason}`);
    }
  }
  const hasSceneMedia: boolean =
    display &&
    binding.sceneMedia !== undefined &&
    binding.sceneMedia.length > 0;

  function applySkyToLighting(
    baseLighting: IAutoMovieFilmView["lighting"],
    stagingSecond: number,
    readErrors: IFilmFinding[],
  ): IAutoMovieFilmView["lighting"] {
    if (skyHandle === null) return baseLighting;
    const skyState = skyHandle.read(stagingSecond);
    if (!skyHandle.constant) {
      for (const f of skyState.findings) {
        readErrors.push(finding("lightSet", `${f.path}: ${f.reason}`));
      }
    }
    const derivedEmitters: IAutoMovieEnvironmentLightSet.IEmitter[] = [];
    for (const src of skyState.sources) {
      if (src.authoredOverride) continue;
      derivedEmitters.push({
        light: {
          id: src.id,
          type: "directional",
          color: src.color,
          intensity: src.illuminance,
          transform: {
            translation: { x: 0, y: 0, z: 0 },
            rotation: shotDemandBounds.rotationFromPlusZTo(src.direction),
            scale: { x: 1, y: 1, z: 1 },
          },
          castShadow: true,
        },
        practical: null,
        channels: [],
      });
    }
    if (derivedEmitters.length === 0) return baseLighting;
    if (baseLighting === null) {
      return { lights: derivedEmitters, image: null };
    }
    return {
      ...baseLighting,
      lights: [...baseLighting.lights, ...derivedEmitters],
    };
  }

  const { canPoseStage, resolvePosedStageAt } = prepareStagePoses(
    request, stages, activePlayed, (second, side) => visualAt(second, side).stage,
    { first: Math.max(start, interval[0]), last: Math.min(end, interval[1]), timedSpans: activeTimedSpans, display },
  );

  function stageAt(
    second: number,
    side?: AutoMovieCompilerSide,
  ): IAutoMovieFilmView["environment"] {
    return resolvePosedStageAt(second, side).stage;
  }

  function posedPlacementsAt(
    second: number,
    side?: AutoMovieCompilerSide,
  ): ReadonlySet<string> | undefined {
    return resolvePosedStageAt(second, side).posedPlacementIds ?? undefined;
  }

  // A shot lends its immutable draw and instance lists to each picture. Keep
  // only the last selection, even when a continuous pose creates new layouts.
  const timed = activePlayed.timedReplaces;
  let lastSelection: {
    readonly draws: IStateVisual["draws"];
    readonly instances: IStateVisual["instances"];
    readonly layout: IStateVisual["stage"];
    readonly posed: boolean;
    readonly trim: boolean;
    readonly from: number;
    readonly until: number;
    readonly visibleDraws: IStateVisual["draws"];
    readonly visibleInstances: IStateVisual["instances"];
  } | undefined;

  function read(
    second: number,
    side?: AutoMovieCompilerSide,
    receipt?: Parameters<IShotReader["read"]>[2],
  ): ReturnType<IShotReader["read"]> {
    request.work?.()?.debit("operations");
    if (!covers(second))
      return nothing("source", "The requested pose lies outside the source.");
    const sample: ISceneReader.ISample | null = scene.read(second, side);
    if (!sample)
      return nothing("source", "The requested pose or limit is unavailable.");
    const at: ILens | null = through(second, side);
    if (!at) return nothing("lens", BLIND);
    const activeVisual: IStateVisual = visualAt(second, side);
    const activeTracks: IStateTracks =
      activeVisual === baseVisual ? baseTracks : stateTracks.get(activeVisual) ?? baseTracks;
    const activeRiding = activeVisual.ridingPlaces;
    const activeHasRiding: boolean =
      activeRiding !== null && activeRiding.ridingCount > 0;
    const moved: readonly ISceneReader.IMoved[] =
      activeTracks.hasFlames || activeVisual.hasPracticalLights || activeHasRiding ||
      activeVisual.crowds?.rides === true
        ? sample.moved
        : [];
    const movedIndex =
      moved.length > 0 && (activeTracks.hasFlames || activeVisual.hasPracticalLights)
        ? indexMovedPlacements(moved)
        : undefined;
    const view = sample.view();
    const posedEnvResult: IPosedStageResult = canPoseStage
      ? resolvePosedStageAt(second, side, view.staged.sample)
      : { stage: activeVisual.stage, posedPlacementIds: null };
    const posed = activeHasRiding
      ? activeRiding!.poseAt(moved, posedEnvResult.stage)
      : {
          stage: posedEnvResult.stage,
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
      activeVisual,
      receipt,
    );
    if (!pose) return nothing("placement", unresolved);
    const focused: ReturnType<NonNullable<typeof focusAt>> = focusAt &&
      focusAt(
        posedCameraSample(sample.camera, posed.table, activeVisual),
        pose,
        second - start,
      );
    const sharp: boolean = !focused || focused.depth <= 0;
    const fire: ReturnType<ReturnType<typeof prepareFlames>> = activeTracks.hasFlames
      ? activeTracks.burn(second - start, side, moved, posed.table, movedIndex)
      : { flames: [], lighting: activeVisual.lighting };
    const flameLighting: IAutoMovieFilmView["lighting"] = fire.lighting;
    const posedStage: IAutoMovieFilmView["environment"] = posed.stage;
    const observed: IFindings = { errors: [], warnings: [] };
    if (posedEnvResult.pose)
      take("scene", "The environment keeps its rest pose.", posedEnvResult.pose, observed);
    if ("publication" in posed && posed.publication)
      take("scene", "The riding child keeps its earlier frame.", posed.publication, observed);
    const readErrors: IFilmFinding[] = observed.errors;
    const activeGraphics: readonly IAutoMovieFilmView.IGraphic[] = activeTracks.pictures(
      second - start,
      side,
      (err: IFilmFinding): void => void readErrors.push(err),
    );
    const envMediaList: readonly IAutoMovieMedium[] | undefined =
      activeVisual.media !== null
        ? activeVisual.media.mediaAt(pose.position, second)
        : undefined;
    let combinedMedia: readonly IAutoMovieMedium[] | undefined = envMediaList;
    if (hasSceneMedia) {
      const stagedSample = view.staged.sample;
      const sceneMediaResult = prepareSceneMedia({
        media: binding.sceneMedia!,
        seconds: second,
        readCarrier: (bodyId: string): IAutoMovieRigidTransform | null => {
          const bodyIndex: number | undefined =
            activePlayed.names.bodies.get(bodyId);
          if (bodyIndex === undefined) return null;
          const body = stagedSample.bodies[bodyIndex];
          if (body === undefined || body.type !== "present") return null;
          return AutoMovieKinematicsStagedSampling.linkFrame(body, 0);
        },
      });
      for (const f of sceneMediaResult.findings) {
        readErrors.push(finding("scene", `${f.path}: ${f.reason}`));
      }
      combinedMedia =
        envMediaList === undefined
          ? sceneMediaResult.media
          : [...envMediaList, ...sceneMediaResult.media];
    }
    // Filter out static rest draws and instance transforms of replaced placements:
    // unconditional replacements from the start, timed ones from their resolved takeover
    // instant (`#9052`, `#8925`).
    let activeDraws: readonly IAutoMovieCompilerEnvironment.IDraw[] =
      activeVisual.draws;
    let activeInstances = activeVisual.instances;
    let instanceLayout = activeVisual.stage;
    let trim = false;
    if (
      display &&
      posedEnvResult.posedPlacementIds !== null &&
      posedEnvResult.stage !== null
    ) {
      const posedRawDraws = take("scene", "The environment keeps its rest surfaces.",
        stages.display(posedEnvResult.stage), observed);
      if (typeof request.environment.instances === "function") {
        const posedSets = take("scene", "The environment keeps its rest instances.",
          stages.instances(posedEnvResult.stage), observed);
        if (posedSets) {
          activeInstances = posedSets;
          instanceLayout = posedEnvResult.stage;
        }
      }
      if (posedRawDraws !== null && posedRawDraws !== undefined) {
        activeDraws = posedRawDraws;
        trim = activeVisual === baseVisual && keptPlacementIds !== null && knownStagePlacementIds !== null;
      }
    }
    if (trim || unconditionalReplacedIds.size > 0 || (timed?.size ?? 0) > 0) {
      const hasPose = posedEnvResult.posedPlacementIds !== null;
      const prior = lastSelection;
      // The right limit owns a takeover. The left limit still belongs to
      // the preceding interval, including when several pickups coincide.
      if (prior && prior.draws === activeDraws && prior.instances === activeInstances &&
          prior.layout === instanceLayout && prior.posed === hasPose && prior.trim === trim &&
          (side === "left" ? second > prior.from && second <= prior.until
            : second >= prior.from && second < prior.until)) {
        activeDraws = prior.visibleDraws;
        activeInstances = prior.visibleInstances;
      } else {
        let from = -Infinity;
        let until = Infinity;
        let withTakeovers: Set<string> | undefined;
        if (timed) for (const [placementId, entry] of timed) {
          if (entry.placement.release && hasPose) continue;
          if (side === "left" ? second > entry.from : second >= entry.from) {
            from = Math.max(from, entry.from);
            withTakeovers ??= new Set(unconditionalReplacedIds);
            withTakeovers.add(placementId);
          } else until = Math.min(until, entry.from);
        }
        const removed = withTakeovers ?? unconditionalReplacedIds;
        const visibleDraws = trim || removed.size > 0
          ? activeDraws.filter(({ placement }) =>
              (!trim || keptPlacementIds!.has(placement) || !knownStagePlacementIds!.has(placement)) &&
              !removed.has(placement))
          : activeDraws;
        let visibleInstances = activeInstances;
        if (removed.size > 0 && activeInstances.length > 0) {
          const owners = ownersOf(instanceLayout, activeInstances);
          visibleInstances = activeInstances.flatMap((set, setIndex) => {
            const transforms = set.transforms.filter((_, index) => {
              const owner = owners[setIndex]![index];
              return owner === undefined || !removed.has(owner);
            });
            return transforms.length === 0 ? [] : transforms.length === set.transforms.length
              ? [set]
              : [{ ...set, transforms }];
          });
        }
        lastSelection = {
          draws: activeDraws, instances: activeInstances, layout: instanceLayout,
          posed: hasPose, trim, from, until, visibleDraws, visibleInstances,
        };
        activeDraws = visibleDraws;
        activeInstances = visibleInstances;
      }
    }
    const carriedLighting: IAutoMovieFilmView["lighting"] =
      activeVisual.hasPracticalLights ||
      (activeHasRiding && flameLighting !== null)
        ? activeTracks.carryLights(
            flameLighting,
            moved,
            posed.table,
            movedIndex,
          )
        : flameLighting;
    const finalLighting: IAutoMovieFilmView["lighting"] = applySkyToLighting(
      carriedLighting,
      second,
      readErrors,
    );
    return conclude<IAutoMovieFilmView | null>({
      shotId: shot.id, shotSecond: second - start, ...view,
      practicalSurfaces: activeTracks.materials(second - start, side),
      surfaceGraphics: activeGraphics, fonts: shot.fonts ?? [],
      environment: posedStage,
      ...(posedStage && {
        environmentChanges: hasTimedStates || canPoseStage || Boolean(activePlayed.timedReplaces?.size),
        ...(activeHasRiding && { ridingLayoutKey: posedEnvResult.stage?.key }),
      }),
      draws: activeDraws,
      ...(activeInstances.length === 0 ? {} : { instances: activeInstances }),
      ...(display && (binding.scenePopulations?.length ?? 0) > 0 && {
        populations: activeVisual.crowds?.read(second, moved, posed.table) ?? [],
        populationsChange: hasTimedStates,
      }),
      ...(activeHasRiding ? { ridingPlacementDeltas: posed.placementDeltas } : {}),
      ...(combinedMedia === undefined ? {} : { media: combinedMedia }),
      camera: pose, projection: at.projection,
      lens: at.lens, settings: at.settings, ...at.optics,
      ...(sharp ? { focus: at.projection.far, focusPoint: null, pupilDiameter: 0 } : { focus: focused!.depth, focusPoint: focused!.point }),
      flames: fire.flames,
      lighting: finalLighting,
    }, { errors: [...at.errors, ...readErrors, ...(focusAt && sharp ?
      [finding("focus", "Focus must lie in front of the actual camera. Everything is drawn sharp.")] : [])], warnings: observed.warnings });
  }
  function probe(
    second: number,
    side?: AutoMovieCompilerSide,
  ): IFilmResult<true, true | null> {
    const result = readFocus(second, side);
    if (result.success) return { ...result, value: true };
    return { ...result, value: result.value === null ? null : true };
  }
  function focusSample(second: number, side?: AutoMovieCompilerSide) {
    // A display read can also report a failed pose, publication, graphic,
    // medium or sky. Let inspection collect those occurrences in full.
    if (canPoseStage || hasSceneMedia || (skyHandle && !skyHandle.constant) ||
      shot.surfaceGraphics?.length || cameraLayoutAt(second, side).ridingPlaces?.ridingCount)
      return undefined;
    return readFocus(second, side);
  }
  function readFocus(
    second: number,
    side?: AutoMovieCompilerSide,
  ): IFilmResult<IShotReader.IFocus, IShotReader.IFocus | null> {
    request.work?.()?.debit("operations");
    if (!covers(second))
      return nothing("source", "The requested pose lies outside the source.");
    let camSample: ICameraSample | null;
    let table: prepareRidingPlaces.IPosedTable | null = null;
    const layout = cameraLayoutAt(second, side);
    if (fixed === null && layout.cameraRides) {
      const full: ISceneReader.ISample | null = scene.read(second, side);
      if (!full)
        return nothing("source", "The requested pose or limit is unavailable.");
      camSample = full.camera;
      table = ridingTableAt(layout, full);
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
      layout,
    );
    if (!pose) return nothing("placement", unresolved);
    const followed = posedCameraSample(camSample, table, layout);
    const focused: ReturnType<NonNullable<typeof focusAt>> = focusAt &&
      focusAt(followed, pose, second - start);
    const sharp: boolean = !focused || focused.depth <= 0;
    return conclude<IShotReader.IFocus | null>({
      camera: pose,
      followed,
      projection: at.projection,
      lens: at.lens,
      settings: at.settings,
      ...at.optics,
      ...(sharp
        ? { focus: at.projection.far, focusPoint: null, pupilDiameter: 0 }
        : { focus: focused!.depth, focusPoint: focused!.point }),
    }, {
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
  let eventDeclarations: Map<string, NonNullable<IBinding["shot"]["events"]>[number]> | undefined;
  if (retainSource) {
    if (shot.events?.length) {
      eventDeclarations = new Map();
      for (const event of shot.events)
        if (!eventDeclarations.has(event.id)) eventDeclarations.set(event.id, event);
    }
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
  const hasBackdropLimits: boolean =
    ((binding.backdropLimits?.size ?? 0) > 0 ||
      (binding.backdropPatterns?.length ?? 0) > 0) &&
    stage !== null;
  if (hasBackdropLimits) {
    const resolveBackdropLimit = (
      path: readonly string[],
    ): number | undefined => {
      if (binding.backdropLimits !== undefined) {
        const byJson: number | undefined = binding.backdropLimits.get(
          JSON.stringify(path),
        );
        if (byJson !== undefined) return byJson;
        if (path.length === 1) {
          const byRoot: number | undefined = binding.backdropLimits.get(path[0]!);
          if (byRoot !== undefined) return byRoot;
        }
      }
      if (binding.backdropPatterns !== undefined) {
        for (const pat of binding.backdropPatterns) {
          if (pat.segments.length !== path.length) continue;
          let matched: boolean = true;
          for (let i: number = 0; i < path.length; ++i) {
            const seg: string | null = pat.segments[i]!;
            if (seg !== null && seg !== path[i]) {
              matched = false;
              break;
            }
          }
          if (matched) return pat.limit;
        }
      }
      return undefined;
    };
    const backdrops: checkShotBackdropDistance.IBackdrop[] = [];
    for (const item of stage!.placements) {
      if (!item.bounds) continue;
      const limit: number | undefined = resolveBackdropLimit(item.path);
      if (limit === undefined) continue;
      backdrops.push({
        id: item.path.length === 1 ? item.path[0]! : item.id,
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
  if (display && (shot.surfaceGraphics?.length ?? 0) > 0) {
    const hasImageLayer: boolean = shot.surfaceGraphics!.some((track) =>
      track.keys.some((key) =>
        key.graphic.layers.some((layer) => layer.kind === "image"),
      ),
    );
    if (hasImageLayer) {
      // A file dependency can be omitted only if every reachable layout
      // supplies the image on this placement.
      const visuals = [...stateTracks.keys()];
      if (reachable.base) visuals.unshift(baseVisual);
      for (const visual of visuals) {
        const carried = new Map<string, Set<string>>();
        for (const draw of visual.draws) {
          if (!draw.model.images?.length) continue;
          const ids = carried.get(draw.placement) ?? new Set<string>();
          for (const image of draw.model.images) ids.add(image.id);
          carried.set(draw.placement, ids);
        }
        if (!carriedImageIds) carriedImageIds = carried;
        else for (const [node, ids] of carriedImageIds) {
          const available = carried.get(node);
          for (const id of ids) if (!available?.has(id)) ids.delete(id);
          if (!ids.size) carriedImageIds.delete(node);
        }
        if (!carriedImageIds.size) break;
      }
    }
  }
  return conclude<IShotReader | null>(
    {
      binding,
      ...(screenContext && { screenTargets: screenContext.shots }),
      stage,
      stageAt,
      posedStageAt: resolvePosedStageAt,
      ridingAt: (second, side) => visualAt(second, side).ridingPlaces,
      posedPlacementsAt,
      staged: played,
      inputs,
      pushes,
      ...(pushLinks && { pushLinks }),
      pushAt,
      contacts,
      ...(eventDeclarations && { eventDeclarations }),
      ...(carriedImageIds !== undefined ? { carriedImageIds } : {}),
      read,
      camera,
      follow,
      focusSample,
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
  found: IFindings,
  knownShots?: ReadonlyMap<string, resolveShotScreenLayers.IShotDeclaration>,
  entryId?: string,
): surfaceGraphics.IScreenContext | undefined {
  const ownLayers: resolveShotScreenLayers.DynamicLayer[] = collectDynamicLayers(
    binding.shot.surfaceGraphics,
  );
  if (ownLayers.length === 0) return undefined;

  const shots: Map<string, resolveShotScreenLayers.IShotDeclaration> = new Map();
  shots.set(binding.shot.id, {
    duration, layers: ownLayers, ...(entryId !== undefined && { entryId }),
  });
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
  for (const id of queue) {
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
    const resolved = request.run<true, never>({}, (context: IAutoMovieCompilerQueryContext) => {
      const pending: string[] = [...unresolved];
      for (const id of pending) {
        const bound = knownShots?.get(id);
        if (bound) {
          shots.set(id, bound);
          for (const layer of bound.layers)
            if (layer.kind === "shot" && layer.shot.trim() && !queued.has(layer.shot)) {
              queued.add(layer.shot);
              pending.push(layer.shot);
            }
          continue;
        }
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
            pending.push(layer.shot);
          }
        }
      }
      return { success: true as const, value: true as const };
    });
    gatherCauses(found, "film.graphics", {
      segments: ["surfaceGraphics"], value: binding.shot.id,
    }, resolved);
  }

  return { shotId: binding.shot.id, shots };
}
