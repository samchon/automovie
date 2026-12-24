import type {
  AutoMovieCompilerSide,
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerRequest,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieEnvironmentLightSet,
  IAutoMovieFilmView,
  IAutoMovieResolvedCamera,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import type { IFilmResult } from "../binding/IFilmResult";
import type { filmQueries } from "../binding/filmQueries";
import type { ICameraSample } from "../camera/ICameraSample";
import { frameInputs } from "../camera/frameInputs";
import { framesPerformer } from "../camera/framesPerformer";
import { placeCamera } from "../camera/placeCamera";
import { placementStations } from "../camera/placementStations";
import { prepareFocus } from "../camera/prepareFocus";
import { preparePlacement } from "../camera/preparePlacement";
import { preparePlacementWay } from "../camera/preparePlacementWay";
import { pushPosition } from "../camera/pushPosition";
import { targetPoint } from "../camera/targetPoint";
import type { IFilmFinding } from "../diagnostics/IFilmFinding";
import type { IFindings } from "../diagnostics/IFindings";
import { causedFinding } from "../diagnostics/causedFinding";
import { conclude } from "../diagnostics/conclude";
import { filmFinding } from "../diagnostics/filmFinding";
import { gather } from "../diagnostics/gather";
import { displayTime } from "../edit-clock/displayTime";
import { flameFindings } from "../lighting/flameFindings";
import { prepareFlames } from "../lighting/prepareFlames";
import type { IStagedScene } from "../staged/IStagedScene";
import { isTouch } from "../staged/isTouch";
import { prepareStagedScene } from "../staged/prepareStagedScene";
import type { ISceneReader } from "./ISceneReader";
import type { IShotReader } from "./IShotReader";
import { cameraParent } from "./cameraParent";
import { contactParticipants } from "./contactParticipants";
import { footfallContacts } from "./footfallContacts";
import { performedScene } from "./performedScene";
import { placedSubjects } from "./placedSubjects";
import { practicalMaterials } from "./practicalMaterials";
import { prepareOptics } from "./prepareOptics";
import { restObstacles } from "./restObstacles";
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
  queries: ReturnType<typeof filmQueries>,
  binding: IBinding,
  samples: readonly number[],
  interval: readonly [number, number],
  display: boolean,
  retainSource: boolean = false,
  collision: boolean = true,
): IFilmResult<IShotReader, IShotReader | null> {
  const { shot, performance, staging, environment, range } = binding;
  const { lens, clearance, placement, solve } = shot;
  const physical: boolean = collision || clearance.type === "push";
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
  }): Value | null {
    for (const cause of result.errors ?? []) {
      const told: IFilmFinding = causedFinding(
        "film.prepare",
        cause.kind === "stale" ? "stale" : "service",
        [field],
        shot.id,
        cause,
      );
      found.errors.push(
        result.value === null
          ? { ...told, reason: `${told.reason} ${instead}` }
          : told,
      );
    }
    for (const cause of result.warnings ?? [])
      found.warnings.push(causedFinding("film.prepare", "service", [field], shot.id, cause));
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
  const gate: IAutoMovieFilmView.IProjection = projection;
  const { settings, optics } = gather(
    found,
    prepareOptics(request, queries, shot),
  )!;
  const named: ReturnType<typeof frameInputs> = frameInputs(shot, start);
  const held: number | null = solve.type === "hold" ? solve.seconds : null;
  const window = {
    start: Math.min(interval[0], held ?? interval[0]),
    end: Math.max(interval[1], held ?? interval[1]),
  };
  const stage: IAutoMovieFilmView["environment"] = environment &&
    take("scene", "The scene is drawn without its environment.", request.environment.compile(environment));
  const played: IStagedScene | null = staging && gather(found, prepareStagedScene(request, { shot, staging }, named,
    stage?.placements ?? [], physical ? clearance.radius : null));
  const performed = performance && gather(found, performedScene(request, queries, binding, performance,
    named, window, { display, physical, retain: retainSource }));
  if (!played && !performed) return conclude<IShotReader | null>(null, found);
  const scene: ISceneReader = played
    ? stagedScene(request, queries, played)
    : performed!;
  // A region is framed by those of its features that exist.
  const inputs: ReturnType<typeof frameInputs> = !played
    ? named
    : {
        ...named,
        regions: new Map(
          [...named.regions].map(([id, keys]) => [
            id,
            keys.filter((key): boolean => played.features.has(key)),
          ]),
        ),
      };

  const plan: ReturnType<typeof preparePlacement>["value"] =
    gather(
      found,
      preparePlacement(
        placement,
        inputs,
        gate,
        start,
        held === null ? interval : [held, held],
      ),
    );
  if (!plan) return conclude<IShotReader | null>(null, found);
  const evaluate: NonNullable<typeof plan> = plan;
  const focusAt: ReturnType<typeof prepareFocus> = prepareFocus(
    shot.focus,
    inputs,
  );
  if (!focusAt) tell("focus",
    "The focus keys do not increase in time, or an easing leaves the range from 0 to 1. Everything is drawn sharp.");

  let lighting: IAutoMovieFilmView["lighting"] = null;
  let draws: IAutoMovieFilmView["draws"] = [];
  if (stage && display) {
    draws =
      take("scene", "The environment is drawn without its surfaces.", request.environment.display(stage)) ?? [];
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
  const faults: ReturnType<typeof flameFindings> = flameFindings(
    cues,
    draws,
    lighting,
    end - start,
  );
  for (const fault of faults)
    found.errors.push({ ...fault, reason: `${fault.reason} The flame is left out.` });
  const burning: typeof cues = cues.filter(
    (_, i): boolean => !faults.some(({ segments }): boolean => segments[1] === i),
  );
  const materials = gather(
    found,
    practicalMaterials(display ? shot : {}, draws, end - start),
  )!;
  const pictures = gather(
    found,
    surfaceGraphics(display ? shot : {}, draws, end - start),
  )!;
  const burn: ReturnType<typeof prepareFlames> = prepareFlames(
    burning,
    draws,
    stage?.placements ?? [],
    lighting,
  );
  const world = physical && stage
    ? take(
        "clearance",
        "The camera is held clear of nothing that stands in the environment.",
        request.environment.collisionWorld(stage),
      )
    : null;
  function anchor(
    path: IAutoMovieEnvironmentAnchor["path"],
  ): IAutoMovieRigidTransform | null {
    return stage
      ? (request.environment.anchor({ environment: stage, path }).value?.frame ?? null)
      : null;
  }
  const parents: Map<object, IAutoMovieRigidTransform> = new Map();
  for (const station of placementStations(placement)) {
    const parentPath: IAutoMovieEnvironmentAnchor["path"] | undefined = cameraParent(
      station,
    );
    const parent: IAutoMovieRigidTransform | null = parentPath
      ? anchor(parentPath)
      : null;
    if (parent) parents.set(station, parent);
    else if (parentPath)
      tell("placement", "The parent anchor is unavailable. The camera is placed in the axes of the world.");
  }
  const safeAnchor: IAutoMovieRigidTransform | null = clearance.type === "push" && clearance.safe.type === "anchor"
    ? anchor(clearance.safe.anchor)
    : null;

  function desired(sample: ICameraSample): IAutoMovieResolvedCamera | null {
    return evaluate(
      sample,
      parents,
      (key) => queries.placement(request, key).value,
    );
  }
  const openingSecond: number = held ?? interval[0];
  const opening: ISceneReader.ISample | null = scene.read(openingSecond);
  const placed: ReadonlyMap<string, IAutoMovieEnvironment.IPlacement> = played
    ? played.placed
    : stage && (world || retainSource) && opening && "performers" in opening.camera
      ? placedSubjects(stage.placements, opening.camera.performers)
      : new Map();
  const obstacles: readonly IAutoMovieEnvironmentCollisionShape[] = world
    ? restObstacles(world, placed)
    : [];
  // A camera that follows nobody has its place without a pose of the scene.
  const initial: IAutoMovieResolvedCamera | null = desired(
    opening?.camera ?? { filmSecond: openingSecond, performers: [] },
  );
  const rests: boolean = held !== null || placement.type === "fixed";
  const unplaced: string = placement.type === "single"
    ? "The region has no height, or it reaches outside the clipping planes at the requested edges."
    : placement.type === "pair"
      ? "The regions have one centre, lie along the up guide or leave the clipping planes."
      : "A target, path or orientation is degenerate.";
  if (!opening) tell("source", `The scene has no pose at ${openingSecond} s.`);
  else if (!initial) tell("placement", `${unplaced} The camera has no place at ${openingSecond} s, ${
    rests ? "and it is held there" : "and the picture is black while that lasts"}.`);
  if (rests && !initial) return conclude<IShotReader | null>(null, found);
  const fixed: IAutoMovieResolvedCamera | null = rests ? initial : null;

  const pushes: IShotReader["pushes"][number][] = [];
  if (clearance.type === "push") {
    const { safe, radius } = clearance;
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
      const pose: IAutoMovieResolvedCamera | null = fixed ??
        (sample === opening ? initial : desired(sample.camera));
      if (!pose)
        return give("placement", "The intended camera has no place there.");
      const from: IAutoMovieVector3 | null = safe.type === "anchor"
        ? (safeAnchor?.position ?? null)
        : targetPoint(inputs, sample.camera, safe);
      if (!from) return give("clearance", "The safe point is unavailable.");
      const swept: IFilmResult<IAutoMovieCompilerFilm.ISweep> = sample.sweep({
        from,
        to: pose.position,
        radius,
        obstacles,
        excluded: "performer" in safe ? safe.performer : undefined,
      });
      if (!swept.success) return give("clearance", swept.errors[0]!.reason);
      sweep = swept.value;
      const position: IAutoMovieVector3 | null = pushPosition(
        from,
        pose.position,
        sweep,
      );
      return position
        ? { second, position, sweep }
        : give(
            "clearance",
            sweep.type === "uncertain"
              ? sweep.reason
              : "The safe point is blocked.",
          );
    }
    for (const second of samples) pushes.push(push(second));
    if (!samples.length) tell("clearance",
      "Push requires a production grid or a standalone grid. The camera stands where it is intended.");
    for (const [reason, { field, first, count }] of free)
      tell(field, `${reason} The camera stands where it is intended, in ${count} of ${samples.length} samples from ${first} s on.`);
  }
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
    second: number,
    side?: AutoMovieCompilerSide,
  ): IAutoMovieResolvedCamera | null {
    let pose: IAutoMovieResolvedCamera | null = fixed ??
      (!side && second === openingSecond ? initial : null);
    if (!pose) pose = evaluate(sample, parents, placeCamera);
    if (!pose) return null;
    let lo: number = 0;
    let hi: number = pushes.length;
    while (lo < hi) {
      const mid: number = Math.floor((lo + hi) / 2);
      if (
        side === "left" ? pushes[mid]!.second < second : pushes[mid]!.second <= second
      )
        lo = mid + 1;
      else hi = mid;
    }
    return { ...pose, position: pushes[lo - 1]?.position ?? pose.position };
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
      performers: [],
    };
    if (follows) {
      const posed: ISceneReader.ISample | null = scene.read(second, side);
      if (!posed)
        return nothing("source", "The requested pose or limit is unavailable.");
      sample = posed.camera;
    }
    const pose: IAutoMovieResolvedCamera | null = place(sample, second, side);
    return pose ? { success: true, value: { camera: pose, projection: gate } } :
      nothing("placement", "The camera placement is unresolved at this time.");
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
    const pose: IAutoMovieResolvedCamera | null = place(
      sample.camera,
      second,
      side,
    );
    if (!pose)
      return nothing("placement", "The camera placement is unresolved at this time.");
    const focused: ReturnType<NonNullable<typeof focusAt>> = focusAt &&
      focusAt(sample.camera, pose, second - start);
    const sharp: boolean = !focused || !(focused.depth > 0);
    return conclude<IAutoMovieFilmView | null>({
      shotId: shot.id, shotSecond: second - start, ...sample.view(),
      practicalSurfaces: materials(second - start, side),
      surfaceGraphics: pictures(second - start, side), fonts: shot.fonts ?? [],
      environment: stage, draws, camera: pose, projection: gate, lens, settings, ...optics,
      ...(sharp ? { focus: gate.far, focusPoint: null, pupilDiameter: 0 } : { focus: focused!.depth, focusPoint: focused!.point }),
      ...burn(second - start, side, sample.moved),
    }, { errors: focusAt && sharp ?
      [finding("focus", "Focus must lie in front of the actual camera. Everything is drawn sharp.")] : [], warnings: [] });
  }
  const contacts: IShotReader["contacts"] = retainSource ? contactParticipants(request.model, binding, stage, placed,
    played?.motion.events.filter((event): boolean => isTouch(event) && event.second >= start && event.second < end)
      .flatMap(({ bodies }) => [...bodies].map((body): string => played.motion.bodies[body]!.id))) : new Map();
  const common: IShotReader.IShot = {
    binding,
    stage,
    inputs,
    obstacles,
    pushes,
    contacts,
    read,
    camera,
  };
  if (played) return conclude<IShotReader | null>({
    ...common, staged: played, rests: fixed !== null,
    pose: (sample): IAutoMovieVector3 | null => (fixed ?? evaluate(sample, parents, placeCamera))?.position ?? null,
    course: fixed ? null : preparePlacementWay(placement, inputs, gate, start, parents),
  }, found);
  const { original, reader } = performed!;
  const footfalls: IShotReader.IPerformed["footfalls"] = retainSource && reader.footfalls.length
    ? footfallContacts(request, binding, reader, stage, draws, placed)
    : new Map();
  return conclude<IShotReader | null>(
    { ...common, staged: null, reader, original, footfalls },
    found,
  );
}
