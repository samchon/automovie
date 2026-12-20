import type {
  IAutoMovieIntentUntilProximity,
  IAutoMovieMotionSpacingDriven,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanInput,
  IAutoMovieMotionHumanAgainst,
  IAutoMovieMotionHumanPartLimb,
  IAutoMovieMotionHumanPartPoseKeys,
  IAutoMovieMotionHumanOperationLength,
  IAutoMovieMotionFlightBounce,
  IAutoMovieMotionFlightLaunch,
  IAutoMovieMotionFlightPlane,
  IAutoMovieMotionHumanPartStanceSupport,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionBeat,
  IAutoMovieMotionBinding,
  IAutoMovieMotionDefinition,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartReachBoth,
  IAutoMovieMotionHumanPartReachThread,
  IAutoMovieMotionMovementDrawn,
  IAutoMovieMotionMovementLegged,
  IAutoMovieMotionMovementLeggedPose,
  IAutoMovieMotionMovementClothFollow,
  IAutoMovieMotionMovementClothDressing,
  IAutoMovieMotionMovementClothClosure,
  IAutoMovieMotionRigidCloth,
  IAutoMovieMotionSpacingAvoiding,
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionPerformance,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieCompiler } from "../../index";
import type { IAutoMovieCompilerMotion } from "../../index";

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
const clock = compiler.motion.program({
  type: "program", id: "placed-clock", location,
  parameters: [
    { type: "seconds", name: "a", clock: "local" }, { type: "seconds", name: "b", clock: "local" },
    { type: "placement", name: "placement" },
  ],
  commands: [{ type: "clock", source: "marks", id: "time", location, cuts: ["a", "b"], placement: "placement" }],
  outputs: ["time"],
});
if (clock.success) {
  // Project once. Local [0, 2] becomes film [10, 14].
  const placed = clock.value.bind([
    { type: "seconds", name: "a", value: 0 }, { type: "seconds", name: "b", value: 2 },
    { type: "placement", name: "placement", value: { offset: 10, scale: 2 } },
  ]);
  if (placed.success)
    for (const output of placed.value)
      if (output.type === "clock") output.value.projected satisfies readonly number[];
}
const movement = compiler.motion.program({
  type: "program", id: "travel", location, parameters: [{ type: "movement", name: "route" }],
  commands: [{ type: "solve", id: "track", source: "track", location, law: { type: "movement", movement: "route" } }],
  outputs: ["track"],
});
const start = { x: 0, y: 0, z: 0 };
const end = { x: 2, y: 0, z: 0 };
const velocity = { x: 1, y: 0, z: 0 };
if (movement.success) {
  movement.value.bind([{ type: "movement", name: "route", value: {
    type: "entity", course: { type: "states", states: [
      { time: 0, position: start, velocity }, { time: 1, position: velocity },
      { time: 2, position: end, velocity },
    ], limits: { maximum: 1 } },
  } }]);
  movement.value.bind([{ type: "movement", name: "route", value: {
    type: "entity", course: { type: "path", path: { points: [start, end], join: "straight" },
      run: [{ time: 0, distance: 0 }, { time: 1, distance: 1 }, { time: 2, distance: 1 }, { time: 3, distance: 2 }] },
    travels: [{ type: "track", link: "arm", launch: 45, release: 1.5,
      profile: { type: "minimum-jerk", from: 0, to: 90, start: 0, end: 2 } }],
  } }]);
}
const flight = compiler.motion.program({
  type: "program", id: "flight", location,
  parameters: [
    { type: "flightLaunch", name: "launch" }, { type: "flightPlane", name: "plane" },
    { type: "flightBounce", name: "bounce" },
  ],
  commands: [
    { type: "solve", id: "ball", source: "ball", location, law: { type: "flightLaunch", launch: "launch" } },
    { type: "solve", id: "impact", source: "impact", location, law: { type: "flightImpact", flight: "ball", plane: "plane" } },
    { type: "choice", id: "follow", source: "follow", location, selector: { type: "contact", slot: "impact" },
      labels: ["hit", "miss", "refused"], cases: [
        { label: "hit", call: {
          type: "call", source: "bounce",
          bindings: [{ type: "slot", slot: "impact", target: "input" }, { type: "input", source: "bounce", target: "law" }],
          definition: {
            type: "program", id: "continue", location,
            parameters: [{ type: "flightImpact", name: "input" }, { type: "flightBounce", name: "law" }],
            commands: [
              { type: "receive", id: "hit", source: "hit", location, kind: "flightImpact", input: "input" },
              { type: "solve", id: "next", source: "next", location, law: { type: "flightContinuation", impact: "hit", bounce: "law" } },
            ],
            outputs: ["next"],
          },
        } },
        { label: "miss", call: { type: "call", source: "miss", bindings: [],
          definition: { type: "program", id: "miss", location, parameters: [], commands: [], outputs: [] } } },
        { label: "refused", call: { type: "call", source: "refused", bindings: [],
          definition: { type: "program", id: "refusal", location, parameters: [], commands: [], outputs: [] } } },
      ] },
  ], outputs: ["impact", "follow"],
});
declare const launch: IAutoMovieMotionFlightLaunch;
declare const plane: IAutoMovieMotionFlightPlane;
declare const bounce: IAutoMovieMotionFlightBounce;
if (!flight.success) flight.errors.map(error => error.kind);
else {
  const attempt = flight.value.bind([
    { type: "flightLaunch", name: "launch", value: launch },
    { type: "flightPlane", name: "plane", value: plane },
    { type: "flightBounce", name: "bounce", value: bounce },
  ]);
  for (const output of attempt.value ?? [])
    if (output.type === "flightImpact") {
      if (!output.value.success) output.value.errors.map(error => error.axis);
      else if (output.value.value !== null) output.value.value.time satisfies number;
    }
}
const contact = { x: 0, y: 0.1, z: 0 };
const fixed = {
  type: "limb", props: {
    limb: "rightArm", start: "press", end: "release", on: { type: "root", entity: "cart" },
    goal: { point: end, bend: { x: 0, y: 1, z: 0 }, reach: "exact", planted: true, contact,
      rotation: { x: 0, y: 0, z: 0, w: 1 }, limits: [{ contact, bound: 0 }], freedom: { type: "fixed" } },
  },
} satisfies IAutoMovieMotionHumanOperand;
const rolled = {
  ...fixed, props: { ...fixed.props, goal: { ...fixed.props.goal, rotation: { x: 1, y: 0, z: 0, w: 0 } } },
} satisfies IAutoMovieMotionHumanOperand;
// Same pivot, two contact positions 0.2 m apart.
declare const family: IAutoMovieHumanLimbGoal.IFamily;
const solved = { ...rolled.props.goal, family };
// @ts-expect-error A complete prior solver family cannot be supplied through a variable.
solved satisfies IAutoMovieMotionHumanPartLimb.IGoal;
// @ts-expect-error Even an inline family with all required methods is a prior solver.
({ ...rolled.props.goal, family } satisfies IAutoMovieMotionHumanPartLimb.IGoal);
const posture = { root: start, yaw: 0, pitch: 0, roll: 0, joints: {}, limbs: { rightArm: rolled.props.goal } };
const settle = { type: "settle", props: {
  posture, frame: fixed.props.on, start: "entry", end: "ready",
} } satisfies IAutoMovieMotionHumanOperand;
const keys = { type: "poseKeys", props: { frame: "entry", keys: [
  { time: "ready", posture }, { time: "release", posture },
] } } satisfies IAutoMovieMotionHumanOperand;
const fitted = { ...posture, limbs: { rightArm: solved } };
// @ts-expect-error Entering a live frame still requires authored goals.
({ ...settle, props: { ...settle.props, posture: fitted } } satisfies IAutoMovieMotionHumanOperand);
const changedKeys = [{ time: "ready", posture }, { time: "release", posture: fitted }] as const;
// @ts-expect-error Check the public key before array inference can erase the second goal's family.
changedKeys[1] satisfies IAutoMovieMotionHumanPartPoseKeys["props"]["keys"][number];
// @ts-expect-error The pair keeps the same frame and times, changing only the second goal.
({ ...keys, props: { ...keys.props, keys: changedKeys } } satisfies IAutoMovieMotionHumanOperand);
const blade = { type: "wields", against: { performer: "a", action: "strike" } } satisfies IAutoMovieMotionHumanAgainst;
// @ts-expect-error A second performer can have an action with the same name.
({ ...blade, against: "strike" } satisfies IAutoMovieMotionHumanAgainst);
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
        { type: "input", operation: "reachArm", name: "press", as: "arm" },
        { type: "input", operation: "lookAt", name: "gaze", requires: ["arm"] },
      ],
      policy: { decisive: "press" },
    },
  }],
  outputs: ["press"],
} satisfies IAutoMovieMotionDefinition;
const target = { type: "site", entity: "bell", site: "button" } as const;
declare const priorPart: IAutoMovieMotionHumanPreparedPart;
const grip = { type: "gripOn", props: {
  target, side: "right", time: "press", beneath: "base",
} } satisfies IAutoMovieMotionHumanOperand;
// @ts-expect-error Refer to the supporting slot instead of replaying an earlier fit.
({ ...grip, props: { ...grip.props, beneath: priorPart } } satisfies IAutoMovieMotionHumanOperand);
const floor = { type: "layer", environment: { type: "reference", target: "environment", id: "set", location },
  space: "hall", surfaceId: "ramp" } as const;
