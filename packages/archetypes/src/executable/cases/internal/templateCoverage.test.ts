import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieErrorBase,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartReader,
  IAutoMovieResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import {
  AutoMovieArchetypeChain,
  AutoMovieArchetypeCoupling,
  AutoMovieArchetypeFrame,
  AutoMovieArchetypeKeyField,
  AutoMovieArchetypeLeaves,
  AutoMovieArchetypePart,
  AutoMovieArchetypeRotor,
  AutoMovieArchetypeShell,
  AutoMovieArchetypeSkin,
} from "../../../index";

interface IRequest {
  readonly subject: string;
  readonly relations: readonly string[];
  readonly imports: readonly string[];
  readonly repeatedSizes: readonly string[];
  readonly meshes: readonly ("raw" | "supplied")[];
  readonly secondFilling: string | null;
  readonly engineEdits: readonly string[];
  readonly subjectOptions: readonly string[];
  readonly result: IResult | undefined;
}

type IResult =
  | { readonly type: "not run"; readonly reason: string }
  | { readonly type: "satisfied" }
  | { readonly type: "unsupported"; readonly owner: string; readonly law: string; readonly example: string };

interface IAttempt extends IRequest {
  readonly build: (second: boolean) => ISpecimen;
  readonly expected: IResult["type"];
}

function listed(
  subject: string, relations: readonly string[], secondFilling: string,
  build: IAttempt["build"], result: IResult = { type: "satisfied" },
  expected: IResult["type"] = result.type,
): IAttempt {
  return {
    subject, relations, secondFilling, build, result, expected,
    imports: ["../../../index", "@automovie/interface", "@automovie/compiler"],
    repeatedSizes: [], meshes: [], engineEdits: [], subjectOptions: [],
  };
}

// Keep the first trial's result for the ledger. Check today's implementation
// against a separate expectation when a missing law has since been supplied.
const requests: readonly IAttempt[] = [
  listed("Astronomical clock with a calendar disc", ["nested rotors", "unequal gears"], "larger calendar disc", clock),
  listed("Hurdy-gurdy", ["shell", "rotor", "key field", "driven string"], "heavier crank", instrument, {
    type: "unsupported", owner: "Interface and Physics",
    example: "Turn a round guide under a taut line with both ends fixed. The route stays the same.",
    law: "Tangential friction between a moving surface and a tensioned line must excite the line.",
  }),
  listed("Folding camp bed carried as a stick", ["drive with several free members"], "heavier rails", bed),
  listed("Mangonel that throws its own arm stop", ["frame", "chain arm", "released member"], "heavier beam", mangonel, {
    type: "unsupported", owner: "Physics",
    example: "Release a sphere from a rotating arm at 0.125 s. Its height at 0.25 s misses the requested 0.01 mm.",
    law: "After a tangential release under constant gravity, keep the ballistic path within the caller's distance limit.",
  }, "satisfied"),
  listed("Outrigger canoe with a crab-claw sail", ["shell", "stretched skin"], "heavier sail", canoe),
  listed("Mantis with folding forelegs", ["body plan", "drives"], "heavier forelegs", mantis),
  listed("Weeping willow with a child's swing", ["growth", "hung part"], "wider seat", willow),
  listed("Vending machine that jams", ["shell", "leaves", "drive", "frame copies"], "heavier copy", vending),
];

function inspect(rows: readonly IRequest[], expected?: 8 | 12) {
  const errors: string[] = [];
  const totals = { attempted: 0, satisfied: 0, unsupported: 0, notRun: 0 };
  const names = new Set<string>();
  if (expected !== undefined && rows.length !== expected)
    errors.push(`expected ${expected} requests, received ${rows.length}`);
  for (const row of rows) {
    const { subject, result } = row;
    const report = (reason: string): void => { errors.push(`${subject}: ${reason}`); };
    if (names.has(subject)) report("duplicate request");
    names.add(subject);
    for (const path of row.imports)
      if (path.split(/[\\/]/).includes("internal")) report(`private import ${path}`);
    for (const size of row.repeatedSizes) report(`repeated size ${size}`);
    for (const option of row.subjectOptions) report(`subject option ${option}`);
    if (result === undefined) report("missing result");
    else if (result.type === "not run") {
      if (!result.reason.trim()) report("missing reason");
      ++totals.notRun;
    } else {
      ++totals.attempted;
      if (result.type === "unsupported") {
        if (!result.owner.trim()) report("missing owner");
        if (!result.law.trim()) report("missing law");
        if (!result.example.trim()) report("missing failing example");
        ++totals.unsupported;
      } else {
        if (!row.secondFilling?.trim()) report("missing second filling");
        if (row.engineEdits.length) report("requires an engine edit");
        ++totals.satisfied;
      }
    }
  }
  return { totals, errors };
}

