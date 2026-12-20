import type {
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieFilmDeliveryPlan,
  IAutoMovieHumanInput,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieModelDeclaration,
  IAutoMovieMotionBinding,
  IAutoMovieMotionDefinition,
  IAutoMovieMotionOutput,
  IAutoMovieMotionPerformance,
  IAutoMovieShot,
  IAutoMovieSite,
} from "@automovie/interface";

import { AutoMovieCompiler } from "../../index";
import type { IAutoMovieCompilerStorage } from "../../index";

/** No-emit consumer example. The test program checks this file without running it. */
declare const door: IAutoMovieModelDeclaration;
declare const horse: IAutoMovieModelDeclaration;
declare const human: IAutoMovieHumanInput;
declare const stage: IAutoMovieEnvironmentDeclaration;
declare const program: IAutoMovieMotionDefinition;
declare const bindings: readonly IAutoMovieMotionBinding[];
declare const performance: IAutoMovieMotionPerformance;
declare const shot: IAutoMovieShot;
declare const transfer: IAutoMovieFilmDeliveryPlan.IRequest;
declare const decoded: readonly IAutoMovieFilmDeliveryPlan.IChannel[];
declare const storage: IAutoMovieCompilerStorage;

declare const identity: (entry: string) => IAutoMovieCompilerStorage.IIdentity;
const compiler = new AutoMovieCompiler({ identity });
const skeleton = compiler.model.product(human, { type: "skeleton" });
if (skeleton.success) skeleton.value satisfies IAutoMovieHumanSharedSkeleton;
compiler.model.product(human, { type: "sites" });
compiler.model.product(horse, { type: "sites" });
compiler.model.product(door, { type: "drivenParts" });
const model = compiler.model.compile(door);
if (model.success) {
  const sites = compiler.model.product(model.value, { type: "sites" });
  if (sites.success) sites.value satisfies readonly IAutoMovieSite[];
  else sites.value satisfies null;
}

const plan = compiler.motion.program(program);
if (plan.success) {
  const bound = plan.value.bind(bindings);
  if (!bound.success) {
    bound.value satisfies readonly IAutoMovieMotionOutput[] | null;
    bound.errors.map(error => error.occurrence);
  }
  for (const output of bound.value ?? []) {
    if (output.type === "human" && !output.value.success)
      output.value.errors.map(error => error.performer);
  }
}

compiler.add(door);
compiler.add(stage);
const layout = compiler.environment.compile(stage.id);
if (layout.success) {
  const environment = layout.value;
  compiler.environment.display(environment);
  const graph = compiler.environment.routeGraph(environment);
  if (graph.success)
    for (const link of graph.value.links)
      link.sections.map(section => [section.surfaceId, section.points, section.availableStart]);
  for (const { id: spaceId } of environment.spaces) {
    compiler.environment.stations({ environment, spaceId });
    const clear = compiler.environment.walkable({ environment, spaceId, agent: { radius: 0.3, height: 0 } });
    if (clear.success) clear.value.regions.map(region => [region.patches, region.seams]);
    const crest = compiler.environment.ground({ environment, spaceId, x: 1, z: 0.5 });
    if (crest.success && crest.value?.risePerX === null)
      crest.value.facets.map(facet => facet.risePerX);
  }
  // @ts-expect-error Flattening a path loses literal slash boundaries.
  compiler.environment.anchor({ environment, path: "west/door/hinge" });
}
if (layout.success) compiler.environment.anchor({
  environment: layout.value,
  path: ["west/door", "hinge"],
});
if (layout.success) compiler.environment.anchor({
  environment: layout.value,
  path: ["east/door", "hinge"],
});
compiler.edit({ add: [program, performance], update: [door] });
const archived = compiler.archive({ type: "performance", id: performance.id }, storage);
archived.then(result => {
  if (result.success) {
    result.value.type satisfies "restored" | "rebuilt";
    result.value.address satisfies string;
  }
  else result.value satisfies null;
});
const pin = compiler.pin();
const before = pin.motion.prepare(performance.id);
const local = compiler.motion.prepare(performance, {
  frames: [
    { performer: "door", type: "part", path: ["leaf"] },
    { performer: "guest", type: "display-site", path: ["indexTip"] },
  ],
});
if (local.success) {
  compiler.motion.extent(local.value);
  compiler.motion.record(local.value, [{ numerator: 24, denominator: 1 }]);
  const pose = local.value.read({ filmSecond: 0 });
  if (pose.success)
    for (const subject of pose.value.performers)
      for (const frame of subject.frames) frame.world.translation.x satisfies number;
}
const report = compiler.motion.diagnose(performance);
if (report.success)
  for (const row of report.value)
    if (row.outcome.success) row.outcome.value.interval.end satisfies number;
    else row.outcome.errors.map(error => error.firstDroppedAction);
