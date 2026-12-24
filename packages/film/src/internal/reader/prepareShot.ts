import type {
  AutoMovieCompilerSide, IAutoMovieCompilerEnvironment, IAutoMovieCompilerMotion,
  IAutoMovieCompilerRequest, IAutoMovieEnvironmentAnchor, IAutoMovieEnvironmentCollisionShape,
  IAutoMovieEnvironmentLightSet, IAutoMovieFilmView, IAutoMoviePerformanceReader, IAutoMovieResolvedCamera,
  IAutoMovieRigidTransform, IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";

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
import { pushPosition } from "../camera/pushPosition";
import { targetPoint } from "../camera/targetPoint";
import { refuse } from "../diagnostics/refuse";
import { displayTime } from "../edit-clock/displayTime";
import { flameFindings } from "../lighting/flameFindings";
import { prepareFlames } from "../lighting/prepareFlames";
import type { IShotReader } from "./IShotReader";
import { cameraParent } from "./cameraParent";
import { eventFrames } from "./eventFrames";
import { candidates } from "./candidates";
import { contactParticipants } from "./contactParticipants";
import { footfallContacts } from "./footfallContacts";
import { placedSubjects } from "./placedSubjects";
import { practicalMaterials } from "./practicalMaterials";
import { restObstacles } from "./restObstacles";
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
  const { shot, performance, environment, performers, range } = binding;
  const { lens, exposure: settings, clearance, placement, solve } = shot;
  const physical: boolean = collision || clearance.type === "push";
  const start: number = displayTime(range.start);
  const end: number = displayTime(range.end);
  function fault(field: string, reason: string): ReturnType<typeof refuse> {
    return refuse("film.prepare", field === "lens" || field === "exposure" || field === "focus" ? "optics" :
      field === "clearance" ? "clearance" : "framing", [field], shot.id,
      "A supported shot with all dependencies available", reason, "Review the selected shot field and its referenced inputs.");
  }
  if (!performance) {
    // @todo Prepare the bodies of a staging in place of a performance. Every view,
    // check, event and sound of a staged scene waits for it.
    const [error] = AutoMovieGeometryRefusalOperations.unwritten("film.prepare of a staged scene", { shot: shot.id }).errors;
    return { success: false, value: null, errors: [{ ...error!, kind: "service", segments: ["scene", "staging"] }] };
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
  const source: ReturnType<IAutoMovieCompilerMotion["author"]["prepare"]> = request.motion.author.prepare(performance, {
    ...(retainSource ? {} : { interval: window }),
    // @todo `keypoints` of the performance reader serves the joints of a
    // skeleton. Once it serves every joint of a model, a body without a
    // skeleton gives pose hints here as well.
    frames: [...inputs.frames, ...eventFrames(shot.events)], display: display ? performers : [], keypoints: display ? performers : [],
    // Motion publishes no shape of a prop and refuses such a request.
    shapes: physical ? performers : [],
  });
  const prepared: ReturnType<IAutoMovieCompilerMotion["author"]["prepare"]> = source.success && retainSource ?
    request.motion.author.prepare(source.value, { interval: window }) : source;
  if (!prepared.success) return { success: false, value: null, errors: prepared.errors.map((error) => ({
    ...refuse("film.window", "service", ["scene", "performance"], error.value,
      error.expected, error.reason, error.fix).errors[0]!,
    ...(error.location ? { location: error.location } : {}),
  })) };
  const reader: IAutoMoviePerformanceReader = prepared.value;
  const stage: IAutoMovieFilmView["environment"] = environment && request.environment.compile(environment).value;
  if (environment && !stage) return fault("scene", "The environment could not be compiled.");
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

  function desired(sample: IAutoMoviePerformanceReader.ISample): IAutoMovieResolvedCamera | null {
    return evaluate(sample, parents, (key) => queries.placement(request, key).value);
  }
  const opening: ReturnType<typeof reader.read> = reader.read({ filmSecond: held ?? interval[0] });
  if (!opening.success) return fault("source", "The opening or held pose is unavailable.");
  const placed: ReturnType<typeof placedSubjects> = stage && (world || retainSource) ?
    placedSubjects(stage.placements, opening.value.performers) : new Map();
  const obstacles: readonly IAutoMovieEnvironmentCollisionShape[] = world ? restObstacles(world.value, placed) : [];
  const openingSecond: number = opening.value.filmSecond;
  const initial: IAutoMovieResolvedCamera | null = desired(opening.value);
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
      const sample: ReturnType<typeof reader.read> = second === openingSecond ? opening : reader.read({ filmSecond: second });
      if (!sample.success) return fault("clearance", "A required push pose is unavailable.");
      const pose: IAutoMovieResolvedCamera | null = fixed ?? (sample === opening ? initial : desired(sample.value));
      const from: IAutoMovieVector3 | null = safe.type === "anchor" ? safeAnchor?.position ?? null :
        targetPoint(inputs, sample.value, safe);
      if (!pose) return fault("placement", "The intended camera is unavailable at a push sample.");
      if (!from) return fault("clearance", "The safe point is unavailable.");
      const shapes: IAutoMovieEnvironmentCollisionShape[] = candidates(
        obstacles, from, pose.position, clearance.radius, sample.value.shapes,
        "performer" in safe ? safe.performer : undefined,
      );
      const sweep: ReturnType<typeof queries.push> = queries.push(request, { from, to: pose.position, radius: clearance.radius, shapes });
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
    if (!pose) pose = evaluate(side ? { ...sample, side } : sample, parents, placeCamera);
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
    let sample: ICameraSample = { filmSecond: second, performers: [] };
    if (follows) {
      const posed: ReturnType<typeof reader.read> = reader.read(side ? { filmSecond: second, side } : { filmSecond: second });
      if (!posed.success) return fault("source", "The requested performance pose or limit is unavailable.");
      sample = posed.value;
    }
    const pose: IAutoMovieResolvedCamera | null = place(sample, second, side);
    return pose ? { success: true, value: { camera: pose, projection: gate } } :
      fault("placement", "The camera placement is unresolved at this time.");
  }
  function read(second: number, side?: AutoMovieCompilerSide): IFilmResult<IAutoMovieFilmView> {
    if (!covers(second)) return fault("source", "The requested pose lies outside the source.");
    const sample: ReturnType<typeof reader.read> = reader.read(side ? { filmSecond: second, side } : { filmSecond: second });
    if (!sample.success) return fault("source", "The requested performance pose or limit is unavailable.");
    const camera: IAutoMovieResolvedCamera | null = place(sample.value, second, side);
    if (!camera) return fault("placement", "The camera placement is unresolved at this time.");
    const focused: ReturnType<typeof focusAt> = focusAt(side ? { ...sample.value, side } : sample.value, camera, second - start);
    if (!focused || focused.depth <= 0) return fault("focus", "Focus must lie in front of the actual camera.");
    return { success: true, value: {
      shotId: shot.id, shotSecond: second - start, performance: sample.value,
      practicalSurfaces: materials(second - start, side),
      surfaceGraphics: pictures(second - start, side), fonts: shot.fonts ?? [],
      environment: stage, draws, camera, projection: gate, focus: focused.depth, focusPoint: focused.point, lens, settings, ...optics,
      ...burn(second - start, side, sample.value.performers),
    } };
  }
  const contacts: IShotReader["contacts"] = retainSource ? contactParticipants(request.model, binding, stage, placed) : new Map();
  const footfalls: IShotReader["footfalls"] = retainSource && reader.footfalls.length ?
    footfallContacts(request, binding, reader, stage, draws, placed) : new Map();
  return { success: true, value: { binding, reader, original: source.value!, stage, inputs, obstacles, pushes, contacts, footfalls, read, camera } };
}