test("reads each listed request once and keeps untried things separate", () => {
  for (const length of [4, 8]) {
    let visits: number = 0;
    const counted = requests.slice(0, length).map((row) => ({
      ...row,
      get result(): IResult {
        ++visits;
        return { type: "not run", reason: "Waiting for a frozen revision" };
      },
    }));
    assert.deepEqual(inspect(counted), {
      totals: { attempted: 0, satisfied: 0, unsupported: 0, notRun: length },
      errors: [],
    });
    assert.equal(visits, length);
  }
});

test("counts an unsupported request apart from a satisfied one", () => {
  assert.deepEqual(inspect(requests, 8), {
    totals: { attempted: 8, satisfied: 6, unsupported: 2, notRun: 0 }, errors: [],
  });
  for (const size of [8, 12] as const) {
    assert.deepEqual(inspect([], size).errors, [`expected ${size} requests, received 0`]);
    assert.deepEqual(inspect(requests.slice(1), size).errors, [`expected ${size} requests, received 7`]);
  }
  assert.deepEqual(inspect([...requests.slice(1), requests[1]!], 8).errors, ["Hurdy-gurdy: duplicate request"]);
});

const example = requests[1]!;
test("reports a private import by request", () => {
  assert.deepEqual(inspect([{ ...example, imports: ["@automovie/archetypes/src/internal/rotor"] }]).errors,
    ["Hurdy-gurdy: private import @automovie/archetypes/src/internal/rotor"]);
});

test("reports a restated size of a filling", () => {
  assert.deepEqual(inspect([{ ...example, repeatedSizes: ["wheel.radius"] }]).errors,
    ["Hurdy-gurdy: repeated size wheel.radius"]);
});

test("distinguishes a refusal with a missing law from an absent result and a success", () => {
  const gap = { type: "unsupported", owner: "Physics", example: "drive a string from the wheel", law: "" } as const;
  assert.deepEqual(inspect([{ ...example, result: gap }]).errors, ["Hurdy-gurdy: missing law"]);
  assert.deepEqual(inspect([{ ...example, result: { ...gap, owner: "", law: "traction" } }]).errors,
    ["Hurdy-gurdy: missing owner"]);
  assert.deepEqual(inspect([{ ...example, result: { type: "not run", reason: " " } }]).errors,
    ["Hurdy-gurdy: missing reason"]);
  assert.deepEqual(inspect([{ ...example, result: undefined }]).errors, ["Hurdy-gurdy: missing result"]);
  const success = { ...requests[0]!, secondFilling: "new disc", result: { type: "satisfied" } } as const;
  assert.deepEqual(inspect([{ ...example, result: { ...gap, law: "driven string" } }, success]), {
    totals: { attempted: 2, satisfied: 1, unsupported: 1, notRun: 0 },
    errors: [],
  });
  assert.deepEqual(inspect([{
    ...example, secondFilling: null, result: { type: "satisfied" }, subjectOptions: ["hurdyGurdy"], engineEdits: ["drive"],
  }]).errors, [
    "Hurdy-gurdy: subject option hurdyGurdy",
    "Hurdy-gurdy: missing second filling",
    "Hurdy-gurdy: requires an engine edit",
  ]);
});

const ref = AutoMovieArchetypePart.ref;
const mount = { mount: "base" };
const root = { type: "reference", target: "part-model", id: "thing" } as const;

function port(x = 0, y = 0, z = 0) {
  return { frame: { xyz: [x, y, z], xyzw: [0, 0, 0, 1] }, accepts: "both" } as const satisfies IAutoMoviePartPort;
}