declare const gait: IAutoMovieMotionMovementLegged.ITravel;
declare const poseKeys: IAutoMovieMotionMovementLeggedPose["keys"];
declare const supportPath: IAutoMovieMotionTrajectory.ITrajectory;
declare const previousPlan: IAutoMovieMotionTrajectory.IPlan;
const animal = { type: "reference", target: "model", id: "ox", location } as const;
const gaitOnRig = { ...gait, type: "legged", model: animal, ground: floor } satisfies IAutoMovieMotionMovementLegged;
const measured = { ...gait, type: "footfalls", body: { withers: 1.5, hip: 1.2 } } satisfies IAutoMovieMotionMovementLegged;
// @ts-expect-error A rig owns its measurements even when the source is a variable.
({ ...gaitOnRig, body: measured.body } satisfies IAutoMovieMotionMovementLegged);
declare const table: IAutoMovieMotionMovementLeggedPose["table"];
const stand = {
  type: "leggedPose", model: animal, ground: floor, table, keys: poseKeys, trajectory: supportPath,
} satisfies IAutoMovieMotionMovementLeggedPose;
// @ts-expect-error Use the support path, never the result of a different plan.
({ ...stand, trajectory: previousPlan } satisfies IAutoMovieMotionMovementLeggedPose);
const stationary: IAutoMovieMotionMovementLeggedPose = {
  type: "leggedPose", model: animal, ground: { type: "plane", height: 0 }, table, keys: poseKeys,
};
const lane: IAutoMovieMotionSpacingDriven.ILane = {
  id: "main", width: 3.5, limit: 10,
  trajectory: { kind: "timed", samples: [{ time: 30, x: 3, z: 20 }, { time: 40, x: 3, z: 70 }] },
};
// @ts-expect-error A planned path cannot supply authored lane observations.
({ ...lane, trajectory: previousPlan } satisfies IAutoMovieMotionSpacingDriven.ILane);
declare const timed: IAutoMovieMotionTrajectory.ITimed;
// @ts-expect-error Sample times alone cannot drive the stride speed profile.
({ ...gaitOnRig, trajectory: timed } satisfies IAutoMovieMotionMovementLegged);
const gate = {
  subject: "gate", footprint: [start, end, { x: 0, y: 0, z: 1 }], bottom: 0, top: 2,
  motion: { type: "translation", frame, velocity },
} satisfies IAutoMovieMotionSpacingAvoiding.IObstacle;
// @ts-expect-error External obstacle motion would bypass placed movement dependencies.
({ ...gate, motion: (t: number) => ({ position: { x: t, y: 0, z: 0 }, yaw: 0 }) } satisfies IAutoMovieMotionSpacingAvoiding.IObstacle);
declare const panelSolver: IAutoMovieMotionRigidCloth.IPanel["solver"];
const towel = {
  domain: { type: "panel", prop: "towel", part: { path: ["panel"] }, columns: 9, rows: 11, solver: panelSolver },
  start: 0, pins: [
    { particle: { u: 0, v: 0 } }, { particle: { u: 1, v: 0 } },
    { particle: { u: 0, v: 1 } }, { particle: { u: 1, v: 1 } },
  ],
} satisfies IAutoMovieMotionRigidCloth;
// @ts-expect-error A list of solved per-step targets cannot stand in for material pins.
({ ...towel, pins: [[{ particle: 0, position: start }]] } satisfies IAutoMovieMotionRigidCloth);
const layer = {
  type: "layer", dressing: { type: "reference", target: "dressing", id: "uniform", location }, layer: "trousers",
} as const;
declare const garmentSolver: IAutoMovieMotionMovementClothFollow.IFit["solver"];
declare const dress: Omit<IAutoMovieMotionMovementClothDressing, "topology">;
declare const close: Omit<IAutoMovieMotionMovementClothClosure, "topology" | "sites">;
declare const band: number;
const follow = { type: "clothFollow", wearer: "a", cloth: {
  ...layer, solver: garmentSolver, band: { joint: "hips", depth: band }, colliders: [], selfCollision: true,
} } satisfies IAutoMovieMotionMovementClothFollow;
// @ts-expect-error A bare layer id has no owner from which to recover topology.
({ ...follow, cloth: layer.layer } satisfies IAutoMovieMotionMovementClothFollow);
if (movement.success) {
  const avoiding = { type: "avoiding", members: [{ subject: "a", goals: [end] }],
    pace: { gait: "walk", seed: "crowd" }, start: 0, end: 2, obstacles: [gate],
  } satisfies IAutoMovieMotionSpacingAvoiding;
  const requests = [
    gaitOnRig, measured, stand, stationary, follow,
    { ...dress, topology: layer }, { ...close, topology: layer, sites: ["button"] },
    { type: "group", spacing: avoiding },
    { type: "rigid", bodies: [{ model: { ...animal, id: "capsule" }, shape: { type: "entity" }, from: frame, velocity }],
      cloth: towel, end: 2 },
  ] as const;
  for (const value of requests) movement.value.bind([{ type: "movement", name: "route", value }]);
}
const walk = { type: "stepLocomote", props: {
  mode: "walk", start: "start", end: "end", path: [end], ground: floor,
} } satisfies IAutoMovieMotionHumanOperand;
// @ts-expect-error An external sampler cannot supply placement-dependent terrain.
({ ...walk, props: { ...walk.props, ground: { height: () => 0 } } } satisfies IAutoMovieMotionHumanOperand);
declare const stances: IAutoMovieMotionHumanPartStanceSupport["props"]["stances"];
const support = { type: "stanceSupport", props: {
  stances, events: [{ name: "touch", stance: 0, at: "bear" }, { name: "rise", stance: 0, at: "stance" }],
} } satisfies IAutoMovieMotionHumanOperand;
// @ts-expect-error Solved event rows are unavailable to the authored operation.
({ ...support, props: { ...support.props, eventsOf: () => [] } } satisfies IAutoMovieMotionHumanOperand);
const timedWalk = { type: "operation", operation: walk } satisfies IAutoMovieMotionHumanOperationLength;
({ ...timedWalk, operation: { type: "input", name: "approach" } } satisfies IAutoMovieMotionHumanOperationLength);
// @ts-expect-error Measuring a phase uses the same terrain boundary as placing the step.
({ ...timedWalk, operation: { ...walk, props: { ...walk.props, ground: { height: () => 0 } } } } satisfies IAutoMovieMotionHumanOperationLength);
const actor = {
  type: "human", name: "who", performer: "a",
  binding: { operands: {
    press: { type: "reachArm", props: {
      side: "right", shape: "point", start: "start", back: "end", beneath: "base",
      stages: [{
        type: "goal", start: "press", end: "release",
        goal: { effector: { type: "hand", side: "right", surface: "indexTip" }, target, offset: orientation },
      }],
    } },
    gaze: { type: "lookAt", props: { start: "start", end: "end", target, recruit: "head" } },
  } },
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
        { ...quiet, id: "join", at: { type: "join", after: [
          { performer: "a", action: "press" }, { performer: "a", action: "overlay" },
          { performer: "b", action: "listen" },
        ] } },
      ],
    },
    {
      id: "b", location, source, profile: { proficiency: { type: "level", level: "amateur" } },
      actions: [{ ...quiet, id: "listen", at: { type: "cue", track: "score", event: "beat", index: 2 } }],
    },
  ],
  props: [cloth, { id: "bell", frame, location, points: { button: {
    point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 0, z: 1 },
  } } }],
  forces: [{ kind: "impulse", subject: "b", time: 1, at: "sternum", impulse: { x: 0, y: 0, z: 1 } }],
} satisfies IAutoMovieMotionPerformance;
declare const stop: IAutoMovieIntentUntilProximity;
const interrupted: IAutoMovieMotionPerformance.IAction = {
  ...quiet, until: stop, at: { type: "hit", on: "b", by: "a", latency: "reaction" },
};
compiler.motion.prepare({
  ...session,
  performers: [...session.performers, { id: "responder", location, source, actions: [interrupted] }],
});
compiler.motion.instant(session, { type: "hit", on: "b", by: "a" });
// @ts-expect-error A hit needs a subject even when the striker is known.
compiler.motion.instant(session, { type: "hit", by: "a" });
const music = {
  type: "performance", id: "stage", location, performers: [],
  cues: { stage: [{ name: "charge", time: 6 }] },
} satisfies IAutoMovieMotionPerformance;
const charge: IAutoMovieMotionBeat = { type: "cue", track: "stage", event: "charge", index: 0 };
compiler.motion.instant(music, charge);
const noTrack = compiler.motion.instant(music, { ...charge, track: "missing" });
if (!noTrack.success)
  for (const finding of noTrack.errors)
    if (finding.domain === "motion") [finding.axis, finding.feasible, finding.value];
