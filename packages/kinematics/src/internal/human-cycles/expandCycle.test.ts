import { nclose } from "@automovie/config";
import type { IAutoMovieMotionHumanBinding } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IPhaseRequest } from "../performance/IPhaseRequest";
import { preparePhaseClock } from "../phase-clock/preparePhaseClock";
import { expandCycle } from "./expandCycle";

const crank: IAutoMovieMotionHumanBinding.ICycle = {
  first: "drive", last: "drive", count: 2, boundary: "next",
};
const ride: IPhaseRequest["sequence"] = {
  phases: [
    { name: "ready", length: 1 },
    { name: "drive", length: 2, fixed: true },
    { name: "pedalled", length: 0 },
  ],
};

test("a crank starts from rest, passes through each revolution and stops once at the finish", () => {
  const drive: IHumanAction.Part = {
    type: "drive", props: {
      prop: "bike", articulation: "crank", advance: 360,
      keys: [
        { time: "ready", travel: -90 },
        { time: "drive", travel: 0, firstStop: true },
        { time: "pedalled", travel: 360, stop: true },
        { time: "end", travel: "rest" },
      ],
    },
  };
  const result: ReturnType<typeof expandCycle> = expandCycle(ride, [drive], { ...crank, count: 4 });
  assert.ok(result.success);
  const part: IHumanAction.Part = result.value.parts[0]!;
  assert.ok(part.type === "drive");
  assert.deepEqual(part.props.keys.map((key) => key.time),
    ["ready", "drive1", "drive2", "drive3", "drive4", "pedalled", "end"]);
  assert.deepEqual(part.props.keys.map((key) => key.travel), [-90, 0, 360, 720, 1080, 1440, "rest"]);
  assert.deepEqual(part.props.keys.filter((key) => key.stop).map((key) => key.time), ["drive1", "pedalled"]);
  assert.equal(part.props.advance, undefined);
  assert.ok(part.props.keys.every((key) => key.firstStop === undefined));
  assert.equal(drive.props.keys.length, 4);
});

test("one rope clearance window spans every turn from the first takeoff through the final landing", () => {
  const sequence: IPhaseRequest["sequence"] = { phases: [
    { name: "takeoff", length: 1 }, { name: "ropeUnder", length: 1 }, { name: "landed", length: 2 },
  ] };
  const cycle: IAutoMovieMotionHumanBinding.ICycle = {
    first: "takeoff", last: "landed", count: 3, boundary: "next",
  };
  const clearance: Extract<IHumanAction.Part, { type: "keepClear" }> = {
    type: "keepClear", props: {
      regions: ["soleLeft", "soleRight"], obstacle: { type: "entity", entity: "rope" },
      start: "takeoff1", end: "landed3",
    },
  };
  const result: ReturnType<typeof expandCycle> = expandCycle(sequence, [
    { type: "drive", props: {
      prop: "rope", articulation: "ropeTurn", advance: 360,
      keys: [{ time: "ropeUnder", travel: 180 }],
    } },
    clearance,
  ], cycle);
  assert.ok(result.success);
  assert.deepEqual(result.value.parts.filter((part) => part.type === "keepClear"), [clearance]);
  const clock: ReturnType<typeof preparePhaseClock> = preparePhaseClock(result.value.sequence, { start: 0 });
  assert.ok(clock.success);
  const instants: Map<string, number> = new Map(clock.value.instants.map((row) => [row.name, row.filmSecond]));
  assert.ok(nclose(instants.get(clearance.props.start)!, 0, 0));
  assert.ok(nclose(instants.get(clearance.props.end)!, 10, 0));

  const invalid: ReturnType<typeof expandCycle> = expandCycle(sequence, [{
    ...clearance, props: { ...clearance.props, start: "takeoff", end: "next" },
  }], cycle);
  assert.ok(!invalid.success);
  assert.deepEqual(invalid.errors.map((error) => error.segments.at(-1)), ["start", "end"]);
});

