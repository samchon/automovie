import {
  AutoMovieGeometryEnvironment,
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
  IAutoMovieDirectionalLight,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieEnvironmentCollisionWorld,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentLightSet,
  IAutoMovieFilmView,
  IAutoMovieMedium,
  IAutoMoviePartSpace,
  IAutoMovieResolvedCamera,
  IAutoMovieRigidTransform,
  IAutoMovieShot,
  IAutoMovieStagedMotion,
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
import { prepareSceneMedia } from "../lighting/prepareSceneMedia";
import { prepareSceneSky } from "../lighting/prepareSceneSky";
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
import { indexMovedPlacements } from "./indexMovedPlacements";
import { practicalMaterials } from "./practicalMaterials";
import { prepareAdjustments } from "./prepareAdjustments";
import { prepareCameraPush } from "./prepareCameraPush";
import { prepareOptics } from "./prepareOptics";
import { prepareRidingPlaces } from "./prepareRidingPlaces";
import { prepareWallReleases } from "./prepareWallReleases";
import type { resolveShotScreenLayers } from "./resolveShotScreenLayers";
import { resolveTimedSpanAt } from "./resolveTimedSpanAt";
import { selectShotOccurrences } from "./selectShotOccurrences";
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
  function detachEnvironmentData(
    input: IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentDeclaration>,
  ): IAutoMovieEnvironmentDeclaration;
  function detachEnvironmentData(input: unknown): unknown {
    return AutoMovieGeometryPlainContentOperations.copyPlainContent(input);
  }
  const baseDecl: IAutoMovieEnvironmentDeclaration | null =
    environment !== null && stage !== null && typeof request.run === "function"
      ? request.run<IAutoMovieEnvironmentDeclaration | null, never>({}, (ctx) => {
          const node = ctx.member("environment", environment!.id, environment!.scope);
          const entries = node?.field("entries")?.value;
          if (!node || !entries) return { success: true as const, value: null };
          const axes = node.field("axes")?.value;
          const choices = node.field("choices")?.value;
          const northBearingDeg = node.field("northBearingDeg")?.value;
          const couplings = node.field("couplings")?.value;
          const lightSets = node.field("lightSets")?.value;
          const seed = node.field("seed")?.value;
          const frame = node.field("frame")?.value;
          const space = node.field("space")?.value;
          const openings = node.field("openings")?.value;
          const links = node.field("links")?.value;
          const controlLimits = node.field("controlLimits")?.value;
          const sights = node.field("sights")?.value;
          const data: IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentDeclaration> = {
            type: "environment",
            id: node.id,
            entries,
            ...(axes ? { axes } : {}),
            ...(choices ? { choices } : {}),
            ...(northBearingDeg !== undefined ? { northBearingDeg } : {}),
            ...(couplings ? { couplings } : {}),
            ...(lightSets ? { lightSets } : {}),
            ...(seed !== undefined ? { seed } : {}),
            ...(frame ? { frame } : {}),
            ...(space ? { space } : {}),
            ...(openings ? { openings } : {}),
            ...(links ? { links } : {}),
            ...(controlLimits ? { controlLimits } : {}),
            ...(sights ? { sights } : {}),
          };
          return { success: true as const, value: detachEnvironmentData(data) };
        }).value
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
  const resolveEnvironmentPoints =
    inputs.environmentTargets.size > 0 && stage !== null
      ? buildEnvironmentPointsFor(stage, baseDecl)
      : undefined;
  if (resolveEnvironmentPoints !== undefined) {
    for (let i: number = 0; i < shot.subjects.length; ++i) {
      const subject = shot.subjects[i]!;
      const envTargets = subject.environment ?? [];
      for (let j: number = 0; j < envTargets.length; ++j) {
        const target = envTargets[j]!;
        if (target.path.length > 0 && resolveEnvironmentPoints(target.path) === null) {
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
  const activePlayed: IStagedScene = played;
  if (clearance.type === "push") gather(found, activePlayed.links());
  const { placed } = activePlayed;
  const scene: ISceneReader = stagedScene(activePlayed);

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
  if (stage && display) {
    lighting = resolveLightingFor(stage, true);
  } else if (display && shot.lightSet !== null) {
    tell("lightSet", "The scene has no environment, so no light set of it can be chosen.");
  }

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
  const stagingWaterInfo =
    display && environment !== null && stage !== null && typeof request.run === "function"
      ? request.run<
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
        }).value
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
    display && baseDecl !== null
      ? prepareEnvironmentMedia(baseDecl, mediaOptionsFor(stage))
      : null;
  if (environmentMedia !== null) {
    for (const reason of environmentMedia.faults) tell("scene", reason);
  }
  const wallReleases: prepareWallReleases.IHandle | null =
    baseDecl !== null ? prepareWallReleases(baseDecl) : null;
  if (wallReleases !== null) {
    for (const reason of wallReleases.faults) tell("scene", reason);
  }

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

  // Precompile distinct timed environment layouts once when D2 `environmentStates` are active
  // (0 work when absent; 0 layouts compiled during frame sampling). Matches ONLY occurrence paths
  // belonging to this shot's environment and keeps stage, draws, instances, lighting, media,
  // parents, anchors and riding places synchronized on the staging clock (#8919, #9039).
  interface IStateVisual {
    readonly stage: IAutoMovieFilmView["environment"];
    readonly draws: readonly IAutoMovieCompilerEnvironment.IDraw[];
    readonly instances: readonly IAutoMovieCompilerEnvironment.IInstances[];
    readonly lighting: IAutoMovieFilmView["lighting"];
    readonly hasPracticalLights: boolean;
    readonly carryLights: ReturnType<typeof prepareCarriedLights>;
    readonly media: prepareEnvironmentMedia.IHandle | null;
    readonly ridingPlaces: prepareRidingPlaces.IPrepared | null;
    readonly parents: Map<object, IAutoMovieRigidTransform>;
    readonly environmentPoints?:
      | ((
          path: readonly [string, ...string[]],
        ) => readonly IAutoMovieVector3[] | null)
      | undefined;
  }
  const envTimeline: readonly IAutoMovieStagedMotion.IEnvironmentState[] | undefined =
    played.motion.environmentStates;
  const timedVisuals = new Map<string, IStateVisual>();
  const allowedEnvRoots = new Set<string>();
  if (environment !== null) {
    if (staging && staging.grounds.size === 1) {
      // One staged ground body uniquely identifies the shot's environment;
      // never also accept `environment.id`, which may name an unrelated body (#9042).
      for (const g of staging.grounds) allowedEnvRoots.add(g);
    } else if (!staging || staging.grounds.size === 0) {
      // Fallback only when no staging body represents the scene's environment.
      allowedEnvRoots.add(environment.id);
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
        if ("repeat" in child && child.repeat !== undefined && tail.length > 0) {
          const [memberKey, ...memberTail] = tail;
          const prevByKey = child.repeat.byKey ?? {};
          const prevOverride = Object.hasOwn(prevByKey, memberKey!)
            ? prevByKey[memberKey!]
            : undefined;
          const baseMemberSpace = prevOverride?.space ?? child.space;
          const updatedMember = updateSpace(baseMemberSpace, memberTail);
          if (updatedMember === baseMemberSpace) return child;
          changed = true;
          return {
            ...child,
            repeat: {
              ...child.repeat,
              byKey: {
                ...prevByKey,
                [memberKey!]: {
                  ...(prevOverride ?? {}),
                  space: updatedMember,
                },
              },
            },
          };
        }
        const updated = updateSpace(child.space, tail);
        if (updated === child.space) return child;
        changed = true;
        return { ...child, space: updated };
      });
      return changed ? { ...space, children: nextChildren } : space;
    };
    return { ...decl, space: updateSpace(decl.space, subPath) };
  };
  const timedSpanVisuals: {
    readonly from: number;
    readonly order: number;
    readonly visual: IStateVisual | null;
  }[] = [];
  if (envTimeline && envTimeline.length > 0 && baseDecl !== null && stage !== null) {
    for (let idx: number = 0; idx < envTimeline.length; ++idx) {
      const snap = envTimeline[idx]!;
      const matched = matchingEntriesOf(snap.choices);
      if (matched.length === 0) {
        timedSpanVisuals.push({ from: snap.from, order: idx, visual: null });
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
          const stateLighting = display
            ? resolveLightingFor(compiled, false)
            : null;
          const stateHasPractical = hasPracticalEmitters(stateLighting);
          const stateMedia = display
            ? prepareEnvironmentMedia(declForState, mediaOptionsFor(compiled))
            : null;
          if (stateMedia !== null) {
            for (const reason of stateMedia.faults) tell("scene", reason);
          }
          const stateRiding = prepareRidingPlaces(
            declForState,
            compiled,
            replacedPaths,
          );
          if (stateRiding !== null) {
            for (const reason of stateRiding.findings) tell("scene", reason);
          }
          const stateParents: Map<object, IAutoMovieRigidTransform> = new Map();
          if (parentPaths.size > 0) {
            for (const [station, path] of parentPaths) {
              const p = anchorOn(compiled, path, "placement");
              if (p !== null) stateParents.set(station, p);
              else {
                const fallback = parents.get(station);
                if (fallback !== undefined) stateParents.set(station, fallback);
              }
            }
          }
          const stateEnvPoints =
            inputs.environmentTargets.size > 0
              ? buildEnvironmentPointsFor(compiled, declForState)
              : undefined;
          visual = {
            stage: compiled,
            draws: stateDraws,
            instances: stateInstances,
            lighting: stateLighting,
            hasPracticalLights: stateHasPractical,
            carryLights: prepareCarriedLights(stateDraws, compiled.placements),
            media: stateMedia,
            ridingPlaces: stateRiding,
            parents: stateParents,
            environmentPoints: stateEnvPoints,
          };
          timedVisuals.set(comboKey, visual);
        }
      }
      timedSpanVisuals.push({ from: snap.from, order: idx, visual: visual ?? null });
    }
    timedSpanVisuals.sort(
      (a, b): number => (a.from !== b.from ? a.from - b.from : a.order - b.order),
    );
  }
  const hasTimedStates: boolean = timedSpanVisuals.length > 0;
  function activeStateAt(
    stagingSecond: number,
    side?: AutoMovieCompilerSide,
  ): IStateVisual | null {
    if (!hasTimedStates) return null;
    return resolveTimedSpanAt(timedSpanVisuals, stagingSecond, side)?.visual ?? null;
  }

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
    overrideEnvPoints?: (
      path: readonly [string, ...string[]],
    ) => readonly IAutoMovieVector3[] | null,
  ): ICameraSample {
    const basePoints = overrideEnvPoints ?? sample.environmentPoints;
    if (basePoints === undefined) return sample;
    if (
      table === null ||
      table.deltas === null ||
      !hasRidingEnvironmentTarget
    ) {
      return overrideEnvPoints === undefined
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
    baseParents: Map<object, IAutoMovieRigidTransform> = parents,
  ): Map<object, IAutoMovieRigidTransform> {
    if (
      table === null ||
      table.deltas === null ||
      !hasRidingCameraParent
    ) {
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
    table: prepareRidingPlaces.IPosedTable | null = null,
    stateOverride: IStateVisual | null = null,
  ): IAutoMovieResolvedCamera | null {
    return through(sample.filmSecond, sample.side)?.evaluate(
      posedCameraSample(sample, table, stateOverride?.environmentPoints),
      activeParentsFor(table, stateOverride?.parents ?? parents),
      (key) => take("placement", "This camera placement is unavailable.", queries.placement(request, key)),
    ) ?? null;
  }
  const openingSecond: number = held ?? interval[0];
  const opening: ISceneReader.ISample | null = scene.read(openingSecond);
  const openingState: IStateVisual | null = activeStateAt(openingSecond);
  const openingTable: prepareRidingPlaces.IPosedTable | null =
    needsRidingCameraRead
      ? ridingTableAt(openingSecond, undefined, opening)
      : null;
  // A camera that follows nobody has its place without a pose of the scene.
  const initial: IAutoMovieResolvedCamera | null = desired(
    opening?.camera ?? { filmSecond: openingSecond, ...NOBODY },
    openingTable,
    openingState,
  );
  const rests: boolean =
    (held !== null || placement.type === "fixed") &&
    !needsRidingCameraRead &&
    !(hasTimedStates && parentPaths.size > 0);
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
    stateOverride: IStateVisual | null = null,
  ): IAutoMovieResolvedCamera | null {
    const ridingActive: boolean =
      table !== null && table.deltas !== null && needsRidingCameraRead;
    const stateActive: boolean =
      stateOverride !== null &&
      (parentPaths.size > 0 || inputs.environmentTargets.size > 0);
    let pose: IAutoMovieResolvedCamera | null =
      ridingActive || stateActive
        ? null
        : (fixed ?? (!side && second === openingSecond ? initial : null));
    if (!pose) {
      pose = evaluate(
        posedCameraSample(sample, table, stateOverride?.environmentPoints),
        activeParentsFor(table, stateOverride?.parents ?? parents),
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
    const stateOverride: IStateVisual | null = activeStateAt(second, side);
    if (needsRidingCameraRead) {
      const full: ISceneReader.ISample | null = scene.read(second, side);
      if (!full)
        return nothing("source", "The requested pose or limit is unavailable.");
      sample = full.camera;
      const stateRiding = stateOverride?.ridingPlaces ?? ridingPlaces;
      table =
        stateRiding !== null && stateRiding.ridingCount > 0
          ? stateRiding.poseTableAt(full.moved)
          : null;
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
      stateOverride,
    );
    return pose
      ? { success: true, value: { camera: pose, projection: at.projection } }
      : nothing("placement", unresolved);
  }
  function follow(
    second: number,
    side?: AutoMovieCompilerSide,
  ): ICameraSample | null {
    const stateOverride: IStateVisual | null = activeStateAt(second, side);
    const stateRiding = stateOverride?.ridingPlaces ?? ridingPlaces;
    const activeRiding: boolean =
      stateRiding !== null && stateRiding.ridingCount > 0;
    if (!activeRiding && stateOverride?.environmentPoints === undefined) {
      return activePlayed.follow(second, side);
    }
    let table: prepareRidingPlaces.IPosedTable | null = null;
    let baseSample: ICameraSample = activePlayed.follow(second, side);
    if (activeRiding && hasRidingEnvironmentTarget) {
      const full: ISceneReader.ISample | null = scene.read(second, side);
      if (full !== null) {
        baseSample = full.camera;
        table = stateRiding!.poseTableAt(full.moved);
      }
    }
    return posedCameraSample(
      baseSample,
      table,
      stateOverride?.environmentPoints,
    );
  }

  // Select demanded occurrences via the shared per-stage spatial index BEFORE
  // materializing rest draws/instances (`#8945`), retaining unknown bounds,
  // shadow/reflection/probe/panoramic/contact/sound/cue demands conservatively.
  let draws: IAutoMovieFilmView["draws"] = [];
  let instances: NonNullable<IAutoMovieFilmView["instances"]> = [];
  let keptPlacementIds: ReadonlySet<string> | null = null;
  let knownStagePlacementIds: ReadonlySet<string> | null = null;
  if (stage && display) {
    let skipEmptyDisplay: boolean = false;
    const stagePlacements: readonly IAutoMovieEnvironment.IPlacement[] =
      Array.isArray(stage.placements) ? stage.placements : [];
    const canSpatiallyCull: boolean =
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
      const hasUnboundedShadowOrImage: boolean =
        lighting !== null &&
        (lighting.image !== null ||
          lighting.lights.some(
            (e): boolean =>
              e.light.type === "directional" &&
              (e.light.castShadow ?? false),
          ));
      const clipStart: number = Math.max(start, interval[0]);
      const clipEnd: number = Math.min(end, interval[1]);
      const probeTimes: number[] =
        clipStart <= clipEnd
          ? [
              ...new Set([
                clipStart,
                ...samples,
                ...(placement.type === "move"
                  ? [start + placement.start, start + placement.end]
                  : placement.type === "keys"
                    ? placement.keys.map((k) => start + k.seconds)
                    : []),
                clipEnd,
              ]),
            ]
              .filter((t) => covers(t))
              .sort((a, b) => a - b)
          : [];
      const sampledViews: {
        readonly camera: IAutoMovieResolvedCamera;
        readonly projection: IAutoMovieFilmView.IProjection;
      }[] = [];
      let anyCameraUnresolved: boolean = probeTimes.length === 0;
      if (!hasUnboundedShadowOrImage) {
        for (const t of probeTimes) {
          const posed = camera(t);
          if (posed.success) sampledViews.push(posed.value);
          else {
            anyCameraUnresolved = true;
            break;
          }
        }
      }
      const frustumBox: IAutoMovieWorldBounds | null =
        hasUnboundedShadowOrImage || anyCameraUnresolved
          ? null
          : shotDemandBounds.cameraFrustumWorldBounds(sampledViews);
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
      instances =
        typeof request.environment.instances === "function"
          ? take(
              "scene",
              "The environment is drawn without its instanced sets.",
              stages.instances(stage),
            ) ?? []
          : [];
    }
  }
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
  const hasPracticalLights: boolean = hasPracticalEmitters(lighting);
  const burn: ReturnType<typeof prepareFlames> = prepareFlames(
    burning,
    draws,
    placements,
    lighting,
    burningResolved,
  );
  const carryLights: ReturnType<typeof prepareCarriedLights> =
    prepareCarriedLights(draws, placements, resolvedFlames);

  const baseVisual: IStateVisual = {
    stage,
    draws,
    instances,
    lighting,
    hasPracticalLights,
    carryLights,
    media: environmentMedia,
    ridingPlaces,
    parents,
    environmentPoints: resolveEnvironmentPoints,
  };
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

  // Map timed replacements matching prepared wall releases (`#8925`) so wall
  // releases evaluate at staging `second`.
  const wallReleaseBindings: Map<
    string,
    Map<
      string,
      {
        readonly from: number;
        readonly placementId: string;
      }
    >
  > = new Map();
  if (wallReleases !== null && played.timedReplaces !== undefined) {
    for (const [placementId, entry] of played.timedReplaces) {
      const hit = wallReleases.resolveRelease(entry.placement.path);
      if (hit === null) continue;
      let byRelease = wallReleaseBindings.get(hit.wallId);
      if (byRelease === undefined) {
        byRelease = new Map();
        wallReleaseBindings.set(hit.wallId, byRelease);
      }
      byRelease.set(hit.releaseId, { from: entry.from, placementId });
    }
  }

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

  // Check whether this shot can pose its retained environment snapshot at instant
  // `second` (via `environment.pose`, #8892-#8894): active only when the request
  // exposes `pose` AND either a staged body replaces an environment placement with
  // joint coordinates or the environment declares moving enclosure sides.
  interface IPoseablePlacedBody {
    readonly bodyIndex: number;
    readonly placementId: string;
    readonly path: IAutoMovieEnvironmentAnchor["path"];
    readonly coordinates: readonly {
      readonly index: number;
      readonly jointId: string;
    }[];
  }
  const hasEnvironmentPose: boolean =
    typeof request.environment?.pose === "function" &&
    stages.pose !== undefined;
  const poseablePlacedBodies: IPoseablePlacedBody[] = [];
  if (
    stage !== null &&
    hasEnvironmentPose &&
    activePlayed.placed.size > 0
  ) {
    for (const [bodyId, placement] of activePlayed.placed) {
      const bodyIndex: number | undefined = activePlayed.names.bodies.get(bodyId);
      if (bodyIndex === undefined) continue;
      const body = activePlayed.motion.bodies[bodyIndex];
      const rawCoords = body?.rig?.coordinates;
      if (!rawCoords?.length) continue;
      const coordinates: { readonly index: number; readonly jointId: string }[] = [];
      for (let c: number = 0; c < rawCoords.length; ++c) {
        const coord = rawCoords[c]!;
        if (coord.motion === "channel") continue;
        coordinates.push({ index: c, jointId: coord.of });
      }
      if (coordinates.length > 0) {
        poseablePlacedBodies.push({
          bodyIndex,
          placementId: placement.id,
          path: placement.path,
          coordinates,
        });
      }
    }
  }
  const canPoseStage: boolean =
    hasEnvironmentPose &&
    poseablePlacedBodies.length > 0;

  interface IPosedStageResult {
    readonly pose?: ReturnType<IAutoMovieCompilerEnvironment["pose"]>;
    readonly stage: IAutoMovieFilmView["environment"];
    readonly posedPlacementIds: ReadonlySet<string> | null;
  }
  let lastPosed:
    | {
        readonly second: number;
        readonly side: AutoMovieCompilerSide | undefined;
        readonly result: IPosedStageResult;
      }
    | undefined;

  function resolvePosedStageAt(
    second: number,
    side?: AutoMovieCompilerSide,
    sampledStaged?: ReturnType<IStagedScene["read"]>,
  ): IPosedStageResult {
    if (
      sampledStaged === undefined &&
      lastPosed !== undefined &&
      Object.is(lastPosed.second, second) &&
      lastPosed.side === side
    ) {
      return lastPosed.result;
    }
    const activeVisual: IStateVisual = visualAt(second, side);
    const baseStage: IAutoMovieFilmView["environment"] = activeVisual.stage;
    if (!canPoseStage || baseStage === null) {
      const result: IPosedStageResult = {
        stage: baseStage,
        posedPlacementIds: null,
      };
      lastPosed = { second, side, result };
      return result;
    }
    const stagedSample = sampledStaged ?? activePlayed.read(second, side);
    const states: IAutoMovieCompilerEnvironment.IState[] = [];
    const posedIds: Set<string> = new Set();
    for (const item of poseablePlacedBodies) {
      const bodyState = stagedSample.bodies[item.bodyIndex];
      if (bodyState === undefined || bodyState.type !== "present") continue;
      const jointValues: Record<string, number[]> = Object.create(null);
      let wroteAny: boolean = false;
      for (const { index, jointId } of item.coordinates) {
        if (index >= bodyState.values.length) continue;
        const val: number = bodyState.values[index]!;
        if (!(val > -Infinity && val < Infinity)) continue;
        let bucket = jointValues[jointId];
        if (bucket === undefined) {
          bucket = [];
          Object.defineProperty(jointValues, jointId, {
            value: bucket,
            enumerable: true,
            configurable: true,
            writable: true,
          });
        }
        bucket.push(val);
        wroteAny = true;
      }
      if (wroteAny) {
        states.push({ path: item.path, state: jointValues });
        posedIds.add(item.placementId);
      }
    }
    if (states.length === 0) {
      const result: IPosedStageResult = {
        stage: baseStage,
        posedPlacementIds: null,
      };
      lastPosed = { second, side, result };
      return result;
    }
    // Omit raw `at` (defaults to 0) when `states` holds the active joint values
    // at `second` so equal poses at distinct times (e.g., 0 -> 60 -> 90 -> 0)
    // share the exact retained snapshot key and cache entry (#8894).
    const res = stages.pose!({ environment: baseStage, states });
    const result: IPosedStageResult =
      res?.value !== null && res?.value !== undefined
        ? { stage: res.value, posedPlacementIds: posedIds, pose: res }
        : { stage: baseStage, posedPlacementIds: null, ...(res && { pose: res }) };
    lastPosed = { second, side, result };
    return result;
  }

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
    const activeVisual: IStateVisual = visualAt(second, side);
    const activeRiding = activeVisual.ridingPlaces;
    const activeHasRiding: boolean =
      activeRiding !== null && activeRiding.ridingCount > 0;
    const moved: readonly ISceneReader.IMoved[] =
      hasFlames || activeVisual.hasPracticalLights || activeHasRiding
        ? sample.moved
        : [];
    const movedIndex =
      moved.length > 0 && (hasFlames || activeVisual.hasPracticalLights)
        ? indexMovedPlacements(moved)
        : undefined;
    const posedEnvResult: IPosedStageResult = canPoseStage
      ? resolvePosedStageAt(second, side, sample.view().staged.sample)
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
      activeVisual === baseVisual ? null : activeVisual,
    );
    if (!pose) return nothing("placement", unresolved);
    const focused: ReturnType<NonNullable<typeof focusAt>> = focusAt &&
      focusAt(
        posedCameraSample(
          sample.camera,
          posed.table,
          activeVisual === baseVisual ? undefined : activeVisual.environmentPoints,
        ),
        pose,
        second - start,
      );
    const sharp: boolean = !focused || focused.depth <= 0;
    const fire: ReturnType<typeof burn> = hasFlames
      ? burn(second - start, side, moved, posed.table, movedIndex)
      : { flames: [], lighting: activeVisual.lighting };
    const flameLighting: IAutoMovieFilmView["lighting"] =
      hasFlames && activeVisual !== baseVisual && activeVisual.lighting !== null
        ? activeVisual.lighting
        : fire.lighting;
    const posedStage: IAutoMovieFilmView["environment"] = posed.stage;
    const observed: IFindings = { errors: [], warnings: [] };
    if (posedEnvResult.pose)
      take("scene", "The environment keeps its rest pose.", posedEnvResult.pose, observed);
    const readErrors: IFilmFinding[] = observed.errors;
    const activeGraphics: IAutoMovieFilmView.IGraphic[] = pictures(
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
      const stagedSample = sample.view().staged.sample;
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
    // Filter out timed-replaced static rest draws once `second` reaches takeover (`#9052`, `#8925`).
    let activeDraws: readonly IAutoMovieCompilerEnvironment.IDraw[] =
      activeVisual.draws;
    let activeInstances = activeVisual.instances;
    if (
      display &&
      posedEnvResult.posedPlacementIds !== null &&
      posedEnvResult.stage !== null
    ) {
      const posedRawDraws = take("scene", "The environment keeps its rest surfaces.",
        stages.display(posedEnvResult.stage), observed);
      if (typeof request.environment.instances === "function")
        activeInstances = take("scene", "The environment keeps its rest instances.",
          stages.instances(posedEnvResult.stage), observed) ?? activeInstances;
      if (posedRawDraws !== null && posedRawDraws !== undefined) {
        activeDraws =
          activeVisual === baseVisual &&
          keptPlacementIds !== null &&
          knownStagePlacementIds !== null
            ? posedRawDraws.filter(
                (d): boolean =>
                  keptPlacementIds!.has(d.placement) ||
                  !knownStagePlacementIds!.has(d.placement),
              )
            : posedRawDraws;
      }
    }
    if (
      activePlayed.timedReplaces !== undefined &&
      activePlayed.timedReplaces.size > 0
    ) {
      let takenOverIds: Set<string> | undefined;
      for (const [placementId, entry] of activePlayed.timedReplaces) {
        const takenOver: boolean =
          side === "left" ? second > entry.from : second >= entry.from;
        if (takenOver) {
          takenOverIds ??= new Set();
          takenOverIds.add(placementId);
        }
      }
      if (takenOverIds !== undefined) {
        activeDraws = activeDraws.filter(
          (d): boolean => !takenOverIds!.has(d.placement),
        );
      }
    }
    if (wallReleases !== null && wallReleaseBindings.size > 0) {
      for (const [wallId, relMap] of wallReleaseBindings) {
        const replacements = new Map<
          string,
          {
            readonly from: number;
            readonly bodyShape: IAutoMovieEnvironmentCollisionShape;
          }
        >();
        for (const [relId, info] of relMap) {
          replacements.set(relId, {
            from: info.from,
            bodyShape: {
              id: info.placementId,
              entryId: info.placementId,
              bounds: {
                min: { x: 0, y: 0, z: 0 },
                max: { x: 0, y: 0, z: 0 },
              },
              frame: {
                position: { x: 0, y: 0, z: 0 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
              kind: "box",
              width: 0,
              height: 0,
              depth: 0,
            } as unknown as IAutoMovieEnvironmentCollisionShape,
          });
        }
        wallReleases.atInstant(wallId, second, replacements);
      }
    }
    const carriedLighting: IAutoMovieFilmView["lighting"] =
      activeVisual.hasPracticalLights ||
      (activeHasRiding && flameLighting !== null)
        ? activeVisual.carryLights(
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
      shotId: shot.id, shotSecond: second - start, ...sample.view(),
      practicalSurfaces: materials(second - start, side),
      surfaceGraphics: activeGraphics, fonts: shot.fonts ?? [],
      environment: posedStage,
      draws: activeDraws,
      ...(activeInstances.length === 0 ? {} : { instances: activeInstances }),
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
    if (!covers(second))
      return nothing("source", "The requested pose lies outside the source.");
    let camSample: ICameraSample | null;
    let table: prepareRidingPlaces.IPosedTable | null = null;
    const stateOverride: IStateVisual | null = activeStateAt(second, side);
    if (needsRidingCameraRead) {
      const full: ISceneReader.ISample | null = scene.read(second, side);
      if (!full)
        return nothing("source", "The requested pose or limit is unavailable.");
      camSample = full.camera;
      const stateRiding = stateOverride?.ridingPlaces ?? ridingPlaces;
      table =
        stateRiding !== null && stateRiding.ridingCount > 0
          ? stateRiding.poseTableAt(full.moved)
          : null;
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
      stateOverride,
    );
    if (!pose) return nothing("placement", unresolved);
    const focused: ReturnType<NonNullable<typeof focusAt>> = focusAt &&
      focusAt(
        posedCameraSample(camSample, table, stateOverride?.environmentPoints),
        pose,
        second - start,
      );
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
      stageAt,
      posedPlacementsAt,
      staged: played,
      inputs,
      pushes,
      pushAt,
      contacts,
      ...(carriedImageIds !== undefined ? { carriedImageIds } : {}),
      read,
      camera,
      follow,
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
