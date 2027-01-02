import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryMath, AutoMovieGeometryModel } from "@automovie/geometry";
import type {
  IAutoMovieError,
  IAutoMovieModelCouplingLinkage,
  IAutoMovieModelCouplingStroke,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartAxis,
  IAutoMoviePartPerformance,
  IAutoMoviePartPort,
  IAutoMoviePartPose,
  IAutoMoviePartReader,
  IAutoMovieRigCouplingLatch,
  IAutoMovieRigCouplingLoop,
  IAutoMovieRigCouplingRod,
  IAutoMovieRigCouplingSum,
  IAutoMovieRigCouplingTable,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeCoupling } from "./AutoMovieArchetypeCoupling";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../internal/test/archetypes/readPart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";

const pump = { id: "pump", leader: "wheel", follower: "plunger" };
const tolerance = { distance: 0.00001, angle: 0.001, time: 0.0001 };

function port(x = 0, z = 0): IAutoMoviePartPort {
  return { frame: { xyz: [x, 0, z], xyzw: [0, 0, 0, 1] }, accepts: "both" };
}

function transmission(law: IAutoMovieModelDeclaration.IBind<IAutoMovieRigCouplingSum, string>) {
  const disk = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "cylinder", radius: 0.02, height: 0.01 },
      material: "oak", weight: { type: "measured", kg: 0.2 },
    },
    ports: { axis: port() },
  });
  return AutoMovieArchetypePart.assemble({
    base: "bed",
    uses: {
      bed: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({ left: port(), right: port(0.04) })),
      driver: AutoMovieArchetypePart.use(disk), driven: AutoMovieArchetypePart.use(disk),
    },
    joins: {
      wheel: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("bed", "left"), AutoMovieArchetypePart.ref("driver", "axis"),
        "endless", { drive: "independent" }),
      plunger: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("bed", "right"), AutoMovieArchetypePart.ref("driven", "axis"),
        "endless", { drive: "follower" }),
    },
    controls: { wheel: { joint: "wheel" }, plunger: { joint: "plunger" } },
    rig: { couplings: [law] },
  });
}

test("drive: gear teeth must be positive safe counts on both wheels", () => {
  const compiler = new AutoMovieCompiler();
  try {
    for (const teeth of [-12, 0, 1.5, Number.MAX_SAFE_INTEGER + 1])
      for (const index of [0, 1]) {
        const gear = index === 0 ? AutoMovieArchetypeCoupling.gear(pump, 12, teeth) : AutoMovieArchetypeCoupling.gear(pump, teeth, 36);
        assert.deepEqual(gear.terms, [
          { coordinate: { of: "plunger" }, factor: index === 0 ? teeth : 36, count: true },
          { coordinate: { of: "wheel" }, factor: index === 1 ? teeth : 12, count: true },
        ]);
        const { errors } = readPartProducts(compiler, transmission(gear));
        assert.ok(errors.some(({ kind, path, value }) =>
          kind === "range" && path.endsWith(`terms[${index}].factor`) && value === teeth),
        JSON.stringify({ teeth, index, errors }));
      }
  } finally {
    compiler.close();
  }
});

test("drive: opposed gears and signed follower ratios retain their turns", () => {
  const compiler = new AutoMovieCompiler();
  try {
    for (const [law, angle] of [
      [AutoMovieArchetypeCoupling.gear(pump, 12, 36), -90],
      [AutoMovieArchetypeCoupling.follow(pump, -0.5), -135],
      [AutoMovieArchetypeCoupling.follow(pump, 0.5), 135],
    ] as const) {
      const result = readPartProducts(compiler, transmission(law), { wheel: 270 });
      assert.deepEqual(result.errors, []);
      assert.ok(Math.abs(result.controls!.plunger! - angle) < tolerance.angle);
    }
  } finally {
    compiler.close();
  }
});

/** A 40 mm arm turns about +Y. The runner travels along +X on the far side of its pin. */
function machine(
  pair: AutoMovieArchetypeCoupling.IPair,
  law:
    | IAutoMovieModelDeclaration.IBind<IAutoMovieRigCouplingRod, string>
    | IAutoMovieModelDeclaration.IBind<IAutoMovieModelCouplingLinkage, string>,
  layout?: { rest: number; offset: number; pin: IAutoMoviePartPort },
) {
  const { leader, follower } = pair;
  const full = law.type === "rod";
  const block = (ports: Readonly<Record<string, IAutoMoviePartPort>>) => AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.02, height: 0.02, depth: 0.02 },
      weight: { type: "measured", kg: 0.2 },
      color: "#777777", roughness: 0.5,
    },
    ports,
  }));
  // The limited swing starts square to the rail, with the same 120 mm between pins.
  const rest = layout?.rest ?? (full ? 0.16 : 0.08 * Math.SQRT2);
  return AutoMovieArchetypePart.assemble({
    base: "bed",
    uses: {
      bed: block({
        pivot: port(),
        rail: {
          frame: { xyz: [rest, 0, -(layout?.offset ?? 0)], xyzw: [0, 0, -Math.SQRT1_2, Math.SQRT1_2] },
          accepts: "both",
        },
      }),
      arm: block({ axis: port(), pin: layout?.pin ?? (full ? port(0.04) : port(0, -0.04)) }),
      runner: block({ seat: port(), end: port() }),
    },
    joins: {
      [leader]: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("bed", "pivot"), AutoMovieArchetypePart.ref("arm", "axis"),
        full ? "endless" : [-45, 45], { drive: "independent" }),
      [follower]: AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("bed", "rail"), AutoMovieArchetypePart.ref("runner", "seat"),
        [-0.09, 0.05], { drive: "follower" }),
    },
    controls: { [leader]: { joint: leader }, [follower]: { joint: follower } },
    ports: { pin: AutoMovieArchetypePart.ref("arm", "pin"), end: AutoMovieArchetypePart.ref("runner", "end") },
    rig: { couplings: [law] },
  });
}

/** Only the leader receives keys. The rig must supply the follower throughout playback. */
function performance(
  { leader, follower }: AutoMovieArchetypeCoupling.IPair,
  turns: readonly number[],
): IAutoMoviePartPerformance {
  return {
    bodies: { drive: "machine" }, body: "drive", seconds: turns.length - 1, tolerance,
    request: { ports: ["pin", "end"], controls: [leader, follower] },
    statements: [{
      type: "group", id: "turn",
      statements: [
        ...turns.map((_, second) => ({
          type: "instant" as const, id: `at${second}`, at: { type: "second" as const, second },
        })),
        {
          type: "keys", id: "keys", body: "drive", pace: { type: "keyed" },
          keys: turns.map((value, second) => ({
            at: { type: "instant" as const, id: `at${second}` }, values: [{ of: leader, value }],
          })),
        },
      ],
    }],
  };
}

function checkStroke(
  pose: IAutoMoviePartPose,
  pair: AutoMovieArchetypeCoupling.IPair,
  angle: number,
  expected: number,
  rest = 0.16,
): void {
  const [x, y, z] = pose.ports.end!.xyz;
  const [px, py, pz] = pose.ports.pin!.xyz;
  const dx = x - px;
  const dy = y - py;
  const dz = z - pz;
  const where = `${pair.id} at ${angle} degrees: ${JSON.stringify(pose)}`;
  assert.ok(Math.abs(pose.values[pair.leader]! - angle) <= tolerance.angle, where);
  assert.ok(Math.abs(pose.values[pair.follower]! - (expected - rest)) <= tolerance.distance, where);
  assert.ok(Math.abs(x - expected) <= tolerance.distance && Math.abs(y) + Math.abs(z) < 1e-12, where);
  assert.ok(dx > 0 && Math.abs(Math.sqrt(dx * dx + dy * dy + dz * dz) - 0.12) <= tolerance.distance, where);
}