test("rowing keeps the entry and return once and synchronizes both drives with each named finish", () => {
  const result: ReturnType<typeof expandCycle> = expandCycle({
    manner: { pace: 2 },
    phases: [
      { name: "acquire", length: 2 },
      { name: "catch", length: 1, fixed: true },
      { name: "finish", length: 2 },
      { name: "returned", length: 0 },
    ],
    names: { start: "begin", catch: "push", finish: ["pull", "release"], returned: "rest" },
  }, [
    { type: "ride", props: { site: { type: "site", site: "seat", entity: "erg" }, posture: "seat" } },
    { type: "gripOn", props: {
      target: { type: "site", entity: "erg", site: "handle" }, time: "push1", side: "right",
    } },
    ...["seat", "handle"].map((articulation): IHumanAction.Part => ({
      type: "drive", props: { prop: "erg", articulation, keys: [
        { time: "catch", travel: 0, stop: true },
        { time: "pull", travel: 1, stop: true },
        { time: "returned", travel: 0, stop: true },
      ] },
    })),
  ], { ...crank, first: "catch", last: "finish" });
  assert.ok(result.success);
  const clock: ReturnType<typeof preparePhaseClock> = preparePhaseClock(result.value.sequence, { start: 0 });
  assert.ok(clock.success);
  assert.deepEqual(clock.value.events.map((event) => event.name), [
    "start", "begin", "acquire", "catch1", "push1", "finish1", "pull1", "release1",
    "catch2", "push2", "finish2", "pull2", "release2", "returned", "rest", "end",
  ]);
  assert.ok(nclose(clock.value.seconds, 5, 0));
  for (const drive of result.value.parts.slice(2)) {
    assert.ok(drive.type === "drive");
    assert.deepEqual(drive.props.keys.map((key): number | undefined =>
      clock.value.instants.find((instant) => instant.name === key.time)?.filmSecond), [1, 2, 3, 4, 5]);
    assert.deepEqual(drive.props.keys.map((key) => key.travel), [0, 1, 0, 1, 0]);
  }
});

test("bench presses keep one back support and second grip through consecutive bar paths", () => {
  const result: ReturnType<typeof expandCycle> = expandCycle({
    phases: [
      { name: "lower", length: 1 }, { name: "chest", length: 0 },
      { name: "press", length: 1 }, { name: "locked", length: 0 },
    ],
  }, [
    { type: "support", props: {
      contacts: [{ effector: { type: "foot", side: "left" } }, { effector: { type: "back" }, start: "lower1" }],
      keys: [{ time: "lower1", posture: "entered" }, { time: "end", posture: "entered" }],
    } },
    { type: "custodyMove", props: {
      prop: "bar", lead: "right", frame: { type: "root" },
      support: { start: "lower1", side: "left", site: "grip", freedom: { type: "fixed" } },
      path: [
        { time: "lower", pose: { type: "site", site: "high" } },
        { time: "chest", pose: { type: "site", site: "low" } },
        { time: "press", pose: { type: "site", site: "low" } },
        { time: "locked", pose: { type: "site", site: "high" } },
      ],
    } },
  ], { ...crank, first: "lower", last: "press" });
  assert.ok(result.success);
  const [bench, bar] = result.value.parts;
  assert.ok(bench?.type === "support" && bar?.type === "custodyMove");
  assert.deepEqual(bench.props.contacts?.map((row) => row.start), [undefined, "lower1"]);
  assert.deepEqual(bench.props.keys?.map((row) => row.time), ["lower1", "end"]);
  assert.equal(bar.props.support?.start, "lower1");
  assert.deepEqual(bar.props.path.map((key) => key.time),
    ["lower1", "chest1", "press1", "lower2", "chest2", "press2", "locked"]);
});

test("a burpee lands into the following entry and the last landing closes on the original successor", () => {
  const result: ReturnType<typeof expandCycle> = expandCycle({
    phases: [
      { name: "enter", length: 1 }, { name: "takeoff", length: 1 },
      { name: "landed", length: 1 }, { name: "stood", length: 0 },
    ],
  }, [{ type: "support", props: {
    contacts: [
      { effector: { type: "foot", side: "left" }, start: "enter", end: "takeoff" },
      { effector: { type: "foot", side: "left" }, start: "landed", end: "next",
        strideFor: "landed", load: { start: "landed", end: "next", share: 1 } },
    ],
    flights: [{ start: "takeoff", end: "landed" }],
    keys: [{ time: "enter", posture: "entered" }, { time: "stood", posture: "entered" }],
    selfContacts: [{ effector: { type: "hand", side: "left" }, on: { type: "site", site: "hip" },
      start: "enter", end: "takeoff" }],
  } }], { ...crank, first: "enter", last: "landed" });
  assert.ok(result.success);
  const part: IHumanAction.Part = result.value.parts[0]!;
  assert.ok(part.type === "support" && part.props.contacts);
  assert.deepEqual(part.props.contacts.map((row) => [row.start, row.end]), [
    ["enter1", "takeoff1"], ["landed1", "enter2"], ["enter2", "takeoff2"], ["landed2", "stood"],
  ]);
  assert.equal(part.props.contacts[1]!.load?.end, "enter2");
  assert.equal(part.props.contacts[3]!.strideFor, "landed2");
  assert.deepEqual(part.props.keys?.map((row) => row.time), ["enter1", "enter2", "stood"]);
  assert.deepEqual(part.props.flights, [
    { start: "takeoff1", end: "landed1" }, { start: "takeoff2", end: "landed2" },
  ]);
  assert.equal(part.props.selfContacts?.[1]?.end, "takeoff2");
});