function solid(
  shape: IAutoMoviePartLeaf.Shape,
  kg: number,
  ports: IAutoMoviePartLeaf["ports"] = {},
): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: { shape, color: "#805a42", roughness: 0.6, weight: { type: "measured", kg } },
    ports: { base: port(), ...ports },
  });
}

function box(width: number, height: number, depth: number): IAutoMoviePartLeaf.Shape {
  return { type: "box", width, height, depth };
}

function sound<T, F>(answer: IAutoMovieResult<T, IAutoMovieErrorBase, F>): T {
  if (!answer.success) assert.fail(JSON.stringify(answer.errors));
  assert.deepEqual(answer.warnings ?? [], []);
  return answer.value;
}

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-9, `${actual} != ${expected}`);
}

interface ISpecimen {
  readonly part: IAutoMoviePartAssembly;
  readonly stop?: IAutoMoviePartLeaf;
  readonly check: (reader: IAutoMoviePartReader, compiler: AutoMovieCompiler) => "unsupported" | void;
}

function clock(second: boolean): ISpecimen {
  const calendar = AutoMovieArchetypeRotor.part({
    base: "bearing", body: AutoMovieArchetypePart.frame({ base: port(), axle: port() }),
    hub: {
      at: ref("bearing", "axle"), demand: mount, joinName: "month",
      part: AutoMovieArchetypePart.frame({ base: port(), face: port() }),
    },
    members: {
      disc: {
        socket: "face", demand: mount,
        part: solid({ type: "cylinder", radius: second ? 0.09 : 0.08, height: 0.01 },
          second ? 0.3 : 0.2, { mark: port(0.07) }),
        publish: { ports: { mark: "mark" } },
      },
    },
    publish: { ports: { base: ref("bearing", "base") } },
  });
  const part = AutoMovieArchetypeRotor.part({
    base: "dial", body: solid(box(0.5, 0.02, 0.5), 1, { axis: port(0, 0.02) }),
    hub: {
      at: ref("dial", "axis"), demand: mount, joinName: "day",
      part: solid({ type: "cylinder", radius: 0.22, height: 0.01 }, 0.5, { seat: port(0.1, 0.01) }),
    },
    members: {
      calendar: { part: calendar, socket: "seat", demand: mount,
        publish: { controls: { month: "month" }, ports: { mark: "mark" } } },
    },
    publish: { rig: { couplings: [AutoMovieArchetypeCoupling.gear({ id: "mesh", leader: "day", follower: "month" }, 12, 36)] } },
  });
  return { part, check(reader) {
    const pose = sound(reader.pose({ day: 270 }));
    near(pose.values.month!, -90);
    near(pose.ports.mark!.xyz[0], -0.07);
    near(pose.ports.mark!.xyz[2], 0.1);
  } };
}