test("drive: one stroke template drives three unrelated runners", () => {
  for (const [leader, follower] of [["pedal", "treadle"], ["wheel", "piston"], ["handle", "jaw"]] as const) {
    const pair = { id: follower + "Stroke", leader, follower };
    const stroke = AutoMovieArchetypeCoupling.crank(pair, { crank: 0.04, rod: 0.12 });
    assert.deepEqual(stroke, {
      id: pair.id, type: "rod", crank: 0.04, rod: 0.12,
      leader: { of: leader }, follower: { of: follower },
    });
    const gear = AutoMovieArchetypeCoupling.gear(pair, 12, 36);
    assert.equal(gear.terms[1]!.factor / gear.terms[0]!.factor, 1 / 3);
    assert.deepEqual(gear.terms.map(({ factor, count }) => [factor, count]), [[36, true], [12, true]]);
    assert.deepEqual(AutoMovieArchetypeCoupling.brake(pair, { least: 0, most: 0 }).locked, { of: follower });
    const step = AutoMovieArchetypeCoupling.step(pair, 45, { toward: "smaller", pitch: 60 });
    assert.deepEqual(step.oneWay, { toward: "smaller", pitch: 60 });
    assert.deepEqual(step.rows, [
      { leader: 0, follower: 0 },
      { leader: 45, follower: { operator: "*", left: -1, right: 60 } },
    ]);
    const fixture = openPartFixture({ machine: machine(pair, stroke) });
    try {
      const staged = fixture.compiler.parts.stage(performance(pair, [0, 90, 180]));
      const play = requireArchetypeFixture(staged);
      try {
        // The static pose reader leaves the rod to the rig. Playback must still drive it.
        assert.ok(staged.warnings?.some(({ kind, value }) => kind === "unsupported" && value === pair.id));
        for (const [second, expected] of [0.16, 0.08 * Math.SQRT2, 0.08].entries())
          checkStroke(requireArchetypeFixture(play.sample(second)), pair, second * 90, expected);
      } finally {
        play.close();
      }
    } finally {
      fixture.close();
    }
  }
});

test("drive: a crank turns twice without a jump at either dead center", () => {
  const crank = 0.04;
  const rodLength = 0.12;
  const stroke = AutoMovieArchetypeCoupling.crank(pump, { crank, rod: rodLength });
  const fixture = openPartFixture({ machine: machine(pump, stroke) });
  // At 45 degrees the arm projects 20?? mm and the rod projects 20??4 mm.
  const near = 0.02 * (Math.sqrt(34) - Math.SQRT2);
  const far = 0.02 * (Math.sqrt(34) + Math.SQRT2);
  const square = 0.08 * Math.SQRT2;
  const positions = [0.16, far, square, near, 0.08, near, square, far];
  // A lead-in and run-out put even 0 and 720 inside the sampled interval.
  const turns = [0, -45, ...Array.from({ length: 18 }, (_, i) => i * 45)];
  try {
    const play = requireArchetypeFixture(fixture.compiler.parts.stage(performance(pump, turns)));
    try {
      for (let step = 0; step <= 16; ++step) {
        const second = step + 2;
        const expected = positions[step % 8]!;
        const pose = requireArchetypeFixture(play.sample(second));
        checkStroke(pose, pump, step * 45, expected);
        if (step % 4 !== 0) continue;
        const left = requireArchetypeFixture(play.sample(second, "left"));
        assert.ok(Math.abs(left.values.plunger! - pose.values.plunger!) < 1e-12);
        for (const side of [-1, 0, 1]) {
          // A 1e-5 degree displacement changes the exact dead-centre distance by less than 1 pm.
          const radians = (step * 45 + side * 1e-5) * Math.PI / 180;
          const along = expected - crank * AutoMovieGeometryMath.cos(radians);
          const across = crank * AutoMovieGeometryMath.sin(radians);
          assert.ok(Math.abs(Math.sqrt(along * along + across * across) - rodLength) < 1e-12);
          if (side === 0) continue;
          const adjacent = requireArchetypeFixture(play.sample(second + side * 1e-5 / 45));
          checkStroke(adjacent, pump, step * 45, expected);
          assert.ok(side * (adjacent.values.wheel! - pose.values.wheel!) > 0);
        }
      }
    } finally {
      play.close();
    }
  } finally {
    fixture.close();
  }
});

test("drive: an offset crank keeps the rod length and returns home at the stated angle", () => {
  for (const offset of [-0.024, 0.024]) for (const dead of [-30, 30]) {
    const law = AutoMovieArchetypeCoupling.crank(pump, { crank: 0.04, rod: 0.12, offset, dead });
    assert.deepEqual(law, {
      type: "rod", id: "pump", leader: { of: "wheel" }, follower: { of: "plunger" },
      crank: 0.04, rod: 0.12, offset, dead,
    });
    // At full extension the pin lies one quarter of the way from the axis to the runner.
    const rest = Math.sqrt(0.16 ** 2 - offset ** 2);
    const start = Math.atan2(offset, rest) - dead * Math.PI / 180;
    const fixture = openPartFixture({
      machine: machine(pump, law, {
        rest, offset, pin: port(0.04 * Math.cos(start), -0.04 * Math.sin(start)),
      }),
    });
    try {
      const turns = [0, dead, dead + 90, dead + 180, dead + 270, dead + 360];
      const play = requireArchetypeFixture(fixture.compiler.parts.stage(performance(pump, turns)));
      try {
        for (const [second, angle] of turns.entries()) {
          const pose = requireArchetypeFixture(play.sample(second));
          const [x, , z] = pose.ports.end!.xyz;
          const [px, , pz] = pose.ports.pin!.xyz;
          const where = JSON.stringify({ offset, dead, angle, x, z, px, pz });
          assert.ok(Math.abs(pose.values.wheel! - angle) <= tolerance.angle, where);
          assert.ok(Math.abs(z + offset) <= tolerance.distance && x > px, where);
          assert.ok(Math.abs(Math.hypot(x - px, z - pz) - 0.12) <= tolerance.distance, where);
          if (angle === dead || angle === dead + 360) {
            assert.ok(Math.abs(x - rest) <= tolerance.distance, where);
            assert.ok(Math.abs(pose.values.plunger!) <= tolerance.distance, where);
          }
        }
      } finally {
        play.close();
      }
    } finally {
      fixture.close();
    }
  }
});

test("drive: a projected swing keeps the horizontal gap while the pin slides across the runner", () => {
  const law = AutoMovieArchetypeCoupling.swing(pump, {
    point: { part: "runner" }, against: { part: "arm", contact: "pin" },
    along: { x: 3, y: 0, z: 0 }, within: 1e-6,
  });
  assert.deepEqual(law, {
    type: "linkage", id: "pump", leader: { of: "wheel" }, follower: { of: "plunger" },
    point: { part: "runner" }, against: { part: "arm", contact: "pin" },
    along: { x: 3, y: 0, z: 0 }, within: 1e-6,
  });
  const fixture = openPartFixture({ machine: machine(pump, law) });
  try {
    const reader = requireArchetypeFixture(fixture.compiler.parts.prepare("machine", {
      ports: ["pin", "end"], controls: ["wheel", "plunger"],
    }));
    try {
      for (const wheel of [-45, -20, 0, 20, 45]) {
        const pose = requireArchetypeFixture(reader.pose({ wheel }));
        const expected = -0.04 * Math.sin(wheel * Math.PI / 180);
        const gap = pose.ports.end!.xyz[0] - pose.ports.pin!.xyz[0];
        assert.ok(Math.abs(pose.values.plunger! - expected) <= 1e-6, JSON.stringify(pose));
        assert.ok(Math.abs(gap - 0.08 * Math.SQRT2) <= 1e-6, JSON.stringify(pose));
      }
    } finally {
      reader.close();
    }
  } finally {
    fixture.close();
  }
});

test("drive: a swing reports when the rail cannot follow the pin along the requested axis", () => {
  const law = AutoMovieArchetypeCoupling.swing(pump, {
    point: { part: "runner" }, against: { part: "arm", contact: "pin" },
    along: { x: 0, y: 0, z: 1 }, within: 1e-6,
  });
  const fixture = openPartFixture({ machine: machine(pump, law) });
  try {
    const result = fixture.compiler.parts.prepare("machine", {
      ports: ["pin", "end"], controls: ["wheel", "plunger"],
    });
    result.value?.close();
    assert.ok(!result.success);
    assert.ok(result.errors.some(({ kind, path }) =>
      kind === "range" && path.endsWith("couplings[0]")), JSON.stringify(result.errors));
  } finally {
    fixture.close();
  }
});

