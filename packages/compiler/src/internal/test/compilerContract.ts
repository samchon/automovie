import type {
  IAutoMovieShotRegion,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieFilmDeliveryPlan,
  IAutoMovieFilmDeliveryPointer,
  IAutoMovieFilmDeliveryScene,
  IAutoMovieHumanInput,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieModelDeclaration,
  IAutoMovieMotionBinding,
  IAutoMovieMotionDefinition,
  IAutoMovieMotionOutput,
  IAutoMovieMotionPerformance,
  IAutoMovieMotionTakeProvenance,
  IAutoMovieShot,
  IAutoMovieSite,
} from "@automovie/interface";

import { AutoMovieCompiler } from "../../index";
import type { IAutoMovieCompilerFilm, IAutoMovieCompilerFilmRetainedPlay, IAutoMovieCompilerStorage } from "../../index";

/** No-emit consumer example. The test program checks this file without running it. */
declare const door: IAutoMovieModelDeclaration;
declare const horse: IAutoMovieModelDeclaration;
declare const human: IAutoMovieHumanInput;
declare const stage: IAutoMovieEnvironmentDeclaration;
declare const program: IAutoMovieMotionDefinition;
declare const bindings: readonly IAutoMovieMotionBinding[];
declare const performance: IAutoMovieMotionPerformance;
declare const shot: IAutoMovieShot;
declare const radius: number;
declare const transfer: IAutoMovieFilmDeliveryPlan.IRequest;
declare const decoded: IAutoMovieFilmDeliveryPlan.IContent;
declare const provenance: IAutoMovieMotionTakeProvenance;
declare const prior: IAutoMovieCompilerFilm.ITake;
declare const storage: IAutoMovieCompilerStorage;