compiler.remove("model", door.id);
compiler.replace([]);
pin.release();
const stale = pin.model.compile(door.id);
if (!stale.success && stale.errors.some(error => error.kind === "stale"))
  stale.value satisfies null;
if (before.success) before.value.read({ filmSecond: 0 });
const location = { file: "starter.ts", line: 1, column: 1 };
const east = { type: "scene", id: "east", name: null, performance: { ...performance, environment: stage }, location } as const;
const west = { ...east, id: "west" };
compiler.add(east);
compiler.add(west);
const selected = {
  target: "performance", scope: [{ type: "scene", id: "east" }], id: performance.id,
} as const;
compiler.motion.extent(selected);
compiler.motion.audit(selected, { numerator: 30, denominator: 1 });
compiler.motion.record(selected, [{ numerator: 30, denominator: 1 }]);
compiler.environment.compile({
  target: "environment", id: stage.id,
  scope: [...selected.scope, { type: "performance", id: selected.id }],
});
const releasedRate = pin.film.clock.rate([24, 1]);
if (!releasedRate.success)
  releasedRate.errors.some(error => error.kind === "stale");
const nested = compiler.motion.prepare(selected);
compiler.update({ ...east, performance: { ...performance, performers: [] } });
compiler.motion.extent(selected);
if (nested.success) compiler.motion.extent(nested.value);
compiler.remove("scene", east.id);
const missing = compiler.motion.extent(selected);
if (!missing.success)
  missing.errors.map(error => error.sources);
const otherUse = compiler.motion.prepare({
  ...performance, location: { ...location, file: "other.ts" },
});
if (!otherUse.success)
  for (const error of otherUse.errors) {
    error.sources.map(source => [source.file, source.line, source.column]);
    if (error.domain === "motion") error.axis satisfies string;
    else error.producer satisfies string;
  }
// @ts-expect-error A performance selection cannot bind to an environment.
compiler.environment.compile(selected);
const film = compiler.film.prepare({
  type: "sequence",
  id: "starter",
  location,
  name: null,
  rate: { numerator: 30, denominator: 1 },
  entries: [{
    type: "gap",
    id: "leader",
    location,
    frames: 450,
    filler: { r: 0, g: 0, b: 0, a: null, hex: null },
  }],
});
if (film.success) {
  const frame = film.value.read(0);
  if (frame.success && frame.value.picture.type === "gap")
    frame.value.picture.filler.r satisfies number;
  film.value.present(film.value.duration, "left");
}
compiler.add(shot);
const reference = { type: "reference", target: "shot", id: shot.id, location } as const;
const trim = { location, start: 0.5, duration: 2 };
const repeated = compiler.film.prepare({
  type: "sequence",
  id: "replay",
  location,
  name: null,
  rate: { numerator: 4, denominator: 1 },
  entries: [
    {
      type: "play", id: "fast", location, shot: reference, trim, playbackRate: 2,
      transition: { location, kind: "crossDissolve", inOffset: 0.5, outOffset: 0 },
    },
    {
      type: "play", id: "slow", location, shot: reference, trim, playbackRate: 0.5,
      transition: null,
    },
  ],
});
if (repeated.success) {
  const frame = repeated.value.read(0.75);
  if (frame.success && frame.value.picture.type === "blend") {
    frame.value.picture.incoming.view.shotSecond satisfies number;
    frame.value.picture.outgoing.view.performance.filmSecond satisfies number;
  }
  const play = { production: repeated.value, entryId: "slow" };
  compiler.film.anchor(play, 0.75, "after");
  compiler.film.inspect({
    subject: play,
    target: "guest",
    interval: [0.5, 1],
    representation: "display",
    grid: { origin: 0, rate: repeated.value.rate },
  });
}
const delivery = compiler.film.planDelivery(transfer);
if (delivery.success) {
  const assessment = compiler.film.assessDelivery(delivery.value, decoded);
  if (assessment.success && assessment.value.type === "accepted")
    assessment.value.outcomes.map(outcome => outcome.evidence);
  if (assessment.success && assessment.value.type === "plan") assessment.value.release();
  delivery.value.release();
}
const starts = compiler.film.audioStarts({
  clock: "production", interval: [0, 15], second: 0, grid: null,
  rate: 1, mode: "once", playing: true,
}, [], []);
if (starts.success)
  for (const cue of starts.value)
    if (cue.success && cue.value !== null) cue.value.delay satisfies number;
compiler.close();
