import type {
  AutoMovieCompilerSide, IAutoMovieCompilerEnvironment, IAutoMovieCompilerFilm,
  IAutoMovieCompilerRequest, IAutoMovieEnvironment, IAutoMovieEnvironmentAnchor, IAutoMovieEnvironmentCollisionShape,
  IAutoMovieEnvironmentLightSet, IAutoMovieFilmView, IAutoMovieResolvedCamera, IAutoMovieRigidTransform, IAutoMovieVector3,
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
import { refuse } from "../diagnostics/refuse";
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
import { restObstacles } from "./restObstacles";
import { stagedScene } from "./stagedScene";
import { surfaceGraphics } from "./surfaceGraphics";

export function prepareShot(
  request: IAutoMovieCompilerRequest,
  queries: ReturnType<typeof filmQueries>,
  binding: IBinding,
  samples: readonly number[],
  interval: readonly [number, number],
  display: boolean,
  retainSource: boolean = false,
  collision: boolean = true,
): IFilmResult<IShotReader> {
  const { shot, performance, staging, environment, range } = binding;
  const { lens, exposure: settings, clearance, placement, solve } = shot;
  const physical: boolean = collision || clearance.type === "push";
  const start: number = displayTime(range.start);
  const end: number = displayTime(range.end);
  function fault(field: string, reason: string): ReturnType<typeof refuse> {
    return refuse("film.prepare", field === "lens" || field === "exposure" || field === "focus" ? "optics" :
      field === "clearance" ? "clearance" : "framing", [field], shot.id,
      "A supported shot with all dependencies available", reason, "Review the selected shot field and its referenced inputs.");
  }
  if (clearance.radius <= 0) return fault("clearance", "Invalid camera radius.");
  const projection: ReturnType<typeof queries.projection> = queries.projection(request, lens);
  const exposure: ReturnType<typeof queries.exposure> = queries.exposure(request, { settings, focalLength: lens.focalLength });
  if (!projection.success) return projection;
  if (!exposure.success) return exposure;
  if (!projection.value) return fault("lens", "The shifted gate or clip range is degenerate.");
  if (!exposure.value) return fault("exposure", "Invalid photographic settings.");
  const gate: IAutoMovieFilmView.IProjection = projection.value;
  const optics: Pick<IAutoMovieFilmView, "pupilDiameter" | "exposure"> = exposure.value;
  const inputs: ReturnType<typeof frameInputs> = frameInputs(shot, start);
  const held: number | null = solve.type === "hold" ? solve.seconds : null;
  const cameraPlan: ReturnType<typeof preparePlacement> = preparePlacement(
    placement, inputs, gate, start, held === null ? interval : [held, held],
  );
  if (!cameraPlan.success) return cameraPlan;
  const evaluate: NonNullable<typeof cameraPlan.value> = cameraPlan.value;
  const focusPlan: ReturnType<typeof prepareFocus> = prepareFocus(shot.focus, inputs);
  if (!focusPlan) return fault("focus", "The focus keys do not increase in time, or an easing leaves the range from 0 to 1.");
  const focusAt: NonNullable<typeof focusPlan> = focusPlan;
  const window = { start: Math.min(interval[0], held ?? interval[0]), end: Math.max(interval[1], held ?? interval[1]) };
  const stage: IAutoMovieFilmView["environment"] = environment && request.environment.compile(environment).value;
  if (environment && !stage) return fault("scene", "The environment could not be compiled.");
  const played: IFilmResult<IStagedScene> | null = staging && prepareStagedScene(request, { shot, staging }, inputs,
    stage?.placements ?? [], physical ? clearance.radius : null);
  if (played && !played.success) return played;
  const performed: ReturnType<typeof performedScene> | null = performance && performedScene(request, queries, binding, performance,
    inputs, window, { display, physical, retain: retainSource });
  if (performed && !performed.success) return performed;
  const scene: ISceneReader = played ? stagedScene(request, queries, played.value) : performed!.value;
  let lighting: IAutoMovieFilmView["lighting"] = null;
  let draws: IAutoMovieFilmView["draws"] = [];
  if (stage && display) {
    const surfaces: ReturnType<IAutoMovieCompilerEnvironment["display"]> = request.environment.display(stage);
    if (!surfaces.success) return fault("scene", "The environment surfaces are unavailable.");
    draws = surfaces.value;
  }
  if (display && stage && shot.lightSet === null) {
    const all: ReturnType<IAutoMovieCompilerEnvironment["lights"]> = request.environment.lights(stage);
    if (!all.success) return fault("lightSet", "Unfiltered lighting is unavailable.");
    lighting = all.value;
  } else if (display && stage) {
    const sets: ReturnType<IAutoMovieCompilerEnvironment["lightSets"]> = request.environment.lightSets(stage);
    if (!sets.success) return fault("lightSet", "The environment light sets are unavailable.");
    lighting = sets.value.find((set: IAutoMovieEnvironmentLightSet): boolean => set.id === shot.lightSet) ?? null;
  }
  if (display && shot.lightSet !== null && !lighting) return fault("lightSet", "Unknown light set.");
  const cues: NonNullable<typeof shot.flames> = display ? shot.flames ?? [] : [];
  const faults: ReturnType<typeof flameFindings> = flameFindings(cues, draws, lighting, end - start);
  const surfaces: ReturnType<typeof practicalMaterials> = practicalMaterials(display ? shot : {}, draws, end - start);
  const graphics: ReturnType<typeof surfaceGraphics> = surfaceGraphics(display ? shot : {}, draws, end - start);
  if (faults.length || !surfaces.success || !graphics.success)
    return { success: false, value: null, errors: [
      ...faults, ...(surfaces.success ? [] : surfaces.errors), ...(graphics.success ? [] : graphics.errors),
    ] };
  const materials: NonNullable<typeof surfaces.value> = surfaces.value;
  const pictures: NonNullable<typeof graphics.value> = graphics.value;
  const burn: ReturnType<typeof prepareFlames> = prepareFlames(cues, draws, stage?.placements ?? [], lighting);
  const world: ReturnType<IAutoMovieCompilerEnvironment["collisionWorld"]> | null =
    physical && stage ? request.environment.collisionWorld(stage) : null;
  if (world && !world.success) return fault("clearance", "The environment collision index is unavailable.");
  function anchor(path: IAutoMovieEnvironmentAnchor["path"]): IAutoMovieRigidTransform | null {
    return stage ? request.environment.anchor({ environment: stage, path }).value?.frame ?? null : null;
  }
  const parents: Map<object, IAutoMovieRigidTransform> = new Map();
  for (const station of placementStations(placement)) {
    const parentPath: IAutoMovieEnvironmentAnchor["path"] | undefined = cameraParent(station);
    const parent: IAutoMovieRigidTransform | null = parentPath ? anchor(parentPath) : null;
    if (parentPath && !parent) return fault("placement", "The parent anchor is unavailable.");
    if (parent) parents.set(station, parent);
  }
  const safeAnchor: IAutoMovieRigidTransform | null = clearance.type === "push" && clearance.safe.type === "anchor" ?
    anchor(clearance.safe.anchor) : null;

  function desired(sample: ISceneReader.ISample): IAutoMovieResolvedCamera | null {
    return evaluate(sample.camera, parents, (key) => queries.placement(request, key).value);
  }
  const opening: ISceneReader.ISample | null = scene.read(held ?? interval[0]);
  if (!opening) return fault("source", "The opening or held pose is unavailable.");
  const placed: ReadonlyMap<string, IAutoMovieEnvironment.IPlacement> = played ? played.value.placed :
    stage && (world || retainSource) && "performers" in opening.camera ?
      placedSubjects(stage.placements, opening.camera.performers) : new Map();
  const obstacles: readonly IAutoMovieEnvironmentCollisionShape[] = world ? restObstacles(world.value, placed) : [];
  const openingSecond: number = opening.second;
  const initial: IAutoMovieResolvedCamera | null = desired(opening);
  if (!initial) return fault("placement", placement.type === "single" ?
    "The region has no height, or it reaches outside the clipping planes at the requested edges." :
    placement.type === "pair" ? "The regions have one centre, lie along the up guide or leave the clipping planes." :
    "A target, path or orientation is degenerate.");
  const fixed: IAutoMovieResolvedCamera | null = held !== null || placement.type === "fixed" ? initial : null;
  const pushes: IShotReader["pushes"][number][] = [];
  if (clearance.type === "push") {
    if (!samples.length) return fault("clearance", "Push requires a production grid or a standalone grid.");
    const safe: typeof clearance.safe = clearance.safe;
    for (const second of samples) {
      const sample: ISceneReader.ISample | null = second === openingSecond ? opening : scene.read(second);
      if (!sample) return fault("clearance", "A required push pose is unavailable.");
      const pose: IAutoMovieResolvedCamera | null = fixed ?? (sample === opening ? initial : desired(sample));
      const from: IAutoMovieVector3 | null = safe.type === "anchor" ? safeAnchor?.position ?? null :
        targetPoint(inputs, sample.camera, safe);
      if (!pose) return fault("placement", "The intended camera is unavailable at a push sample.");
      if (!from) return fault("clearance", "The safe point is unavailable.");
      const sweep: IFilmResult<IAutoMovieCompilerFilm.ISweep> = sample.sweep({ from, to: pose.position, radius: clearance.radius,
        obstacles, excluded: "performer" in safe ? safe.performer : undefined });
      if (!sweep.success) return sweep;
      const position: IAutoMovieVector3 | null = pushPosition(from, pose.position, sweep.value);
      if (!position) return fault("clearance", sweep.value.type === "uncertain" ? sweep.value.reason : "The safe point is blocked.");
      pushes.push({ second, position, sweep: sweep.value });
    }
  }
  const follows: boolean = fixed === null && framesPerformer(placement);
  function covers(second: number): boolean {
    return second >= start && second <= end && second >= interval[0] && second <= interval[1];
  }
  function place(sample: ICameraSample, second: number, side?: AutoMovieCompilerSide): IAutoMovieResolvedCamera | null {
    let pose: IAutoMovieResolvedCamera | null = fixed ?? (!side && second === openingSecond ? initial : null);
    if (!pose) pose = evaluate(sample, parents, placeCamera);
    if (!pose) return null;
    let lo: number = 0;
    let hi: number = pushes.length;
    while (lo < hi) {
      const mid: number = Math.floor((lo + hi) / 2);
      if (side === "left" ? pushes[mid]!.second < second : pushes[mid]!.second <= second) lo = mid + 1;
      else hi = mid;
    }
    return { ...pose, position: pushes[lo - 1]?.position ?? pose.position };
  }
  function camera(second: number, side?: AutoMovieCompilerSide): ReturnType<IShotReader["camera"]> {
    if (!covers(second)) return fault("source", "The requested pose lies outside the source.");
    let sample: ICameraSample = { filmSecond: second, ...(side ? { side } : {}), performers: [] };
    if (follows) {
      const posed: ISceneReader.ISample | null = scene.read(second, side);
      if (!posed) return fault("source", "The requested pose or limit is unavailable.");
      sample = posed.camera;
    }
    const pose: IAutoMovieResolvedCamera | null = place(sample, second, side);
    return pose ? { success: true, value: { camera: pose, projection: gate } } :
      fault("placement", "The camera placement is unresolved at this time.");
  }
  function read(second: number, side?: AutoMovieCompilerSide): IFilmResult<IAutoMovieFilmView> {
    if (!covers(second)) return fault("source", "The requested pose lies outside the source.");
    const sample: ISceneReader.ISample | null = scene.read(second, side);
    if (!sample) return fault("source", "The requested pose or limit is unavailable.");
    const camera: IAutoMovieResolvedCamera | null = place(sample.camera, second, side);
    if (!camera) return fault("placement", "The camera placement is unresolved at this time.");
    const focused: ReturnType<typeof focusAt> = focusAt(sample.camera, camera, second - start);
    if (!focused || focused.depth <= 0) return fault("focus", "Focus must lie in front of the actual camera.");
    return { success: true, value: {
      shotId: shot.id, shotSecond: second - start, ...sample.view(),
      practicalSurfaces: materials(second - start, side),
      surfaceGraphics: pictures(second - start, side), fonts: shot.fonts ?? [],
      environment: stage, draws, camera, projection: gate, focus: focused.depth, focusPoint: focused.point, lens, settings, ...optics,
      ...burn(second - start, side, sample.moved),
    } };
  }
  const contacts: IShotReader["contacts"] = retainSource ? contactParticipants(request.model, binding, stage, placed,
    played?.value.motion.events.filter((event): boolean => isTouch(event) && event.second >= start && event.second < end)
      .flatMap(({ bodies }) => [...bodies].map((body): string => played.value.motion.bodies[body]!.id))) : new Map();
  const common: IShotReader.IShot = { binding, stage, inputs, obstacles, pushes, contacts, read, camera };
  if (played) return { success: true, value: {
    ...common, staged: played.value, rests: fixed !== null,
    pose: (sample): IAutoMovieVector3 | null => (fixed ?? evaluate(sample, parents, placeCamera))?.position ?? null,
    course: fixed ? null : preparePlacementWay(placement, inputs, gate, start, parents),
  } };
  const { original, reader } = performed!.value;
  const footfalls: IShotReader.IPerformed["footfalls"] = retainSource && reader.footfalls.length ?
    footfallContacts(request, binding, reader, stage, draws, placed) : new Map();
  return { success: true, value: { ...common, staged: null, reader, original, footfalls } };
}