function instrument(second: boolean): ISpecimen {
  const wheelRadius = 0.05;
  const stringRadius = 0.0005;
  const shell = AutoMovieArchetypeShell.part({
    base: "back", body: solid(box(0.36, 0.01, 0.15), 0.4, { rim: port(0, 0.04) }),
    panels: {
      rim: { at: ref("back", "rim"), demand: mount,
        part: solid(box(0.36, 0.08, 0.01), 0.1, {
          axle: port(), nut: port(-0.16, 0, 0.05), bridge: port(0.16, 0, 0.05),
          low: port(-0.12, 0, 0.05), high: port(-0.08, 0, 0.05),
        }) },
    },
    publish: { ports: { base: ref("back", "base"), axle: ref("rim", "axle"), nut: ref("rim", "nut"), bridge: ref("rim", "bridge"),
      low: ref("rim", "low"), high: ref("rim", "high") } },
  });
  const wheel = AutoMovieArchetypeRotor.part({
    base: "case", body: shell,
    hub: { at: ref("case", "axle"), demand: mount,
      part: solid({ type: "cylinder", radius: wheelRadius, height: 0.01 }, 0.08, { crank: port(0.03) }) },
    members: { crank: { socket: "crank", demand: mount,
      part: solid(box(0.01, 0.04, 0.01), second ? 0.03 : 0.02) } },
    publish: { ports: { base: ref("case", "base"), nut: ref("case", "nut"), bridge: ref("case", "bridge"),
      low: ref("case", "low"), high: ref("case", "high"), center: ref("hub", "base") } },
  });
  const key = { part: solid(box(0.01, 0.02, 0.01), 0.01), demand: mount, stroke: 0.01 };
  const keys = AutoMovieArchetypeKeyField.part({
    base: "wheel", body: wheel,
    keys: { low: { ...key, at: ref("wheel", "low") }, high: { ...key, at: ref("wheel", "high") } },
    publish: { ports: { base: ref("wheel", "base") }, controls: { turn: ref("wheel", "hub") } },
  });
  const part = AutoMovieArchetypePart.assemble({
    ...keys,
    lines: { string: {
      from: { at: ref("wheel", "nut") }, to: { at: ref("wheel", "bridge") },
      through: [{ at: { at: ref("wheel", "center") }, round: { radius: wheelRadius + stringRadius, axis: { x: 0, y: 1, z: 0 } } }],
      radius: stringRadius, color: "#eeeedd", roughness: 0.5,
    } },
  });
  return { part, check(reader, compiler) {
    const pose = sound(reader.pose({ turn: 90, low: 0.01 }));
    assert.deepEqual([pose.values.turn, pose.values.low, pose.values.high], [90, 0.01, 0]);
    const lines = sound(compiler.model.product(root, { type: "lines" }));
    assert.equal(lines.length, 1);
    assert.equal(lines[0]!.through?.[0]?.round?.radius, 0.0505);
    // A round pass can redirect the string, but it cannot transfer surface motion.
    return "unsupported";
  } };
}

function bed(second: boolean): ISpecimen {
  const rail = solid(box(0.02, 0.02, 0.8), second ? 0.6 : 0.4,
    { base: port(0, 0, -0.4), end: port(0, 0, 0.4) });
  const hinge = { type: "hinge", range: [-90, 90] } as const;
  const part = AutoMovieArchetypeChain.growth({
    base: "spine", body: solid(box(0.03, 0.03, 2), 2,
      { head: { accepts: "both", frame: { xyz: [0, 0.03, 0.9], xyzw: [0, 1, 0, 0] } },
        foot: port(0, 0.03, -0.9), stay: port(0, -0.03) }),
  }, {
    head: { at: ref("spine", "head"), part: rail, demand: mount, joint: hinge,
      publish: { ports: { top: "end" } } },
    foot: { at: ref("spine", "foot"), part: rail, demand: mount, joint: hinge,
      publish: { ports: { bottom: "end" } } },
    brace: { at: ref("spine", "stay"), part: solid(box(0.02, 0.02, 0.3), 0.2),
      demand: mount, joint: hinge },
  });
  const link = AutoMovieArchetypeCoupling.follow({ id: "fold", leader: "head", follower: "foot" }, -1);
  return { part: AutoMovieArchetypePart.assemble({ ...part, rig: { couplings: [link] } }), check(reader) {
    const open = sound(reader.pose({ head: -90, brace: 20 }));
    near(open.values.foot!, 90);
    near(open.ports.top!.xyz[0], 0.8);
    near(open.ports.bottom!.xyz[0], 0.8);
    const folded = sound(reader.pose({ head: 0, brace: 0 }));
    near(folded.ports.top!.xyz[0], 0);
    near(folded.ports.bottom!.xyz[0], 0);
    near(folded.ports.top!.xyz[2], 0.1);
    near(folded.ports.bottom!.xyz[2], -0.1);
    near(sound(reader.pose({ head: -90, brace: 60 })).values.brace!, 60);
  } };
}