test("a single pass still indexes local aliases and closes at end without emitting the boundary", () => {
  const result: ReturnType<typeof expandCycle> = expandCycle({
    phases: [{ name: "drive", length: 1 }], names: { drive: "step" },
  }, [{ type: "support", props: {
    stances: [{ time: "step", contacts: [
      { effector: { type: "foot", side: "left" }, load: { share: 1, end: "next" } },
    ] }],
    keys: [{ time: "next", posture: "entered" }],
  } }], { ...crank, count: 1 });
  assert.ok(result.success);
  const part: IHumanAction.Part = result.value.parts[0]!;
  assert.ok(part.type === "support" && part.props.stances);
  assert.equal(part.props.stances[0]!.time, "step1");
  assert.equal(part.props.stances[0]!.contacts[0]!.load?.end, "end");
  assert.equal(part.props.keys?.[0]?.time, "end");
  const clock: ReturnType<typeof preparePhaseClock> = preparePhaseClock(result.value.sequence, { start: 0 });
  assert.ok(clock.success);
  assert.deepEqual(clock.value.instants.map((instant) => instant.name), ["start", "drive1", "step1", "end"]);
});

test("paired steps preserve both stance changes in every pass and plant both feet only at the end", () => {
  const result: ReturnType<typeof expandCycle> = expandCycle({
    phases: [{ name: "left", length: 1 }, { name: "right", length: 1 }],
  }, [{ type: "support", props: {
    stances: [
      { time: "left", contacts: [{ effector: { type: "foot", side: "left" } }] },
      { time: "right", contacts: [{ effector: { type: "foot", side: "right" } }] },
      { time: "end", contacts: [
        { effector: { type: "foot", side: "left" } }, { effector: { type: "foot", side: "right" } },
      ] },
    ],
  } }], { ...crank, first: "left", last: "right" });
  assert.ok(result.success);
  const part: IHumanAction.Part = result.value.parts[0]!;
  assert.ok(part.type === "support" && part.props.stances);
  assert.deepEqual(part.props.stances.map((stance) => [
    stance.time, ...stance.contacts.map(({ effector }) => effector.type === "foot" && effector.side),
  ]), [
    ["left1", "left"], ["right1", "right"], ["left2", "left"], ["right2", "right"], ["end", "left", "right"],
  ]);
});

test("ambiguous and unrepresentable clocks return findings before publishing any rows", () => {
  for (const count of [0, -1, 1.5, Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER + 1]) {
    const result: ReturnType<typeof expandCycle> = expandCycle(ride, [], { ...crank, count });
    assert.ok(!result.success);
    assert.deepEqual(result.errors[0]!.segments, ["cycle", "count"]);
  }
  const bad: ReturnType<typeof expandCycle> = expandCycle(ride, [], {
    ...crank, first: "pedalled", boundary: "start",
  });
  assert.ok(!bad.success);
  assert.deepEqual(bad.errors.map((error) => error.segments), [["cycle", "last"], ["cycle", "boundary"]]);
  const collision: ReturnType<typeof expandCycle> = expandCycle({
    ...ride, names: { drive: "turn", end: "turn2" },
  }, [], crank);
  assert.ok(!collision.success);
  assert.equal(collision.errors[0]!.kind, "duplicate");
  assert.equal(collision.errors[0]!.via?.[0]?.iteration, 1);
});

test("global holds need published names and repeated windows must close within their own pass", () => {
  const result: ReturnType<typeof expandCycle> = expandCycle(ride, [
    { type: "custodyCarry", props: { prop: "weight", sides: ["left"], start: "drive", end: "end" } },
    { type: "support", props: { contacts: [
      { effector: { type: "back" }, start: "drive", end: "pedalled" },
      { effector: { type: "back" }, start: "drive" },
    ] } },
  ], crank);
  assert.ok(!result.success && result.value === null);
  assert.deepEqual(result.errors.map((error) => error.kind), ["reference", "reference", "reference"]);
  assert.deepEqual(result.errors.map((error) => error.segments.slice(3)), [
    ["start"], ["contacts", 0, "end"], ["contacts", 1, "end"],
  ]);
});