test("drive: a limited swing keeps the runner on its original side of the pin", () => {
  const linkage = AutoMovieArchetypeCoupling.swing(pump, {
    point: { part: "runner" }, against: { part: "arm", contact: "pin" }, within: 1e-6,
  });
  const fixture = openPartFixture({ machine: machine(pump, linkage) });
  try {
    const reader = requireArchetypeFixture(fixture.compiler.parts.prepare("machine", {
      ports: ["pin", "end"], controls: ["wheel", "plunger"],
    }));
    try {
      const rest = 0.08 * Math.SQRT2;
      for (const wheel of [-45, 0, 45]) {
        const pose = requireArchetypeFixture(reader.pose({ wheel }));
        const expected = wheel === 0 ? rest : 0.02 * (Math.sqrt(34) - Math.sign(wheel) * Math.SQRT2);
        checkStroke(pose, pump, wheel, expected, rest);
      }
    } finally {
      reader.close();
    }
  } finally {
    fixture.close();
  }
});

test("drive: a short connecting rod is reported before playback", () => {
  const short = AutoMovieArchetypeCoupling.crank(pump, { crank: 0.04, rod: 0.03 });
  const fixture = openPartFixture({ machine: machine(pump, short) });
  try {
    const staged = fixture.compiler.parts.stage(performance(pump, [0, 90]));
    if (staged.success) {
      staged.value.close();
      assert.fail("A 30 mm rod cannot pass a 40 mm crank through a quarter turn");
    }
    assert.equal(staged.value, null);
    // A registered part is a reference. The body reports the rig and the cause locates the field.
    const rig = staged.errors.find((error) => error.path === "$.bodies[0].rig" && error.kind === "range");
    assert.ok(rig?.domain === "compiler", JSON.stringify(staged.errors));
    assert.deepEqual(rig.segments, ["bodies", 0, "rig"]);
    const rod = rig.causes?.[0];
    assert.ok(rod, JSON.stringify(rig));
    assert.equal(rod.path, "$.bodies[0].rig.couplings[0].rod");
    assert.equal(rod.segments.at(-1), "rod");
    for (const finding of [rig, rod]) {
      assert.equal(finding.kind, "range");
      assert.equal(finding.value, 0.03);
      assert.match(finding.reason, /plunger/);
      assert.match(finding.reason, /wheel/);
    }
  } finally {
    fixture.close();
  }
});

const pair = { id: "index", leader: "dial", follower: "pointer" };

function instrument(
  law:
    | IAutoMovieModelDeclaration.IBind<IAutoMovieRigCouplingSum | IAutoMovieRigCouplingTable, string>
    | IAutoMovieModelDeclaration.IBind<IAutoMovieModelCouplingStroke, string>
    | IAutoMovieModelDeclaration.IBind<IAutoMovieRigCouplingLatch, string>
    | IAutoMovieRigCouplingLoop,
  drive: "independent" | "follower",
  range: IAutoMoviePartAxis["range"] = "endless",
  leaderRange: IAutoMoviePartAxis["range"] = "endless",
) {
  const axle = { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" } as const;
  const needle = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.1, height: 0.01, depth: 0.01 },
      material: "wood", weight: { type: "measured", kg: 0.01 },
    },
    sites: { pivot: { frame: axle.frame, surface: { type: "point" } } },
    ports: { axis: axle, tip: { ...axle, frame: { ...axle.frame, xyz: [0.05, 0, 0] } } },
  });
  return AutoMovieArchetypePart.assemble({
    base: "stand",
    uses: {
      stand: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
        left: axle, right: { ...axle, frame: { ...axle.frame, xyz: [0.2, 0, 0] } },
      })),
      input: AutoMovieArchetypePart.use(needle), output: AutoMovieArchetypePart.use(needle),
    },
    joins: {
      dial: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("stand", "left"), AutoMovieArchetypePart.ref("input", "axis"), leaderRange),
      pointer: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("stand", "right"), AutoMovieArchetypePart.ref("output", "axis"), range, { drive }),
    },
    controls: { dial: { joint: "dial" }, pointer: { joint: "pointer" } },
    ports: { mark: AutoMovieArchetypePart.ref("output", "tip") },
    sites: { inputSite: AutoMovieArchetypePart.ref("input", "pivot"), outputSite: AutoMovieArchetypePart.ref("output", "pivot") },
    rig: { couplings: [law] },
  });
}

test("drive: a closed cam returns its pointer on successive forward and reverse turns", () => {
  const rows = [
    { leader: 0, follower: 0 }, { leader: 90, follower: 60 },
    { leader: 270, follower: 60 }, { leader: 360, follower: 0 },
  ] as const;
  const law = AutoMovieArchetypeCoupling.cam(pair, rows);
  assert.deepEqual(law, {
    type: "table", id: "index", leader: { of: "dial" }, follower: { of: "pointer" },
    rows, repeats: true, closed: true,
  });
  readPart(instrument(law, "follower", [0, 60]), (part) => {
    for (const origin of [-720, -360, 0, 360, 720])
      for (const [angle, travel] of [[0, 0], [45, 30], [90, 60], [180, 60], [315, 30]] as const)
        assert.ok(Math.abs(part.follows("pointer", "dial", origin + angle) - travel) < 1e-9);
    part.rejectsDrive({ pointer: 30 });
  });
});

test("drive: the signed follower reaches either stop from an offset datum", () => {
  const law = AutoMovieArchetypeCoupling.follow(pair, -0.5, 15);
  assert.deepEqual(law.terms, [
    { coordinate: { of: "pointer" }, factor: 1 },
    { coordinate: { of: "dial" }, factor: { operator: "*", left: -1, right: -0.5 } },
  ]);
  assert.deepEqual(law.range, { least: 15, most: 15 });
  const part = instrument(law, "follower", [-45, 45]);
  const fixture = openPartFixture({ part });
  try {
    const reader = requireArchetypeFixture(fixture.compiler.parts.prepare("part", {
      controls: ["dial", "pointer"], ports: [],
    }));
    try {
      for (const [dial, travel] of [[-60, 45], [0, 15], [30, 0], [120, -45]] as const) {
        const pose = requireArchetypeFixture(reader.pose({ dial }));
        assert.ok(Math.abs(pose.values.pointer! - travel) < 1e-9);
      }
      for (const [dial, value] of [[121, -45.5], [-61, 45.5]] as const) {
        const move = reader.pose({ dial });
        assert.ok(!move.success);
        assert.deepEqual(move.errors.map((error) => [
          error.kind, error.domain === "compiler" ? error.segments : [], error.value,
        ]), [["range", ["values", "pointer"], value]]);
      }
      assert.equal(requireArchetypeFixture(reader.pose({ dial: 0 })).values.pointer, 15);
    } finally {
      reader.close();
    }
  } finally {
    fixture.close();
  }
});

test("drive: the brake releases at both ends of its free interval and holds a displaced pointer outside", () => {
  const brake = AutoMovieArchetypeCoupling.brake(pair, { least: 10, most: 20 });
  assert.deepEqual(brake, {
    type: "latch", id: "index", locked: { of: "pointer" }, by: { of: "dial" },
    free: { least: 10, most: 20 },
  });
  const part = instrument(brake, "independent");
  const fixture = openPartFixture({ part });
  try {
    const reader = requireArchetypeFixture(fixture.compiler.parts.prepare("part", {
      ports: ["mark"], controls: ["dial", "pointer"],
    }));
    try {
      for (const dial of [9.99, 10, 10.01, 19.99, 20, 20.01]) {
        const from = { dial, pointer: 30 };
        const move = reader.pose({ dial, pointer: 90 }, from);
        if (dial < 10 || dial > 20) {
          assert.ok(!move.success);
          assert.ok(move.errors.some(({ kind }) => kind === "conflict"));
          assert.equal(requireArchetypeFixture(reader.pose(from, from)).values.pointer, 30);
        } else {
          const mark = requireArchetypeFixture(move).ports.mark!.xyz;
          assert.ok(Math.abs(mark[0] - 0.2) < 1e-9 && Math.abs(mark[2] + 0.05) < 1e-9);
        }
      }
    } finally {
      reader.close();
    }
  } finally {
    fixture.close();
  }
});