function mangonel(second: boolean): ISpecimen {
  const frame = AutoMovieArchetypeFrame.part({
    base: "bed", body: solid(box(0.6, 0.1, 1), 8, { base: port() }),
    members: { post: {
      at: ref("bed", "base"), demand: mount,
      part: solid(box(0.1, 1, 0.1), 2, { base: port(0, -0.5),
        axle: { frame: { xyz: [0, 0.5, 0], xyzw: [0, 0, -Math.SQRT1_2, Math.SQRT1_2] }, accepts: "both" } }),
      publish: { ports: { axle: "axle" } },
    } },
  });
  const part = AutoMovieArchetypeChain.arm({ base: "frame", body: frame, socket: "axle", links: {
    beam: {
      part: solid(box(0.04, 0.04, 1), second ? 3 : 2, { base: port(0, 0, -0.5), end: port(0, 0, 0.5) }),
      demand: mount, joint: { type: "hinge", range: [-90, 0] }, tip: "end",
    },
  } });
  const radius = 0.05;
  const stop = solid({ type: "sphere", radius }, 0.5, { base: port(0, 0, -radius) });
  const tolerance = { distance: 0.00001, angle: 0.001, time: 0.0001 };
  return { part, stop, check(reader, compiler) {
    near(sound(reader.pose({ beam: -90 })).ports.tip!.xyz[1], 2);
    const rotation = { x: 0, y: 0, z: 0, w: 1 };
    const launch = (gravity: number) => sound(compiler.parts.scene({
      space: { type: "space", id: "range", places: [] },
      bodies: [
        { id: "engine", fixed: true, rig: root,
          start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation } } },
        { id: "stop", rig: { ...root, id: "stop" },
          start: { in: { type: "world" }, place: { position: { x: 0, y: 1, z: 1 + radius }, rotation } } },
      ],
      bindings: [], body: "engine", request: { controls: ["beam"], ports: ["tip"] },
      seconds: 0.25, tolerance, gravity: { x: 0, y: gravity, z: 0 },
      statements: [{ type: "group", id: "launch", statements: [
        { type: "instant", id: "start", at: { type: "second", second: 0 } },
        { type: "instant", id: "release", at: { type: "second", second: 0.125 } },
        { type: "instant", id: "end", at: { type: "second", second: 0.25 } },
        { type: "keys", id: "lift", body: "engine", pace: { type: "keyed" }, keys: [
          { at: { type: "instant", id: "start" }, values: [{ of: "beam", value: 0, rate: -360 }] },
          { at: { type: "instant", id: "end" }, values: [{ of: "beam", value: -90, rate: -360 }] },
        ] },
      ] }],
      attachments: [{
        during: { type: "interval", from: { type: "instant", id: "launch/start" },
          to: { type: "instant", id: "launch/release" } },
        support: { body: "engine", port: "tip" }, base: { body: "stop", port: "base" },
      }],
    }));
    const height = (gravity: number): number => {
      const play = launch(gravity);
      try {
        const held = sound(play.world("stop", 0.0625));
        assert.equal(held.support, "engine");
        near(held.frame.xyz[1] - 1, 1.05 * (sound(play.sample(0.0625)).ports.tip!.xyz[1] - 1));
        const released = sound(play.world("stop", 0.125));
        assert.equal(released.support, undefined);
        near(released.frame.xyz[1], 1 + 1.05 * Math.SQRT1_2);
        near(released.metresPerSecond[1], 1.05 * Math.SQRT2 * Math.PI);
        near(released.metresPerSecond[2], -1.05 * Math.SQRT2 * Math.PI);
        const free = sound(play.world("stop", 0.25));
        near(free.frame.xyz[2], 1.05 * Math.SQRT1_2 * (1 - Math.PI / 4));
        return free.frame.xyz[1];
      } finally {
        play.close();
      }
    };
    const tangent = 1 + 1.05 * Math.SQRT1_2 * (1 + Math.PI / 4);
    near(height(0), tangent);
    // The stop is free for 1/8 s, so the fall from its tangent is g/128.
    near(height(-9.81), tangent - 9.81 / 128);
  } };
}