const goal: Extract<
  Extract<IHumanAction.Part, { type: "reachArm" }>["props"]["stages"][number], { type: "goal" }
> = {
  type: "goal", start: "ready",
  goal: { target: { type: "site", site: "hip" }, effector: { type: "hand", side: "right" } },
};

test("an arm that spans the passes repeats the goals inside one and keeps the goals around them", () => {
  const result: ReturnType<typeof expandCycle> = expandCycle({
    phases: [
      { name: "ready", length: 1 }, { name: "high", length: 1 },
      { name: "low", length: 1 }, { name: "after", length: 1 },
    ],
  }, [{ type: "reachArm", props: {
    side: "right", back: "end",
    stages: [
      goal,
      { ...goal, start: "high", end: "low" },
      { ...goal, start: "low", end: "next" },
      { ...goal, start: "after" },
    ],
  } }], { ...crank, first: "high", last: "low" });
  assert.ok(result.success);
  assert.equal(result.value.parts.length, 1);
  const arm: IHumanAction.Part = result.value.parts[0]!;
  assert.ok(arm.type === "reachArm");
  assert.equal(arm.props.back, "end");
  assert.deepEqual(arm.props.stages.map((stage) => ["start" in stage && stage.start, "end" in stage && stage.end]), [
    ["ready", false], ["high1", "low1"], ["low1", "high2"], ["high2", "low2"], ["low2", "after"], ["after", false],
  ]);
});

test("an operation inside the pass happens in every pass and cannot reach outside it", () => {
  const sequence: IPhaseRequest["sequence"] = { phases: [
    { name: "ready", length: 1 }, { name: "left", length: 1 }, { name: "right", length: 1 },
  ] };
  const cycle: IAutoMovieMotionHumanBinding.ICycle = { ...crank, first: "left", last: "right" };
  function arm(start: string, back: string): IHumanAction.Part {
    return { type: "reachArm", props: { side: "left", back, stages: [{ ...goal, start }] } };
  }
  function shake(start: string, end: string): Extract<IHumanAction.Part, { type: "of" }> {
    return { type: "of", props: {
      start, end, count: 2,
      stroke: { type: "joint", angles: { head: [5, 0, 0] } },
    } };
  }
  const result: ReturnType<typeof expandCycle> = expandCycle(sequence, [shake("left", "next")], cycle);
  assert.ok(result.success);
  assert.deepEqual(result.value.parts.map((part) => part.type === "of" && [part.props.start, part.props.end]),
    [["left1", "left2"], ["left2", "end"]]);

  // A side is no instant, even when a phase has the same name.
  const sided: ReturnType<typeof expandCycle> = expandCycle(sequence, [arm("left", "end")], cycle);
  assert.ok(sided.success);
  assert.ok(sided.value.parts.every((part) => part.type === "reachArm" && part.props.side === "left"));

  const outside: ReturnType<typeof expandCycle> = expandCycle(sequence, [shake("ready", "next")], cycle);
  assert.ok(!outside.success);
  assert.deepEqual(outside.errors.map((error) => [error.kind, error.segments]),
    [["reference", ["parts", 0, "props", "start"]]]);
});

test("drive instructions reject split blocks, unbound stops and overflow without shortening the cycle", () => {
  const result: ReturnType<typeof expandCycle> = expandCycle(ride, [
    { type: "drive", props: { prop: "bike", articulation: "crank", keys: [
      { time: "drive", travel: 0, stop: false, firstStop: true },
      { time: "pedalled", travel: 360 },
      { time: "drive", travel: 0 },
    ] } },
    { type: "drive", props: { prop: "bike", articulation: "crank", advance: 360,
      keys: [{ time: "ready", travel: 0, firstStop: true }] } },
    { type: "drive", props: { prop: "bike", articulation: "crank", advance: -Number.MAX_VALUE,
      keys: [{ time: "drive", travel: -Number.MAX_VALUE }] } },
  ], crank);
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((error) => error.segments.slice(3)), [
    ["keys", 0, "firstStop"], ["keys", 2, "time"], ["keys", 0, "firstStop"],
    ["advance"], ["keys", 0, "travel"],
  ]);
  assert.equal(result.errors[4]!.via?.[0]?.iteration, 1);
});