test("drive: a working stroke advances one signed tooth and the return leaves the pointer there", () => {
  for (const [spacing, pitch] of [
    [{ toward: "smaller", pitch: 30 }, -30],
    [{ toward: "greater", pitch: 45 }, 45],
  ] as const) {
    // The ratchet can run ahead. Its previous tooth is an independent coordinate.
    const law = AutoMovieArchetypeCoupling.step(pair, 60, spacing);
    assert.deepEqual(law.oneWay, spacing);
    assert.deepEqual(law.rows, [
      { leader: 0, follower: 0 },
      { leader: 60, follower: pitch === -30 ? { operator: "*", left: -1, right: 30 } : 45 },
    ]);
    const part = instrument(law, "independent");
    const fixture = openPartFixture({ part });
    try {
      const reader = requireArchetypeFixture(fixture.compiler.parts.prepare("part", {
        ports: [], controls: ["dial", "pointer"],
      }));
      try {
        let from = { dial: 0, pointer: 0 };
        for (let tooth = 1; tooth <= 3; ++tooth) {
          const advanced = requireArchetypeFixture(reader.pose({ dial: 60 }, from));
          assert.equal(advanced.values.pointer, tooth * pitch);
          const released = requireArchetypeFixture(reader.pose({ dial: 0 }, advanced.values));
          assert.equal(released.values.pointer, advanced.values.pointer);
          from = { dial: 0, pointer: released.values.pointer! };
        }
      } finally {
        reader.close();
      }
    } finally {
      fixture.close();
    }
  }
});

function motion(
  keys: readonly (readonly [number, number?])[],
  ports: readonly string[],
): IAutoMoviePartPerformance {
  return {
    body: "body", bodies: { body: "part" }, seconds: keys.length - 1,
    tolerance: { angle: 0.001, distance: 0.00001, time: 0.0001 },
    request: { ports, controls: ["dial", "pointer"] },
    statements: [{
      type: "group", id: "move",
      statements: [
        ...keys.map((_, second) => ({
          type: "instant" as const, id: "at" + second, at: { type: "second" as const, second },
        })),
        {
          type: "keys", id: "drive", body: "body", pace: { type: "keyed" },
          keys: keys.map(([dial, pointer], second) => ({
            at: { type: "instant" as const, id: "at" + second },
            values: [{ of: "dial", value: dial }, ...(pointer === undefined ? [] : [{ of: "pointer", value: pointer }])],
          })),
        },
      ],
    }],
  };
}

test("drive: a ratchet refuses a nonpositive stroke or tooth spacing", () => {
  for (const [stroke, pitch, toward, field] of [
    [0, 10, "greater", "rows[1].leader"],
    [-10, 10, "greater", "rows[1].leader"],
    [10, 0, "greater", "oneWay.pitch"],
    [10, -15, "greater", "oneWay.pitch"],
    [10, -15, "smaller", "oneWay.pitch"],
  ] as const) {
    const law = AutoMovieArchetypeCoupling.step(pair, stroke, { toward, pitch });
    assert.deepEqual(law.oneWay, { toward, pitch });
    const fixture = openPartFixture({ part: instrument(law, "independent") });
    try {
      const result = fixture.compiler.parts.stage(motion([[0], [30]], ["mark"]));
      result.value?.close();
      assert.ok(!result.success, JSON.stringify({ stroke, pitch, toward }));
      const cause = result.errors.flatMap((error) => error.domain === "compiler" ? error.causes ?? [] : []);
      assert.ok(cause.some(({ kind, path, value }) =>
        kind === "range" && path.endsWith("couplings[0]." + field) && value === (field === "oneWay.pitch" ? pitch : stroke)),
      JSON.stringify(result.errors));
    } finally {
      fixture.close();
    }
  }
});

test("drive: the default catch opens as soon as the dial leaves zero", () => {
  const fixture = openPartFixture({ part: instrument(AutoMovieArchetypeCoupling.hold({ id: pair.id, held: pair.follower, while: [{ by: pair.leader, from: 0, to: 0 }] }), "independent") });
  try {
    const held = fixture.compiler.parts.stage(motion([[0, 0], [0, 0], [0, 30]], ["mark"]));
    held.value?.close();
    assert.ok(!held.success && held.errors.some(({ kind }) => kind === "missed"));
    const play = requireArchetypeFixture(fixture.compiler.parts.stage(
      motion([[0, 0], [1, 0], [1, 30]], ["mark"]),
    ));
    try {
      const pose = requireArchetypeFixture(play.sample(2));
      assert.ok(Math.abs(pose.values.pointer! - 30) < 0.001);
      assert.ok(Math.abs(pose.ports.mark!.xyz[2] + 0.025) < 1e-5);
    } finally {
      play.close();
    }
  } finally {
    fixture.close();
  }
});

test("drive: a catch rejects a release threshold below zero", () => {
  const fixture = openPartFixture({ part: instrument(AutoMovieArchetypeCoupling.hold({ id: pair.id, held: pair.follower, while: [{ by: pair.leader, from: 0, to: -1 }] }), "independent") });
  try {
    const result = fixture.compiler.parts.stage(motion([[0], [30]], ["mark"]));
    result.value?.close();
    assert.ok(!result.success);
    const cause = result.errors.flatMap((error) => error.domain === "compiler" ? error.causes ?? [] : []);
    // Admission locates the lower bound and reports the stated release as its maximum.
    assert.ok(cause.some(({ kind, path, value, feasible }) =>
      kind === "range" && path.endsWith("couplings[0].while[1].range.least") && value === 0 &&
      feasible?.kind === "range" && feasible.maximum === -1), JSON.stringify(result.errors));
  } finally {
    fixture.close();
  }
});

test("drive: the pointer needs a prior release beyond the catch interval", () => {
  const catchLaw = AutoMovieArchetypeCoupling.hold({ id: pair.id, held: pair.follower, while: [{ by: pair.leader, from: 0, to: 10 }] });
  assert.deepEqual(catchLaw.while, [
    { coordinate: { of: "pointer" }, range: { least: 0, most: 0 } },
    { coordinate: { of: "dial" }, range: { least: 0, most: 10 } },
  ]);
  const fixture = openPartFixture({ part: instrument(catchLaw, "independent") });
  try {
    for (const dial of [5, 10, 15]) {
      const result = fixture.compiler.parts.stage(motion([[0, 0], [dial, 0], [dial, 30]], ["mark"]));
      if (dial <= 10) {
        result.value?.close();
        assert.ok(!result.success, "catch released early at " + dial);
        assert.ok(result.errors.some(({ kind }) => kind === "missed"), JSON.stringify(result.errors));
      } else {
        const play = requireArchetypeFixture(result);
        try {
          const pose = requireArchetypeFixture(play.sample(2));
          assert.ok(Math.abs(pose.values.pointer! - 30) < 0.001);
          assert.ok(Math.abs(pose.ports.mark!.xyz[2] + 0.025) < 1e-5);
        } finally {
          play.close();
        }
      }
    }
  } finally {
    fixture.close();
  }
});

function parallelDials(end: string) {
  const open = { type: "open" } as const;
  // The shafts are 200 mm apart. Only their orientations are tied.
  const pin = AutoMovieArchetypeCoupling.pin("parallel", "inputSite", end, { x: open, y: open, z: open });
  assert.deepEqual(pin, {
    type: "loop", id: "parallel", a: "inputSite", b: end, hold: { x: open, y: open, z: open },
  });
  return instrument(pin, "independent");
}

