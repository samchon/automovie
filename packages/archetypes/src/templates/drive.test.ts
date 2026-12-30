import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieModelCouplingLinkage,
  IAutoMovieModelDeclaration,
  IAutoMoviePartPerformance,
  IAutoMoviePartPort,
  IAutoMoviePartPose,
  IAutoMovieRigCouplingRod,
  IAutoMovieRigCouplingSum,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeDrive as Drive, AutoMovieArchetypePart as Part } from "../index";
import { openPartFixture } from "../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../internal/test/archetypes/requireArchetypeFixture";
import { readPartProducts } from "../internal/test/part-changes/readPartProducts";

const pump = { id: "pump", leader: "wheel", follower: "plunger" };
const tolerance = { distance: 0.00001, angle: 0.001, time: 0.0001 };

function port(x = 0, z = 0): IAutoMoviePartPort {
  return { frame: { xyz: [x, 0, z], xyzw: [0, 0, 0, 1] }, accepts: "both" };
}

function transmission(law: IAutoMovieModelDeclaration.IBind<IAutoMovieRigCouplingSum, string>) {
  const disk = Part.leaf({
    element: {
      shape: { type: "cylinder", radius: 0.02, height: 0.01 },
      material: "oak", weight: { type: "measured", kg: 0.2 },
    },
    ports: { axis: port() },
  });
  return Part.assemble({
    base: "bed",
    uses: {
      bed: Part.use(Part.frame({ left: port(), right: port(0.04) })),
      driver: Part.use(disk), driven: Part.use(disk),
    },
    joins: {
      wheel: Part.hinge(Part.ref("bed", "left"), Part.ref("driver", "axis"),
        "endless", { drive: "independent" }),
      plunger: Part.hinge(Part.ref("bed", "right"), Part.ref("driven", "axis"),
        "endless", { drive: "follower" }),
    },
    controls: { wheel: { joint: "wheel" }, plunger: { joint: "plunger" } },
    rig: { couplings: [law] },
  });
}

test("gear teeth must be positive safe counts on both wheels", () => {
  const compiler = new AutoMovieCompiler();
  try {
    for (const teeth of [-12, 0, 1.5, Number.MAX_SAFE_INTEGER + 1])
      for (const index of [0, 1]) {
        const gear = index === 0 ? Drive.gear(pump, 12, teeth) : Drive.gear(pump, teeth, 36);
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

test("opposed gears and signed follower ratios retain their turns", () => {
  const compiler = new AutoMovieCompiler();
  try {
    for (const [law, angle] of [
      [Drive.gear(pump, 12, 36), -90],
      [Drive.follow(pump, -0.5), -135],
      [Drive.follow(pump, 0.5), 135],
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
  pair: Drive.IPair,
  law: IAutoMovieRigCouplingRod | IAutoMovieModelCouplingLinkage,
  layout?: { rest: number; offset: number; pin: IAutoMoviePartPort },
) {
  const { leader, follower } = pair;
  const full = law.type === "rod";
  const block = (ports: Readonly<Record<string, IAutoMoviePartPort>>) => Part.use(Part.leaf({
    element: {
      shape: { type: "box", width: 0.02, height: 0.02, depth: 0.02 },
      weight: { type: "measured", kg: 0.2 },
      color: "#777777", roughness: 0.5,
    },
    ports,
  }));
  // The limited swing starts square to the rail, with the same 120 mm between pins.
  const rest = layout?.rest ?? (full ? 0.16 : 0.08 * Math.SQRT2);
  return Part.assemble({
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
      [leader]: Part.hinge(Part.ref("bed", "pivot"), Part.ref("arm", "axis"),
        full ? "endless" : [-45, 45], { drive: "independent" }),
      [follower]: Part.slide(Part.ref("bed", "rail"), Part.ref("runner", "seat"),
        [-0.09, 0.05], { drive: "follower" }),
    },
    controls: { [leader]: { joint: leader }, [follower]: { joint: follower } },
    ports: { pin: Part.ref("arm", "pin"), end: Part.ref("runner", "end") },
    rig: { couplings: [law] },
  });
}

/** Only the leader receives keys. The rig must supply the follower throughout playback. */
function performance(
  { leader, follower }: Drive.IPair,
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
  pair: Drive.IPair,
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

test("one stroke template drives three unrelated runners", () => {
  for (const [leader, follower] of [["pedal", "treadle"], ["wheel", "piston"], ["handle", "jaw"]] as const) {
    const pair = { id: follower + "Stroke", leader, follower };
    const stroke = Drive.crank(pair, { crank: 0.04, rod: 0.12 });
    assert.deepEqual(stroke, {
      id: pair.id, type: "rod", crank: 0.04, rod: 0.12,
      leader: { of: leader }, follower: { of: follower },
    });
    const gear = Drive.gear(pair, 12, 36);
    assert.equal(gear.terms[1]!.factor / gear.terms[0]!.factor, 1 / 3);
    assert.deepEqual(gear.terms.map(({ factor, count }) => [factor, count]), [[36, true], [12, true]]);
    assert.deepEqual(Drive.brake(pair, { least: 0, most: 0 }).locked, { of: follower });
    const step = Drive.step(pair, 45, { toward: "smaller", pitch: 60 });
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

test("a crank turns twice without a jump at either dead center", () => {
  const stroke = Drive.crank(pump, { crank: 0.04, rod: 0.12 });
  const fixture = openPartFixture({ machine: machine(pump, stroke) });
  // At 45 degrees the arm projects 20√2 mm and the rod projects 20√34 mm.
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
          const along = expected - stroke.crank * AutoMovieGeometryMath.cos(radians);
          const across = stroke.crank * AutoMovieGeometryMath.sin(radians);
          assert.ok(Math.abs(Math.sqrt(along * along + across * across) - stroke.rod) < 1e-12);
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

test("an offset crank keeps the rod length and returns home at the stated angle", () => {
  for (const offset of [-0.024, 0.024]) for (const dead of [-30, 30]) {
    const law = Drive.crank(pump, { crank: 0.04, rod: 0.12, offset, dead });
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

test("a projected swing keeps the horizontal gap while the pin slides across the runner", () => {
  const law = Drive.swing(pump, {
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

test("a swing reports when the rail cannot follow the pin along the requested axis", () => {
  const law = Drive.swing(pump, {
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

test("a limited swing keeps the runner on its original side of the pin", () => {
  const linkage = Drive.swing(pump, {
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

test("a short connecting rod is reported before playback", () => {
  const short = Drive.crank(pump, { crank: 0.04, rod: 0.03 });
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