function canoe(second: boolean): ISpecimen {
  const tack = port(0, 0.1);
  const peak = port(1.2, 1.5);
  const clew = port(1.2, 0.1);
  const sail = AutoMovieArchetypeSkin.declare({
    outcome: "stretched", along: "x", fabric: { bending: 0.001, warp: 120, weft: 80 },
    source: "Test sail specimen",
    leaf: {
      element: { shape: { type: "extrusion", depth: 0.001,
        outer: [tack, clew, peak].map(({ frame: { xyz: [x, y] } }) => ({ x, y })) },
        color: "#fff6dd", roughness: 0.8, weight: { type: "measured", kg: second ? 0.6 : 0.4 } },
      ports: { tack, peak, clew },
    },
  });
  assert.equal(sail.contact, "sheet");
  const hull = AutoMovieArchetypeShell.part({
    base: "keel", body: solid(box(3, 0.1, 0.4), 9, { tack, peak, clew, beam: port(0, 0, 0.8) }),
    panels: {
      float: { at: ref("keel", "beam"), demand: mount, part: solid(box(2, 0.2, 0.2), 4) },
      sail: { at: ref("keel", "tack"), demand: { mount: "tack" }, part: sail.leaf },
    },
  });
  const part = AutoMovieArchetypePart.assemble({ ...hull, joins: { ...hull.joins,
    peak: AutoMovieArchetypePart.fixed(ref("keel", "peak"), ref("sail", "peak")),
    clew: AutoMovieArchetypePart.fixed(ref("keel", "clew"), ref("sail", "clew")),
  } });
  return { part, check(_, compiler) {
    const sheets = Object.values(sound(compiler.model.product(root, { type: "yields" })));
    assert.equal(sheets.length, 1);
    const sheet = sheets[0]!;
    assert.equal(sheet.type, "sheet");
    assert.equal(new Set(sheet.held).size, 3);
    assert.deepEqual([sheet.along, sheet.fabric.warp, sheet.fabric.weft], ["x", 120, 80]);
  } };
}

function mantis(second: boolean): ISpecimen {
  const limb = AutoMovieArchetypeChain.arm({
    base: "upper", socket: "elbow",
    body: solid(box(0.004, 0.004, 0.04), 0.002, { base: port(0, 0, -0.02), elbow: port(0, 0, 0.02) }),
    links: { fold: {
      part: solid(box(0.003, 0.003, 0.03), second ? 0.0015 : 0.001,
        { base: port(0, 0, -0.015), end: port(0, 0, 0.015) }),
      demand: mount, joint: { type: "hinge", range: [-150, 150] }, tip: "end",
    } },
  });
  const plan = AutoMovieArchetypeChain.bodyPlan({
    base: "thorax", body: solid(box(0.02, 0.01, 0.08), 0.01, { left: port(-0.01), right: port(0.01) }),
    limb: {
      part: AutoMovieArchetypePart.assemble({ ...limb, ports: { ...limb.ports, base: ref("upper", "base") } }),
      demand: mount, joint: { type: "hinge", range: [-70, 70] },
      publish: { controls: { fold: "fold" }, ports: { claw: "tip" } },
    },
    places: {
      left: { at: ref("thorax", "left"), side: "left" },
      right: { at: ref("thorax", "right"), side: "right" },
    },
  });
  const couplings = Object.entries(plan.limbs).map(([key, { joint }]) =>
    AutoMovieArchetypeCoupling.follow({ id: key, leader: joint, follower: "fold-" + key }, -2));
  const part = AutoMovieArchetypePart.assemble({ ...plan.part, rig: { couplings } });
  return { part, check(reader) {
    const pose = sound(reader.pose(Object.fromEntries(
      Object.values(plan.limbs).map(({ joint, side }) => [joint, side === "left" ? -60 : 60]),
    )));
    near(pose.values["fold-left"]!, 120);
    near(pose.values["fold-right"]!, -120);
    near(pose.ports["claw-left"]!.xyz[2], 0.035);
    near(pose.ports["claw-left"]!.xyz[0], -pose.ports["claw-right"]!.xyz[0]);
  } };
}

