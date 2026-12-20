import type {
  IAutoMovieHumanInput,
  IAutoMovieMotionBinding,
  IAutoMovieMotionDefinition,
  IAutoMovieMotionHumanPartReachBoth,
  IAutoMovieMotionHumanPartReachThread,
  IAutoMovieMotionMovementDrawn,
  IAutoMovieMotionPerformance,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieCompiler } from "../../index";

/** Type-check the public authoring boundary without executing any laws. */
declare const body: IAutoMovieHumanInput;
declare const frame: IAutoMovieRigidTransform;
declare const cloth: IAutoMovieMotionPerformance.IProp;
declare const quiet: IAutoMovieMotionPerformance.IAction;
declare const load: IAutoMovieMotionMovementDrawn;
declare const hand: IAutoMovieMotionHumanPartReachBoth["props"]["left"];
declare const orientation: IAutoMovieRigidTransform;
const location = { file: "bell.ts", line: 1, column: 1 };
const compiler = new AutoMovieCompiler();
const bell = {
  type: "program", id: "pressBell", location,
  parameters: [
    { type: "human", name: "who" },
    { type: "seconds", clock: "duration", name: "hold", minimum: 0.05, maximum: 2, default: 0.3 },
  ],
  commands: [{
    type: "compose", id: "press", source: "press", location, input: "who",
    law: {
      type: "human",
      timing: { type: "sequence", props: { phases: [
        { name: "reach", length: { type: "transport", reach: 0.5 }, event: false },
        { name: "press", length: { type: "parameter", name: "hold" }, still: true },
        { name: "release", length: { type: "transport", reach: 0.5 } },
      ] } },
      base: { type: "entered", props: {} },
      parts: [
        { type: "input", operation: "reachArm", index: 0, as: "arm" },
        { type: "input", operation: "lookAt", index: 1, requires: ["arm"] },
      ],
      policy: { decisive: "press" },
    },
  }],
  outputs: ["press"],
} satisfies IAutoMovieMotionDefinition;
const target = { type: "site", entity: "bell", site: "button" } as const;
const actor = {
  type: "human", name: "who", performer: "a",
  binding: { operands: [
    { type: "reachArm", props: {
      side: "right", shape: "point", start: "start", back: "end", beneath: "base",
      stages: [{
        type: "goal", start: "press", end: "release",
        goal: { effector: { type: "hand", side: "right", surface: "indexTip" }, target, offset: orientation },
      }],
    } },
    { type: "lookAt", props: { start: "start", end: "end", target, recruit: "head" } },
  ] },
} satisfies IAutoMovieMotionBinding;
const source = { type: "spawn", subject: body, frame } as const;
const press = { id: "press", location, program: bell, bindings: [actor] };
const session = {
  type: "performance", id: "lesson", location,
  cues: { score: { type: "beats", beats: { bpm: 90, count: 16 } }, stage: [{ name: "charge", time: 1 }] },
  performers: [
    {
      id: "a", location, source, profile: { proficiency: { type: "level", level: "trained" } },
      layers: [{ type: "wholeFilm", layer: { type: "breath" } }],
      actions: [
        { ...quiet, id: "wait", until: { type: "share", ratio: 0.5 } },
        press, { ...quiet, id: "overlay", overlay: "press" },
        { ...quiet, id: "join", at: { after: [
          { performer: "a", action: "press" }, { performer: "a", action: "overlay" },
          { performer: "b", action: "listen" },
        ] } },
      ],
    },
    {
      id: "b", location, source, profile: { proficiency: { type: "level", level: "amateur" } },
      actions: [{ ...quiet, id: "listen", at: { track: "score", event: "beat", index: 2 } }],
    },
  ],
  props: [cloth, { id: "bell", frame, location, points: { button: {
    point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 0, z: 1 },
  } } }],
  forces: [{ kind: "impulse", subject: "b", time: 1, at: "sternum", impulse: { x: 0, y: 0, z: 1 } }],
} satisfies IAutoMovieMotionPerformance;
const program = compiler.motion.program(bell);
if (program.success) {
  program.value.bind([actor], { performance: session });
  // A five-second hold must refuse on the hold axis with the authored range.
  const refusal = program.value.bind([actor, { type: "seconds", name: "hold", value: 5 }], { performance: session });
  if (!refusal.success) refusal.errors.map(error => error.occurrence);
}
const prepared = compiler.motion.prepare(session, {
  frames: [{ performer: "a", type: "display-site", path: ["indexTip"] }],
});
if (!prepared.success) {
  prepared.errors.map(error => error.domain === "motion" ? error.axis : error.segments);
  prepared.value?.read({ filmSecond: 0 });
}
if (prepared.success) {
  const take = prepared.value;
  const instant = { filmSecond: 0.5 };
  take.soft("cloth", instant);
  take.softRim("cloth", "hem", instant);
  take.softLoad("cloth", "a", "right", instant);
  const missing = take.softRim("cloth", "unknown", instant);
  if (!missing.success) missing.errors.map(error => error.axis);
  take.contacts.map(contact => [contact.performer, contact.counterpart, contact.kind]);
  take.interactions.map(hit => [hit.filmSecond, hit.point, hit.force, hit.impulse]);
  // @ts-expect-error A caller cannot alter the attachment retained for replay.
  take.custody[0]!.frame.position.x = 0;
  const request = { performance: take, performer: "a", interval: { start: 0, end: 1 } };
  const window = compiler.motion.shapeWindow(request);
  const bound = compiler.motion.boundWindow(request);
  if (window.success && bound.success) {
    for (const boundary of bound.value.boundaries) {
      const sample = window.value.read({ filmSecond: boundary.filmSecond });
      if (sample.success) sample.value.shapes.map(shape => [shape.id, shape.geometry]);
      if (boundary.left !== null) window.value.read({ filmSecond: boundary.filmSecond, side: "left" });
    }
  }
  const check = compiler.motion.inspect(take, {
    interval: request.interval, pair: ["a", "b"], representation: "proxy", clearance: 0, terminal: true,
  });
  if (check.success) check.value.evidence.map(row => [row.shapes, row.domain, row.verdict.type]);
}
const tow = { ...load, leader: { type: "occurrence", performer: "ox2", action: "walk" } } satisfies IAutoMovieMotionMovementDrawn;
const twoHands = {
  type: "reachBoth", clock: { type: "prepared", command: "approach" }, props: { left: hand, right: hand },
} satisfies IAutoMovieMotionHumanPartReachBoth;
const glove = {
  type: "reachThread", props: {
    limb: "rightArm", garment: "cloth", opening: "cuff", times: { opening: "enter", clear: "clear" },
    material: {
      type: "glove", ready: "ready",
      performance: { type: "reference", target: "performance", id: "holder", location },
      stalls: { thumb: [0, 1, 2], index: [3, 4, 5], middle: [6, 7, 8], ring: [9, 10, 11], little: [12, 13, 14] },
    },
  },
} satisfies IAutoMovieMotionHumanPartReachThread;
// @ts-expect-error A solved clock cannot enter the authored reach.
({ ...twoHands, clock: { time: () => 1 } } satisfies IAutoMovieMotionHumanPartReachBoth);
// @ts-expect-error The holder supplies particles through the named performance.
({ ...glove.props.material, particles: () => [] } satisfies NonNullable<IAutoMovieMotionHumanPartReachThread["props"]["material"]>);
// @ts-expect-error Object identity does not identify a placed leader.
({ ...tow, leader: { performer: "ox2" } } satisfies IAutoMovieMotionMovementDrawn);