test("drive: a pin holds two separate shafts parallel without drawing their centres together", () => {
  const fixture = openPartFixture({ part: parallelDials("outputSite") });
  try {
    const play = requireArchetypeFixture(fixture.compiler.parts.stage(motion([[0], [30], [-30]], ["mark"])));
    try {
      for (const [second, angle] of [0, 30, -30].entries()) {
        const pose = requireArchetypeFixture(play.sample(second));
        assert.ok(Math.abs(pose.values.pointer! - angle) <= 0.001, JSON.stringify(pose));
        const [x, y, z] = pose.ports.mark!.xyz;
        const rad = angle * Math.PI / 180;
        assert.ok(Math.abs(x - 0.2 - 0.05 * Math.cos(rad)) <= 1e-5);
        assert.ok(Math.abs(y) <= 1e-5 && Math.abs(z + 0.05 * Math.sin(rad)) <= 1e-5);
      }
    } finally {
      play.close();
    }
  } finally {
    fixture.close();
  }
});

test("drive: a pin reports the missing end of its loop", () => {
  const fixture = openPartFixture({ part: parallelDials("unknownSite") });
  try {
    const result = fixture.compiler.parts.stage(motion([[0], [30]], ["mark"]));
    result.value?.close();
    assert.ok(!result.success);
    const missing = result.errors.find(({ path }) => path === "$.root.rig.couplings[0]");
    assert.ok(missing, JSON.stringify(result.errors));
    assert.equal(missing.kind, "reference");
    assert.equal(missing.value, "unknownSite");
    assert.match(missing.reason, /parallel/);
    const body = result.errors.find(({ path }) => path === "$.bodies[0].rig");
    assert.ok(body?.domain === "compiler");
    assert.equal(body.causes?.[0]?.path, "$.bodies[0].rig.root.rig.couplings[0]");
    assert.equal(body.causes?.[0]?.value, missing.value);
  } finally {
    fixture.close();
  }
});

test("drive: a four-bar linkage keeps its moving pin closed throughout the swing", () => {
  const port = (x: number, z: number) => ({
    frame: { xyz: [x, 0, z], xyzw: [0, 0, 0, 1] }, accepts: "both",
  } as const);
  const link = (width: number, depth: number) => {
    const end = port(width / 2, depth / 2);
    return AutoMovieArchetypePart.leaf({
      element: {
        shape: { type: "box", width: width || 0.01, height: 0.01, depth: depth || 0.01 },
        material: "wood", weight: { type: "measured", kg: 0.1 },
      },
      ports: { base: port(-width / 2, -depth / 2), end },
      sites: { pin: { frame: end.frame, surface: { type: "point" } } },
    });
  };
  const arm = link(0, 0.1);
  const part = AutoMovieArchetypePart.assemble({
    base: "bed",
    uses: {
      bed: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({ left: port(0, 0), right: port(0.2, 0) })),
      left: AutoMovieArchetypePart.use(arm), right: AutoMovieArchetypePart.use(arm), bar: AutoMovieArchetypePart.use(link(0.2, 0)),
    },
    joins: {
      dial: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("bed", "left"), AutoMovieArchetypePart.ref("left", "base"), [-45, 45]),
      pointer: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("bed", "right"), AutoMovieArchetypePart.ref("right", "base"), [-45, 45]),
      elbow: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("left", "end"), AutoMovieArchetypePart.ref("bar", "base"), [-45, 45]),
    },
    controls: { dial: { joint: "dial" }, pointer: { joint: "pointer" }, elbow: { joint: "elbow" } },
    ports: { ear: AutoMovieArchetypePart.ref("right", "end"), eye: AutoMovieArchetypePart.ref("bar", "end") },
    sites: { earSite: AutoMovieArchetypePart.ref("right", "pin"), eyeSite: AutoMovieArchetypePart.ref("bar", "pin") },
    rig: { couplings: [AutoMovieArchetypeCoupling.pin("pivot", "earSite", "eyeSite", { turnY: { type: "open" } })] },
  });
  const fixture = openPartFixture({ part });
  try {
    const play = requireArchetypeFixture(fixture.compiler.parts.stage(
      motion([[0], [30], [-30]], ["ear", "eye"]),
    ));
    try {
      for (const second of [0, 0.5, 1, 1.5, 2]) {
        const pose = requireArchetypeFixture(play.sample(second));
        const { ear, eye } = pose.ports;
        for (const axis of [0, 1, 2] as const)
          assert.ok(Math.abs(ear!.xyz[axis] - eye!.xyz[axis]) <= 1e-5, JSON.stringify(pose));
        assert.ok(Math.abs(pose.values.dial! - pose.values.pointer!) <= 0.001);
        if (second === 1 || second === 2)
          assert.ok(Math.abs(ear!.xyz[0] - (second === 1 ? 0.25 : 0.15)) <= 1e-5);
      }
    } finally {
      play.close();
    }
  } finally {
    fixture.close();
  }
});

const mesh: AutoMovieArchetypeCoupling.IPair = { id: "mesh", leader: "handle", follower: "shaft" };
const copy: AutoMovieArchetypeCoupling.IPair = { id: "copy", leader: "shaft", follower: "drum" };
const lift: AutoMovieArchetypeCoupling.IPair = { id: "lift", leader: "drum", follower: "shoe" };
const request = { controls: ["handle", "shaft", "drum", "shoe"], ports: ["mark", "seat"] };
const profile: IAutoMovieRigCouplingTable["rows"] = [
  { leader: 0, follower: 1 / 32 },
  { leader: 90, follower: 3 / 32 },
  { leader: 270, follower: -1 / 32 },
  { leader: 360, follower: 1 / 32 },
];
const belt: IAutoMovieRigCouplingTable = {
  id: "lift", type: "table", leader: { of: "drum" }, follower: { of: "shoe" }, repeats: true,
  rows: [profile[0]!, profile[1]!, { leader: 360, follower: 1 / 16 }],
};

function driveTransmission(
  couplings: NonNullable<NonNullable<IAutoMoviePartAssembly["rig"]>["couplings"]>,
  drive: "independent" | "follower" = "follower",
): IAutoMoviePartAssembly {
  const axle: IAutoMoviePartPort = {
    frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both",
  };
  const wheel = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "cylinder", radius: 1 / 16, height: 0.01 },
      material: "wood", weight: { type: "measured", kg: 0.1 }, color: "#754422", roughness: 0.55,
    },
    ports: {
      axis: axle, rim: { ...axle, frame: { ...axle.frame, xyz: [1 / 16, 0, 0] } },
    },
  }));
  return AutoMovieArchetypePart.assemble({
    base: "bed",
    uses: {
      bed: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
        input: { ...axle, frame: { ...axle.frame, xyz: [-0.25, 0, 0] } },
        output: { ...axle, frame: { ...axle.frame, xyz: [-0.125, 0, 0] } },
        axis: axle,
        rail: {
          accepts: "both",
          frame: { xyz: [0.25, 0, 0], xyzw: [0, 0, -Math.SQRT1_2, Math.SQRT1_2] },
        },
      })),
      driver: wheel, driven: wheel, cam: wheel,
      runner: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({ base: axle })),
    },
    joins: {
      handle: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("bed", "input"), AutoMovieArchetypePart.ref("driver", "axis"),
        "endless", { drive: "independent" }),
      shaft: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("bed", "output"), AutoMovieArchetypePart.ref("driven", "axis"),
        "endless", { drive: "follower" }),
      drum: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("bed", "axis"), AutoMovieArchetypePart.ref("cam", "axis"),
        "endless", { drive: "follower" }),
      shoe: AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("bed", "rail"), AutoMovieArchetypePart.ref("runner", "base"),
        [-1 / 32, 3 / 32], { home: 1 / 32, drive }),
    },
    controls: {
      handle: { joint: "handle" }, shaft: { joint: "shaft" },
      drum: { joint: "drum" }, shoe: { joint: "shoe" },
    },
    ports: { mark: AutoMovieArchetypePart.ref("cam", "rim"), seat: AutoMovieArchetypePart.ref("runner", "base") },
    rig: { couplings },
  });
}

function readTransmission(part: IAutoMoviePartAssembly, check: (reader: IAutoMoviePartReader) => void): void {
  const fixture = openPartFixture({ part });
  try {
    const prepared = fixture.compiler.parts.prepare("part", request);
    const reader = requireArchetypeFixture(prepared);
    try {
      assert.deepEqual(prepared.warnings ?? [], []);
      check(reader);
    } finally {
      reader.close();
    }
  } finally {
    fixture.close();
  }
}