function willow(second: boolean): ISpecimen {
  const pivot = {
    frame: { xyz: [0.8, 0, 0], xyzw: [0, 0, -Math.SQRT1_2, Math.SQRT1_2] }, accepts: "both",
  } as const;
  const part = AutoMovieArchetypeChain.growth({
    base: "trunk", body: solid(box(0.3, 3, 0.3), 100, { bough: port(0, 1.5) }),
  }, {
    bough: { at: ref("trunk", "bough"), demand: mount,
      part: solid(box(2, 0.14, 0.14), 20, { pivot, end: port(1) }) },
    shoot: { at: ref("bough", "end"), demand: mount,
      part: solid(box(0.02, 1.2, 0.02), 0.2, { base: port(0, 0.6) }) },
    hanger: { at: ref("bough", "pivot"), demand: mount, joint: { type: "hinge", range: [-60, 60] },
      part: solid(box(0.02, 1.8, 0.02), 0.5, {
        base: { ...pivot, frame: { ...pivot.frame, xyz: [0, 0.9, 0] } }, lower: port(0, -0.9),
      }) },
    seat: { at: ref("hanger", "lower"), demand: mount,
      part: solid(box(second ? 0.5 : 0.4, 0.03, 0.2), second ? 1.5 : 1),
      publish: { ports: { seat: "base" } } },
  });
  return { part, check(reader) {
    for (const angle of [-60, 0, 60]) {
      const [x, y, z] = sound(reader.pose({ hanger: angle })).ports.seat!.xyz;
      near(x, 0.8);
      near(y, angle === 0 ? -0.3 : 0.6);
      near(z, -Math.sign(angle) * 0.9 * Math.sqrt(3));
    }
  } };
}

function vending(second: boolean): ISpecimen {
  const pack = AutoMovieArchetypeFrame.part({
    base: "tray", body: AutoMovieArchetypePart.frame({ base: port(), front: port(), back: port(0, 0, -0.12) }),
    members: {
      unit: {
        part: solid(box(0.08, 0.14, 0.08), second ? 0.4 : 0.2), demand: mount,
        at: { copies: { front: ref("tray", "front"), back: ref("tray", "back") } },
        publish: { ports: { item: "base" } },
      },
    },
    publish: { ports: { base: ref("tray", "base") } },
  });
  const cabinet = AutoMovieArchetypeShell.part({
    base: "case", body: solid(box(0.6, 1.5, 0.02), 12, { rail: port(0, 0, 0.3), door: port(-0.3, 0, 0.4) }),
    panels: { stock: { at: ref("case", "rail"), demand: mount, part: pack,
      joint: { type: "slide", range: [0, 0.1] }, publish: { ports: { first: "item-front", next: "item-back" } } } },
    publish: { ports: { base: ref("case", "base"), door: ref("case", "door") } },
  });
  const part = AutoMovieArchetypeLeaves.part({
    base: "cabinet", body: cabinet,
    leaves: { gate: { at: ref("cabinet", "door"), demand: mount, swing: [0, 90],
      part: solid(box(0.6, 1.5, 0.02), 4, { base: port(-0.3) }) } },
    publish: {
      controls: { feed: ref("cabinet", "stock") },
      ports: { base: ref("cabinet", "base"), first: ref("cabinet", "first"), next: ref("cabinet", "next") },
      rig: { couplings: [AutoMovieArchetypeCoupling.brake({ id: "jam", leader: "feed", follower: "gate" }, { least: 0, most: 0.05 })] },
    },
  });
  return { part, check(reader) {
    const from = { gate: 20, feed: 0.1 };
    const blocked = reader.pose({ gate: 70, feed: 0.1 }, from);
    assert.equal(blocked.success, false);
    assert.deepEqual(blocked.errors.map((error) => {
      assert.equal(error.domain, "compiler");
      return [error.kind, error.segments, error.value];
    }), [["conflict", ["values", "gate"], 70]]);
    assert.deepEqual(blocked.warnings ?? [], []);
    assert.ok(blocked.value);
    near(blocked.value.values.gate!, 20);
    near(blocked.value.ports.first!.xyz[1], 0.1);
    near(blocked.value.ports.next!.xyz[2], 0.18);
    near(sound(reader.pose({ gate: 70, feed: 0.05 }, from)).values.gate!, 70);
  } };
}