// @ts-expect-error Equal event names on a track require an occurrence.
compiler.motion.instant(music, { type: "cue", track: "stage", event: "charge" });
const program = compiler.motion.program(bell);
if (program.success) {
  program.value.bind([actor], { performance: session });
  const operands = actor.binding.operands;
  program.value.bind([{ ...actor, binding: { operands: { earlier: operands.press, ...operands } } }], { performance: session });
  // @ts-expect-error An array insertion must not redirect a named operand.
  program.value.bind([{ ...actor, binding: { operands: [operands.press] } }], { performance: session });
  // A five-second hold must refuse on the hold axis with the authored range.
  for (const file of ["a.ts", "b.ts"]) {
    const refusal = program.value.bind([
      actor, { type: "seconds", name: "hold", value: 5, location: { ...location, file } },
    ], { performance: session });
    if (!refusal.success)
      refusal.errors.map(error => [error.occurrence, error.sources, error.source?.sources, error.feasible]);
  }
}
const prepared = compiler.motion.prepare(session, {
  frames: [{ performer: "a", type: "display-site", path: ["indexTip"] }],
});
if (!prepared.success) {
  prepared.errors.map(error => error.domain === "motion"
    ? [error.axis, error.source?.sources, error.source?.iterations]
    : error.segments);
  prepared.value?.read({ filmSecond: 0 });
}
if (prepared.success) {
  const take = prepared.value;
  const atPress = compiler.motion.instant(take, {
    type: "instant", performer: "a", anchor: "press", name: "press", calls: [], iterations: [], offset: 0,
  });
  if (atPress.success) {
    const pressPose = take.read({ filmSecond: atPress.value });
    if (pressPose.success)
      pressPose.value.performers.map(person => person.frames.map(frame => frame.world.translation));
  }
  const reached = take.read({ filmSecond: 0.5 });
  if (reached.success)
    for (const subject of reached.value.performers)
      subject.limbs.map(limb => [limb.positionErrorMetres, limb.orientationErrorDegrees, limb.contacts, limb.twist, limb.swivel]);
  const instant = { filmSecond: 0.5 };
  take.soft("cloth", instant);
  take.softRim("cloth", "hem", instant);
  take.softLoad("cloth", "a", "right", instant);
  const missing = take.softRim("cloth", "unknown", instant);
  if (!missing.success) missing.errors.map(error => error.axis);
  take.contacts.map(contact => [contact.performer, contact.counterpart, contact.kind]);
  for (const contact of take.contacts)
    if (contact.material) {
      // @ts-expect-error Contact material is shared across reads.
      contact.material.point.x = 1;
    }
  if (reached.success) {
    reached.value.inHand.map(grip => [grip.contact, grip.displacement.position]);
    for (const item of reached.value.effects)
      if (item.type === "water")
        item.spray?.particles.map(drop => [drop.spray, drop.index, drop.size, drop.ageRatio, item.spray?.step]);
      else [item.surface.step, item.surface.mesh.positions];
  }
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
declare const yokedTeam: IAutoMovieMotionPerformance;
if (movement.success)
  movement.value.bind([{ type: "movement", name: "route", value: tow }], { performance: yokedTeam });
declare const decoded: IAutoMovieCompilerMotion.IDecoded;
declare const waterAndCloth: IAutoMovieMotionPerformance;
const recorded = compiler.motion.record(waterAndCloth, [{ numerator: 30, denominator: 1 }], { display: ["water", "cloth"] });
if (recorded.success) {
  compiler.motion.replay(recorded.value, decoded);
  const { effects, ...positionsOnly } = decoded;
  // @ts-expect-error Particle positions cannot verify the surface or spray clock.
  compiler.motion.replay(recorded.value, positionsOnly);
  for (const row of effects)
    for (const sample of row.samples)
      if (sample.type === "water" && sample.spray)
        sample.spray.particles.map(drop => [row.filmSecond, sample.spray?.step, drop.ageRatio]);
} else if (recorded.value) {
  // @ts-expect-error A failed preview has no identity for replay.
  compiler.motion.replay(recorded.value, decoded);
}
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
declare const fitting: IAutoMovieMotionDefinition;
declare const holder: IAutoMovieMotionPerformance;
compiler.add({ ...holder, id: "holder" });
const fit = compiler.motion.program(fitting);
if (fit.success)
  fit.value.bind([{ ...actor, binding: { operands: { grasp: twoHands, insert: glove } } }], { performance: session });
// @ts-expect-error A solved clock cannot enter the authored reach.
({ ...twoHands, clock: { time: () => 1 } } satisfies IAutoMovieMotionHumanPartReachBoth);
// @ts-expect-error The holder supplies particles through the named performance.
({ ...glove.props.material, particles: () => [] } satisfies NonNullable<IAutoMovieMotionHumanPartReachThread["props"]["material"]>);
// @ts-expect-error Object identity does not identify a placed leader.
({ ...tow, leader: { performer: "ox2" } } satisfies IAutoMovieMotionMovementDrawn);