function poseFinding(error: IAutoMovieError): readonly unknown[] {
  assert.ok(error.domain === "compiler");
  assert.equal(error.producer, "model.reader");
  return [error.kind, error.segments, error.value];
}

test("drive: a geared cam drives a horizontal slide through linked laws in reverse declaration order", () => {
  for (const [driver, driven, quarter] of [[20, 40, -180], [40, 40, -90], [20, 20, -90]] as const) {
    const part = driveTransmission([AutoMovieArchetypeCoupling.cam(lift, profile), AutoMovieArchetypeCoupling.follow(copy), AutoMovieArchetypeCoupling.gear(mesh, driver, driven)]);
    readTransmission(part, (reader) => {
      // The marker sits on +X at home. A positive quarter turn takes it to -Z.
      for (const [quarters, x, z, travel, seat] of [
        [5, 0, -1 / 16, 3 / 32, 5 / 16],
        [-1, 0, 1 / 16, -1 / 32, 3 / 16],
        [2, -1 / 16, 0, 1 / 32, 1 / 4],
        [0, 1 / 16, 0, 1 / 32, 1 / 4],
      ] as const) {
        const handle = quarters * quarter;
        const pose = requireArchetypeFixture(reader.pose({ handle }));
        assert.equal(pose.values.shaft, quarters * 90);
        assert.equal(pose.values.drum, quarters * 90);
        assert.equal(pose.values.shoe, travel);
        assertTriple(pose.ports.mark!.xyz, [x, 0, z], "drum mark", 1e-12);
        assertTriple(pose.ports.seat!.xyz, [seat, 0, 0], "shoe on local Y", 1e-12);
      }
      const forced = reader.pose({ handle: quarter, shaft: 0, drum: 0, shoe: 0 });
      assert.ok(!forced.success);
      assert.deepEqual(forced.errors.map(poseFinding), [
        ["unsupported", ["values", "shaft"], "shaft"],
        ["unsupported", ["values", "drum"], "drum"],
        ["unsupported", ["values", "shoe"], "shoe"],
      ]);
      assert.equal(forced.value?.values.shoe, 3 / 32);
      assert.equal(requireArchetypeFixture(reader.pose({ handle: -quarter })).values.shoe, -1 / 32);
    });
  }
});

function checkAssemblyErrors(
  part: IAutoMoviePartAssembly,
  expected: readonly (readonly [string, string, string | number])[],
): void {
  const fixture = openPartFixture({ part });
  try {
    const result = fixture.compiler.parts.prepare("part", request);
    result.value?.close();
    assert.ok(!result.success, "Faulty transmission was accepted");
    assert.deepEqual(result.errors.map(({ kind, path, value }) => [kind, path, value]), expected);
    assert.deepEqual(result.warnings ?? [], []);
  } finally {
    fixture.close();
  }
}

test("drive: a cam rejects a last height above or below its nonzero starting height", () => {
  for (const end of [0, 1 / 16, (1 + Number.EPSILON) / 32]) {
    const law = AutoMovieArchetypeCoupling.cam(lift, [profile[0]!, profile[1]!, { leader: 360, follower: end }]);
    checkAssemblyErrors(driveTransmission([law, AutoMovieArchetypeCoupling.follow(copy), AutoMovieArchetypeCoupling.gear(mesh, 20, 40)]), [
      ["range", "$.root.rig.couplings[0].rows[2].follower", end],
    ]);
  }
});

test("drive: a transmission rechecks closure when the same rows change from belt to cam", () => {
  const gears = [AutoMovieArchetypeCoupling.follow(copy), AutoMovieArchetypeCoupling.gear(mesh, 20, 40)];
  const fixture = openPartFixture({ part: driveTransmission([belt, ...gears]) });
  try {
    const parts = fixture.compiler.parts;
    const retained = requireArchetypeFixture(parts.prepare("part", request));
    try {
      const before = requireArchetypeFixture(retained.pose({ handle: -720 }));
      assert.equal(before.values.shoe, 1 / 16);
      const replacement = driveTransmission([AutoMovieArchetypeCoupling.cam(lift, belt.rows), ...gears]);
      requireArchetypeFixture(parts.replace([AutoMovieArchetypePart.model("part", AutoMovieArchetypePart.use(replacement))]));
      const current = parts.prepare("part", request);
      current.value?.close();
      assert.ok(!current.success);
      assert.deepEqual(current.errors.map(({ kind, path, value }) => [kind, path, value]), [
        ["range", "$.root.rig.couplings[0].rows[2].follower", 1 / 16],
      ]);
      assert.deepEqual(current.warnings ?? [], []);
      assert.deepEqual(requireArchetypeFixture(retained.pose({ handle: -720 })), before);
    } finally {
      retained.close();
    }
  } finally {
    fixture.close();
  }
});

test("drive: a repeating belt may advance between turns up to either slide stop", () => {
  readTransmission(driveTransmission([belt, AutoMovieArchetypeCoupling.follow(copy), AutoMovieArchetypeCoupling.gear(mesh, 20, 40)]), (reader) => {
    for (const [handle, travel, x] of [
      [-1440, 3 / 32, 5 / 16], [1440, -1 / 32, 3 / 16], [-720, 1 / 16, 9 / 32],
    ] as const) {
      const pose = requireArchetypeFixture(reader.pose({ handle }));
      assert.equal(pose.values.shoe, travel);
      assertTriple(pose.ports.seat!.xyz, [x, 0, 0], "belt seat", 1e-12);
    }
    for (const [handle, travel] of [[-2160, 1 / 8], [2160, -1 / 16]] as const) {
      const result = reader.pose({ handle });
      assert.ok(!result.success);
      assert.deepEqual(result.errors.map(poseFinding), [["range", ["values", "shoe"], travel]]);
      assert.equal(result.value?.values.shoe, travel);
    }
    assert.equal(requireArchetypeFixture(reader.pose({ handle: 0 })).values.shoe, 1 / 32);
  });
});

test("drive: a transmission distinguishes conflicting drivers, missing laws and follower cycles", () => {
  const gear = AutoMovieArchetypeCoupling.gear(mesh, 20, 40);
  const cam = AutoMovieArchetypeCoupling.cam(lift, profile);
  const mirror = AutoMovieArchetypeCoupling.follow(copy);
  checkAssemblyErrors(driveTransmission([gear, mirror, cam, AutoMovieArchetypeCoupling.follow({ ...copy, id: "second" }, -1)]), [
    ["conflict", "$.root.rig.couplings[3]", "drum"],
  ]);
  checkAssemblyErrors(driveTransmission([gear, mirror, cam], "independent"), [
    ["conflict", "$.root.rig.couplings[2]", "shoe"],
  ]);
  checkAssemblyErrors(driveTransmission([mirror, cam]), [
    ["reference", "$.root.joins.shaft", "shaft"],
  ]);
  checkAssemblyErrors(driveTransmission([mirror, cam, AutoMovieArchetypeCoupling.gear({ ...mesh, leader: "drum" }, 20, 40)]), [
    ["cycle", "$.root.rig.couplings[0]", "drum"],
  ]);
});

test("drive: a transmission reports both faulty counts and a reversed brake interval together", () => {
  checkAssemblyErrors(driveTransmission([
    AutoMovieArchetypeCoupling.gear(mesh, 1.5, -4), AutoMovieArchetypeCoupling.follow(copy), AutoMovieArchetypeCoupling.brake(lift, { least: 10, most: 5 }),
  ], "independent"), [
    ["reference", "$.root.joins.shaft", "shaft"],
    ["range", "$.root.rig.couplings[0].terms[0].factor", -4],
    ["range", "$.root.rig.couplings[0].terms[1].factor", 1.5],
    ["range", "$.root.rig.couplings[2].free", 10],
  ]);
});