function judge(compiler: AutoMovieCompiler, { part, stop, check }: ISpecimen) {
  const models = [AutoMovieArchetypePart.model(root.id, AutoMovieArchetypePart.use(part))];
  if (stop) models.push(AutoMovieArchetypePart.model("stop", AutoMovieArchetypePart.use(stop)));
  sound(compiler.parts.replace(models));
  const properties = sound(compiler.model.product(root, { type: "properties" }));
  assert.ok(properties && properties.mass > 0);
  const reader = sound(compiler.parts.prepare(root.id, {
    ports: Object.keys(part.ports ?? {}), controls: Object.keys(part.controls ?? {}),
  }));
  try {
    const outcome = check(reader, compiler) ?? "satisfied";
    return { outcome, properties, rest: sound(reader.pose({})) };
  } finally {
    reader.close();
  }
}

for (const request of requests)
  test(request.subject, () => {
    using compiler = new AutoMovieCompiler();
    const original = judge(compiler, request.build(false));
    const edited = judge(compiler, request.build(true));
    assert.equal(original.outcome, request.expected);
    assert.equal(edited.outcome, original.outcome);
    assert.ok(edited.properties.mass > original.properties.mass, request.secondFilling!);
    using fresh = new AutoMovieCompiler();
    assert.deepEqual(edited, judge(fresh, request.build(true)));
    assert.deepEqual(original, judge(compiler, request.build(false)));
  });

for (const [subject, build, addedMass] of [
  ["instrument", instrument, 0.01],
  ["vending machine", vending, 0.4],
] as const)
  test(`compiles one ${subject} definition for 8 and 16 equal copies`, () => {
    for (const count of [8, 16]) {
      const keys = Array.from({ length: count }, (_, i) => "item" + i);
      const stand = AutoMovieArchetypeFrame.part({
        base: "rail",
        body: AutoMovieArchetypePart.frame(Object.fromEntries(keys.map((key, i) => [key, port(i * 2)]))),
        members: {
          unit: {
            part: AutoMovieArchetypePart.use(root), demand: mount,
            at: { copies: Object.fromEntries(keys.map((key) => [key, ref("rail", key)])) },
          },
        },
      });
      const rack = AutoMovieArchetypePart.model("rack", AutoMovieArchetypePart.use(stand));
      const reference = { ...root, id: rack.id };
      const item = (second: boolean) => AutoMovieArchetypePart.model(root.id, AutoMovieArchetypePart.use(build(second).part));
      const extent = (session: AutoMovieCompiler) =>
        sound(session.model.product(reference, { type: "restExtent" }));
      const mass = (session: AutoMovieCompiler) => {
        const result = sound(session.model.product(reference, { type: "properties" }));
        assert.ok(result);
        return result.mass;
      };
      const calls: string[] = [];
      using compiler = new AutoMovieCompiler({
        observe({ type, name }) {
          if (type === "execute") calls.push(name);
        },
      });
      const builds = () => calls.filter((name) => name === "partModel.compile").length;
      sound(compiler.parts.replace([rack, item(false)]));
      const original = extent(compiler);
      assert.ok(original && original.max.x - original.min.x >= 2 * (count - 1));
      assert.ok(builds() <= 2);
      assert.ok(!calls.includes("partModel.mass") && !calls.includes("partModel.bodyMass"));
      calls.length = 0;
      assert.deepEqual(extent(compiler), original);
      assert.equal(builds(), 0);
      const initialMass = mass(compiler);
      for (const second of [true, false]) {
        calls.length = 0;
        sound(compiler.parts.update(item(second)));
        const actual = extent(compiler);
        const actualMass = mass(compiler);
        near(actualMass - initialMass, second ? count * addedMass : 0);
        assert.ok(builds() <= 2);
        using fresh = new AutoMovieCompiler();
        sound(fresh.parts.replace([rack, item(second)]));
        assert.deepEqual(actual, extent(fresh));
        assert.equal(actualMass, mass(fresh));
        if (!second) assert.deepEqual(actual, original);
      }
      calls.length = 0;
      for (const key of keys) {
        const model = AutoMovieArchetypePart.model(key, AutoMovieArchetypePart.use(build(false).part));
        sound(compiler.parts.replace([model]));
        sound(compiler.model.product({ ...root, id: key }, { type: "restExtent" }));
      }
      assert.ok(builds() > 2);
    }
  });