declare const identity: (entry: string) => IAutoMovieCompilerStorage.IIdentity;
const props: AutoMovieCompiler.IProps = { identity };
const compiler: AutoMovieCompiler = new AutoMovieCompiler(props);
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
const archived = compiler.archive({ target: "performance", id: performance.id }, storage);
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
    { performer: "door", type: "part", path: ["rim"], feature: 0 },
    { performer: "door", type: "part", path: ["rim-0"] },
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
    if (error.domain === "motion") {
      error.axis satisfies string;
      for (const cause of error.quadratic?.errors ?? [])
        [cause.sources, cause.segments, cause.iterations, cause.domain];
    }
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
  const edit = compiler.film.layout(film.value);
  if (edit.success)
    for (const row of edit.value.entries)
      if (row.play === null) [row.filler.r, row.frames];
  const frame = film.value.read(0);
  if (frame.success && frame.value.picture.type === "gap")
    frame.value.picture.filler.r satisfies number;
  film.value.present(film.value.duration, "left");
}
const clock = compiler.film.clock;
const fps24 = { numerator: 24, denominator: 1 };
const ntsc = { numerator: 24000, denominator: 1001 };
// Expect audio ticks 2000 and 18018 respectively. No display-seconds round trip.
clock.gridTick({ frame: 1, frameRate: fps24, ticksPerSecond: 48000, rounding: "floor" });
clock.gridTick({ frame: 9, frameRate: ntsc, ticksPerSecond: 48000, rounding: "ceiling" });
const ticks = clock.ticksPerFrame([1, 48000], ntsc);
if (ticks.success) {
  const exact = clock.boundary(9, ticks.value);
  if (exact.success) clock.frame(exact.value, ticks.value);
  // Halfway to the next frame, so exact decoding must refuse.
  const partial = clock.frame(19019, ticks.value);
  if (!partial.success) partial.errors.map(error => error.kind);
}
const fps3 = { numerator: 3, denominator: 1 };
// Distinct safe frame indices have identical binary64 display seconds here.
for (const frame of [6755399441055745, 6755399441055746]) {
  clock.seconds(frame, fps3);
  clock.gridTick({ frame, frameRate: fps3, ticksPerSecond: 3, rounding: "nearest" });
}
const staged = compiler.film.display({
  ...shot,
  source: { ...shot.source, start: { type: "frame", frame: 1, rate: fps24, location } },
  events: [{
    id: "bell", location, kind: "contact", subjects: ["door"],
    at: { type: "frame", frame: 9, rate: ntsc, location },
    window: { from: 0.3, to: 0.4 },
  }],
});
if (staged.success) {
  staged.value.scene.nodes.map(node => node.id);
  staged.value.shot.interactions.map(row => [row.shotSecond, row.interaction.filmSecond]);
  // @ts-expect-error A detached display is not an authored shot.
  compiler.add(staged.value.shot);
}
compiler.add(shot);
const reference = { type: "reference", target: "shot", id: shot.id, location } as const;
const trim = { location, start: 0.5, duration: 2 };
const replay = {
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
      type: "play", id: "slow", location, shot: reference,
      trim: { location, start: 0.75, duration: 1.75 }, playbackRate: 0.5,
      transition: null,
    },
  ],
} as const;
const repeated = compiler.film.prepare(replay);
if (repeated.success) {
  // Expected visible spans [0, 1) and [0.5, 4.5), source trims [0.5, 2.5) each.
  const spans = compiler.film.layout(repeated.value);
  if (spans.success)
    spans.value.entries.map(entry => [entry.play?.central, entry.play?.trim, entry.play?.played]);
  // At 4 fps the 18 encoded frames exclude the terminal pose.
  const schedule = compiler.film.schedule(repeated.value);
  if (schedule.success) schedule.value.frames.map(row => repeated.value.frame(row.index));
  // At frame 3 the incoming shot reads 0.625 s and the outgoing shot reads 2 s.
  const frame = repeated.value.read(0.75);
  if (frame.success && frame.value.picture.type === "blend") {
    frame.value.picture.incoming.view.shotSecond satisfies number;
    frame.value.picture.outgoing.view.shotSecond satisfies number;
  }
  const play: IAutoMovieCompilerFilmRetainedPlay = { type: "retained", production: repeated.value, entryId: "slow" };
  compiler.film.anchor({ type: "current", sequenceId: "replay", entryId: "slow" }, 0.75, "after");
  const ambiguous: Omit<typeof play, "sequenceId"> & Record<"sequenceId", string> = { ...play, sequenceId: "replay" };
  // @ts-expect-error A retained play cannot also select a potentially different current edit.
  compiler.film.anchor(ambiguous, 0.75, "after");
  const anchor = compiler.film.anchor(play, 0.75, "after");
  if (anchor.success) {
    const first = {
      production: repeated.value, productionId: "sample", take: "first",
      source: { module: "film.ts", export: "start" }, provenance, anchor: anchor.value,
    };
    compiler.film.save(first);
    const parent = { ...prior, ...first };
    compiler.film.admit(parent);
    const child = compiler.film.prepare({ ...replay, id: "alternate" });
    if (child.success) {
      const join = compiler.film.anchor({ type: "retained", production: child.value, entryId: "slow" }, 0.75, "after");
      if (join.success)
        compiler.film.branch({
          production: child.value, productionId: first.productionId, provenance,
          parent, take: "next", join: join.value,
          source: { module: "branch.ts", export: "alternate" },
        });
    }
    // @ts-expect-error A new save supplies no original bytes or independent file identity.
    compiler.film.admit(first);
  }
  compiler.film.inspect({
    check: "visibility",
    subject: play,
    target: "guest",
    interval: [0.5, 1],
    representation: "display",
    grid: { origin: 0, rate: repeated.value.rate },
  });
  const events = compiler.film.events(repeated.value);
  if (events.success)
    for (const row of events.value) {
      if (row.interaction === null || row.interaction.velocity === null) continue;
      [row.interaction.filmSecond, row.shotSecond, row.productionSecond, row.interaction.velocity.x];
      // @ts-expect-error Motion evidence is not editable through a film occurrence.
      row.interaction.velocity.x = 0;
    }
  if (events.success)
    events.value.map(row => [row.entryId, row.frame, row.action?.name,
      row.interaction?.velocity, row.interaction?.actor, row.interaction?.target,
      row.interaction?.object, row.shotSecond, row.sound?.contact?.participants,
      row.sound?.distanceMeters]);
}
const short = {
  type: "play", location, playbackRate: 1, transition: null,
  trim: { location, start: 0, duration: 0.01 },
} as const;
const pushed = compiler.film.prepare({
  ...replay, id: "seq", rate: { numerator: 30, denominator: 1 },
  entries: [
    { ...short, id: "prelude", shot: reference },
    { ...short, id: "short", shot: {
      ...shot, id: "push", clearance: {
        type: "push", location, radius,
        safe: { type: "anchor", location, anchor: ["west/door", "hinge"] },
      },
    } },
  ],
});
const subframe = pushed.success && compiler.film.inspect({
  subject: { type: "retained", production: pushed.value, entryId: "short" }, target: "guest",
  check: "clearance", interval: [0.01, 0.02], representation: "proxy",
  grid: { origin: 0, rate: { numerator: 30, denominator: 1 } },
});
if (subframe && subframe.success) {
  // A pushed play needs one start sample and zero encoded frames in this interval.
  const starts = subframe.value.samples.filter(sample => sample.origin.type === "start");
  const frames = subframe.value.samples.filter(sample => sample.origin.type === "frame");
  [starts.length, frames.length, subframe.value.verdict.type];
  for (const sample of starts)
    if (sample.sweep?.type === "hit") sample.sweep.safeFraction satisfies number;
  subframe.value.evidence.map(piece => [piece.shapes, piece.domain, piece.verdict.type]);
}
compiler.film.inspect({
  subject: shot, target: "face", check: "visibility", interval: [0, 1],
  grid: null, representation: "display",
  occlusions: [{ blocker: "lamp", interval: [0, 0.25], reason: "reveal" }],
});
const truck = {
  type: "path", location, rotation: { x: 0, y: 0, z: 0, w: 1 },
  path: { join: "straight", points: [{ x: 0, y: 0, z: 0 }, { x: 6, y: 0, z: 0 }] },
  keys: [{ location, seconds: 0, distance: 0 }, { location, seconds: 3, distance: 6 }],
} as const;
const view = compiler.film.view({
  ...shot, placement: truck,
  focus: { type: "site", location, performer: "door", path: ["bell", "button"] },
}, 2);
if (view.success) [view.value.pupilDiameter, view.value.focusPoint, view.value.exposure];
compiler.film.view({
  ...shot,
  source: { ...shot.source, start: { type: "cue", location, track: "stage", event: "charge", index: 0 } },
  focus: { type: "part", location, performer: "door", path: ["rim"], feature: 0 },
}, 6);
// @ts-expect-error Generated part ordinals do not address a joint or site.
compiler.film.view({ ...shot, focus: { type: "site", location, performer: "door", path: ["rim"], feature: 0 } }, 6);
compiler.film.view({ ...shot, placement: {
  type: "fixed", location, anchor: ["west/door", "hinge"],
  frame: { position: { x: 0, y: 0, z: 0 }, rotation: truck.rotation },
} }, 0);
// @ts-expect-error A flat string loses the distinction between two literal paths.
compiler.film.view({ ...shot, placement: { type: "fixed", location, anchor: "west/door/hinge", frame: { position: { x: 0, y: 0, z: 0 }, rotation: truck.rotation } } }, 0);
const optics: Omit<IAutoMovieFilmDeliveryScene.ICamera, "aspectRatio"> = {
  shot, crop: { left: 0.2, right: 1, top: 0, bottom: 0.75 },
};
const exportScene: IAutoMovieFilmDeliveryScene = {
  type: "scene", scene: shot.scene, evaluation: { type: "snapshot", clip: "at", seconds: 0.5 },
  camera: { ...optics, aspectRatio: 16 / 9 },
};
compiler.film.planDelivery({ ...transfer, ...exportScene });
// @ts-expect-error Camera delivery requires a defined gate aspect.
optics satisfies IAutoMovieFilmDeliveryScene.ICamera;
declare const stream: IAutoMovieFilmDeliveryPlan.IStream;
const lensChannel: IAutoMovieFilmDeliveryPointer = { ...stream, type: "pointer", pointer: "/cameras/0/perspective/yfov" };
const lightChannel: IAutoMovieFilmDeliveryPointer = { ...stream, type: "pointer", pointer: "/extensions/KHR_lights_punctual/lights/1/intensity" };
[lensChannel, lightChannel, { ...stream, type: "node", node: 0, property: "rotation" }] satisfies IAutoMovieFilmDeliveryPlan.IChannel[];
const mixed: Omit<IAutoMovieFilmDeliveryPointer, "node"> & Record<"node", number> = { ...lensChannel, node: 0 };
// @ts-expect-error Pointer targets cannot carry a node even via a variable.
mixed satisfies IAutoMovieFilmDeliveryPlan.IChannel;
const delivery = compiler.film.planDelivery(transfer);
if (model.success)
  compiler.film.planDelivery({ ...transfer, type: "model", model: model.value, evaluation: { type: "rest" } });
if (delivery.success) {
  for (const channel of delivery.value.expected.channels)
    if (channel.type === "node") [channel.node, channel.property, channel.interpolation];
    else [channel.pointer, channel.interpolation];
  // @ts-expect-error Channels alone cannot verify static geometry or materials.
  compiler.film.assessDelivery(delivery.value, decoded.channels);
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

const regionOrigin: IAutoMovieShotRegion.IFrame = {
  type: "part", path: ["door"], feature: "knob", location: { file: "door.ts", line: 1, column: 1 },
};
// @ts-expect-error A site cannot select an additional part feature.
({ ...regionOrigin, type: "site" } satisfies IAutoMovieShotRegion.IFrame);