test("drive: a transmission releases the brake through the driven drum and holds the new slide position", () => {
  const part = driveTransmission([
    AutoMovieArchetypeCoupling.brake(lift, { least: 45, most: 90 }),
    AutoMovieArchetypeCoupling.follow(copy, -1, 15),
    AutoMovieArchetypeCoupling.gear(mesh, 20, 40),
  ], "independent");
  readTransmission(part, (reader) => {
    const from = { handle: 0, shoe: 1 / 32 };
    const opened = requireArchetypeFixture(reader.pose({ handle: 60, shoe: 3 / 32 }, from));
    assert.equal(opened.values.drum, 45);
    assertTriple(opened.ports.seat!.xyz, [5 / 16, 0, 0], "released at lower bound", 1e-12);
    const closed = requireArchetypeFixture(reader.pose({ handle: 180, shoe: -1 / 32 },
      { handle: 150, shoe: 3 / 32 }));
    assert.equal(closed.values.drum, 105);
    assertTriple(closed.ports.seat!.xyz, [3 / 16, 0, 0], "released from upper bound", 1e-12);
    const held = reader.pose({ handle: 210, shoe: 0 }, { handle: 180, shoe: -1 / 32 });
    assert.ok(!held.success);
    assert.deepEqual(held.errors.map(poseFinding), [["conflict", ["values", "shoe"], 0]]);
    assert.equal(held.value?.values.shoe, -1 / 32);
    assertTriple(held.value!.ports.seat!.xyz, [3 / 16, 0, 0], "locked at the lower stop", 1e-12);
  });
});

test("drive: a transmission takes up a partial tooth before a ratchet advances again", () => {
  for (const [toward, pitch, start, partial, whole] of [
    ["greater", 1 / 64, 1 / 32, 5 / 128, 3 / 64], ["smaller", -1 / 64, -1 / 64, -3 / 128, -1 / 32],
  ] as const) {
    const part = driveTransmission([
      AutoMovieArchetypeCoupling.step(lift, 40, { toward, pitch: 1 / 64 }), AutoMovieArchetypeCoupling.follow(copy), AutoMovieArchetypeCoupling.gear(mesh, 20, 40),
    ], "independent");
    readTransmission(part, (reader) => {
      const invalid = reader.pose({ handle: -40 }, { handle: 0, shoe: -pitch });
      assert.ok(!invalid.success);
      assert.deepEqual(invalid.errors.map(poseFinding), [["range", ["from", "values", "shoe"], -pitch]]);
      let from: Record<string, number> = { handle: 0, shoe: start };
      // Repeating the half stroke after a return cannot pick up another tooth.
      for (const [handle, shoe] of [
        [-40, partial], [0, partial], [-40, partial], [-80, whole], [0, whole],
      ] as const) {
        const pose = requireArchetypeFixture(reader.pose({ handle }, from));
        assert.equal(pose.values.shoe, shoe);
        assertTriple(pose.ports.seat!.xyz, [7 / 32 + shoe, 0, 0], "ratchet seat", 1e-12);
        from = { handle, shoe };
      }
    });
  }
});

test("drive: stroke carries both coordinates from zero by the same share", () => {
  const law = AutoMovieArchetypeCoupling.stroke(pair);
  assert.deepEqual(law, {
    type: "stroke", id: "index", leader: { of: "dial" }, follower: { of: "pointer" },
  });
  const part = instrument(law, "follower", [0, 0.2], [0, 90]);
  readPart(part, (p) => {
    assert.ok(Math.abs(p.follows("pointer", "dial", 45) - 0.1) < 1e-9);
    assert.ok(Math.abs(p.follows("pointer", "dial", 22.5) - 0.05) < 1e-9);
  });
  const reverse = AutoMovieArchetypeCoupling.stroke(pair, -0.2);
  assert.deepEqual(reverse, {
    type: "stroke", id: "index", leader: { of: "dial" }, follower: { of: "pointer" }, travel: -0.2,
  });
  assert.equal(reverse.travel, -0.2);
});

test("drive: follow expresses a drawn dimension and conditions at the coupling", () => {
  const law = AutoMovieArchetypeCoupling.follow(
    pump,
    { dimension: "gear" },
    5,
    [{ by: "clutch", from: 0, to: 0.1 }],
  );
  assert.deepEqual(law.terms, [
    { coordinate: { of: "plunger" }, factor: 1 },
    {
      coordinate: { of: "wheel" },
      factor: { operator: "*", left: -1, right: { dimension: "gear" } },
    },
  ]);
  assert.deepEqual(law.range, { least: 5, most: 5 });
  assert.deepEqual(law.while, [
    { coordinate: { of: "clutch" }, range: { least: 0, most: 0.1 } },
  ]);
});

test("drive: screw advances the slide one signed pitch for each full turn", () => {
  const law = AutoMovieArchetypeCoupling.screw(pump, 0.005);
  assert.deepEqual(law, {
    type: "sum", id: "pump",
    terms: [
      { coordinate: { of: "plunger" }, factor: 1 },
      {
        coordinate: { of: "wheel" },
        factor: { operator: "*", left: -1, right: { operator: "/", left: 0.005, right: 360 } },
      },
    ],
    range: { least: 0, most: 0 },
  });
  readPart(instrument(AutoMovieArchetypeCoupling.screw(pair, 0.005), "follower", [0, 0.02]), (p) => {
    assert.ok(Math.abs(p.follows("pointer", "dial", 720) - 0.01) < 1e-9);
  });
  readPart(instrument(AutoMovieArchetypeCoupling.screw(pair, -0.005), "follower", [-0.02, 0]), (p) => {
    assert.ok(Math.abs(p.follows("pointer", "dial", 720) + 0.01) < 1e-9);
  });
});

test("drive: freewheel follows one way and lets the follower run ahead", () => {
  const law = AutoMovieArchetypeCoupling.freewheel({
    id: "pump", leader: "wheel", follower: "plunger", ratio: 2, ahead: "greater",
  });
  assert.deepEqual(law, {
    type: "table", id: "pump", leader: { of: "wheel" }, follower: { of: "plunger" },
    rows: [{ leader: 0, follower: 0 }, { leader: 360, follower: { operator: "*", left: 360, right: 2 } }],
    repeats: true, at: "engaged", oneWay: { toward: "greater" },
  });
  const dialFreewheel = AutoMovieArchetypeCoupling.freewheel({
    ...pair, ratio: 2, ahead: "greater",
  });
  const fixture = openPartFixture({ part: instrument(dialFreewheel, "follower") });
  try {
    const play = requireArchetypeFixture(fixture.compiler.parts.stage(
      motion([[0], [10], [0], [10]] as const, []),
    ));
    try {
      assert.ok(Math.abs(requireArchetypeFixture(play.sample(1)).values.pointer! - 20) < 0.001);
      assert.ok(Math.abs(requireArchetypeFixture(play.sample(2)).values.pointer! - 20) < 0.001);
      assert.ok(Math.abs(requireArchetypeFixture(play.sample(3)).values.pointer! - 40) < 0.001);
    } finally {
      play.close();
    }
  } finally {
    fixture.close();
  }
});

test("drive: hold catches only at its stated value and releases on any entry", () => {
  const held = AutoMovieArchetypeCoupling.hold({
    id: "pointerHold",
    held: "pointer",
    at: 40,
    while: [{ by: "dial", from: 0, to: 0 }],
  });
  assert.deepEqual(held.while, [
    { coordinate: { of: "pointer" }, range: { least: 40, most: 40 } },
    { coordinate: { of: "dial" }, range: { least: 0, most: 0 } },
  ]);
});

test("drive: notch records the last passed notch and frees past its release", () => {
  const law = AutoMovieArchetypeCoupling.notch({
    id: "pointerSear", drawn: "pointer", by: "dial", freed: 0, notches: [30, 60],
  });
  assert.deepEqual(law.terms, [
    {
      coordinate: { of: "pointer" },
      factor: 1,
      table: { rows: [{ at: 0, value: 0 }, { at: 30, value: 1 }, { at: 60, value: 2 }] },
    },
  ]);
  assert.deepEqual(law.range, { least: 0, most: 2 });
  assert.deepEqual(law.while, [
    { coordinate: { of: "dial" }, range: { least: 0, most: 0 } },
  ]);
  assert.deepEqual(law.oneWay, { toward: "greater", pitch: 1 });
});

test("drive: push keeps the pushed coordinate at least at the pusher share", () => {
  const law = AutoMovieArchetypeCoupling.push({
    id: "pointerPush", pushed: "pointer", by: "dial", way: 60, stroke: 30,
  });
  assert.deepEqual(law.terms, [
    {
      coordinate: { of: "pointer" }, factor: 1,
      table: { rows: [{ at: 0, value: 0 }, { at: 60, value: 1 }] },
    },
    {
      coordinate: { of: "dial" }, factor: -1,
      table: { rows: [{ at: 0, value: 0 }, { at: 30, value: 1 }] },
    },
  ]);
  assert.deepEqual(law.range, { least: 0, most: 1 });
});

test("drive: pawl writes its own range into while and keeps the tooth spacing", () => {
  const law = AutoMovieArchetypeCoupling.pawl({
    id: "pointerPawl",
    turned: "pointer",
    range: { least: 0, most: 90 },
    toward: "greater",
    tooth: 10,
    while: [{ by: "dial", from: 0, to: 0 }],
  });
  assert.deepEqual(law.range, { least: 0, most: 90 });
  assert.deepEqual(law.oneWay, { toward: "greater", pitch: 10 });
  assert.deepEqual(law.while, [
    { coordinate: { of: "pointer" }, range: { least: 0, most: 90 } },
    { coordinate: { of: "dial" }, range: { least: 0, most: 0 } },
  ]);
});

test("drive: release is a channel from 0 to 1 resting at 0", () => {
  assert.deepEqual(AutoMovieArchetypeCoupling.release("clutch"), {
    id: "clutch", unit: "share", range: { least: 0, most: 1 }, rest: 0,
  });
});

test("drive: unwind states the retained depth and radius that remains", () => {
  const plain = AutoMovieArchetypeCoupling.unwind(
    { id: "thinning", leader: "unwound", follower: "thinned" },
    { full: 0.04, core: 0.02, retained: 0, unit: "m" },
  );
  assert.ok(Math.abs(
    requireArchetypeFixture(AutoMovieGeometryModel.evaluatePartExpression(plain.most, {}, {})) - 0.02,
  ) < 1e-12);
  assert.ok(Math.abs(
    requireArchetypeFixture(AutoMovieGeometryModel.evaluatePartExpression(plain.left, {}, {})) - 0.02,
  ) < 1e-12);
  const retained = AutoMovieArchetypeCoupling.unwind(
    { id: "thinning", leader: "unwound", follower: "thinned" },
    { full: 0.04, core: 0.02, retained: 0.05, unit: "m" },
  );
  assert.ok(Math.abs(
    requireArchetypeFixture(AutoMovieGeometryModel.evaluatePartExpression(retained.most, {}, {})) - 0.019,
  ) < 1e-12);
  assert.ok(Math.abs(
    requireArchetypeFixture(AutoMovieGeometryModel.evaluatePartExpression(retained.left, {}, {})) - 0.021,
  ) < 1e-12);
  assert.deepEqual(retained.coupling.value, {
    type: "winding",
    fullRadius: 0.04,
    coreRadius: 0.02,
    retained: 0.05,
    unit: "m",
  });
});

test("coupling channel preserves unit, range, rest, optional limits and binding", () => {
  const plain = AutoMovieArchetypeCoupling.channel({
    id: "lift",
    unit: "m",
    range: { least: 0, most: 0.5 },
    rest: 0,
    speed: 0.2,
    tolerance: 0.001,
  });
  assert.deepEqual(plain, {
    id: "lift",
    unit: "m",
    range: { least: 0, most: 0.5 },
    rest: 0,
    speed: 0.2,
    tolerance: 0.001,
  });
  assert.deepEqual(AutoMovieArchetypeCoupling.channel({
    id: "run",
    unit: "share",
    range: null,
    rest: 0,
  }), {
    id: "run",
    unit: "share",
    range: null,
    rest: 0,
  });

  const frame = (x = 0, z = 0): IAutoMoviePartPort =>
    ({ frame: { xyz: [x, 0, z], xyzw: [0, 0, 0, 1] }, accepts: "both" });
  const base = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
      material: "wood",
      weight: { type: "measured", kg: 1 },
    },
    ports: { base: frame() },
  }));
  const assembly: IAutoMoviePartAssembly = AutoMovieArchetypePart.assemble({
    base: "base",
    uses: { base },
    joins: {},
    rig: {
      channels: [AutoMovieArchetypeCoupling.channel({
        id: "travel",
        unit: "m",
        range: { least: 0, most: { dimension: "limit" } },
        rest: { dimension: "offset" },
      })],
    },
  });
  const compiler = new AutoMovieCompiler();
  try {
    const read = readPartProducts(compiler, AutoMovieArchetypePart.use(assembly, {
      draw: {
        family: "channel",
        units: { limit: "m", offset: "m" },
        fixed: { limit: 0.4, offset: 0.05 },
      },
    }));
    assert.deepEqual(read.errors, []);
    assert.deepEqual(read.rig?.channels, [{
      id: "travel",
      unit: "m",
      range: { least: 0, most: 0.4 },
      rest: 0.05,
    }]);
  } finally {
    compiler.close();
  }
});

test("coupling ackermann composes a symmetric steering formula with symbolic geometry", (): void => {
  const steering = AutoMovieArchetypeCoupling.ackermann({ wheelbase: 2.7, track: 1.5, ratio: 15 });
  const wheel = (): IAutoMoviePartLeaf => AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.04, height: 0.04, depth: 0.04 },
      material: "steel",
      weight: { type: "measured", kg: 0.5 },
    },
    ports: { axis: port() },
  });
  const part: IAutoMoviePartAssembly = AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: {
      frame: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
        wheel: port(),
        left: port(-0.75),
        right: port(0.75),
      })),
      steering: AutoMovieArchetypePart.use(wheel()),
      frontLeft: AutoMovieArchetypePart.use(wheel()),
      frontRight: AutoMovieArchetypePart.use(wheel()),
    },
    joins: {
      wheel: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("frame", "wheel"), AutoMovieArchetypePart.ref("steering", "axis"),
        [-300, 300], { drive: "independent" }),
      frontLeft: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("frame", "left"), AutoMovieArchetypePart.ref("frontLeft", "axis"),
        [-45, 45], { drive: "follower" }),
      frontRight: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("frame", "right"), AutoMovieArchetypePart.ref("frontRight", "axis"),
        [-45, 45], { drive: "follower" }),
    },
    controls: {
      wheel: { joint: "wheel" },
      frontLeft: { joint: "frontLeft" },
      frontRight: { joint: "frontRight" },
    },
    rig: {
      couplings: [
        { type: "formula", id: "leftSteering", leader: { of: "wheel" }, follower: { of: "frontLeft" },
          value: steering.left, within: 0.0001 },
        { type: "formula", id: "rightSteering", leader: { of: "wheel" }, follower: { of: "frontRight" },
          value: steering.right, within: 0.0001 },
      ],
    },
  });
  const compiler = new AutoMovieCompiler();
  try {
    const read = readPartProducts(compiler, part, { wheel: 300 });
    assert.deepEqual(read.errors, []);
    const angle = 20 * Math.PI / 180;
    const tangent = Math.tan(angle);
    const left = Math.atan(tangent / (1 - (0.75 / 2.7) * tangent)) * 180 / Math.PI;
    const right = Math.atan(tangent / (1 + (0.75 / 2.7) * tangent)) * 180 / Math.PI;
    assert.ok(Math.abs(read.controls!.frontLeft! - left) < 1e-2, JSON.stringify(read.controls));
    assert.ok(Math.abs(read.controls!.frontRight! - right) < 1e-2, JSON.stringify(read.controls));
    const mirrored = readPartProducts(compiler, part, { wheel: -300 });
    assert.deepEqual(mirrored.errors, []);
    assert.ok(Math.abs(mirrored.controls!.frontLeft! + right) < 1e-2);
    assert.ok(Math.abs(mirrored.controls!.frontRight! + left) < 1e-2);
  } finally {
    compiler.close();
  }
});

