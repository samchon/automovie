import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieModelCouplingLinkage,
  IAutoMoviePartPerformance,
  IAutoMoviePartPort,
  IAutoMoviePartPose,
  IAutoMovieRigCouplingRod,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { openPartFixture } from "../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart as Part } from "../models/core/AutoMovieArchetypePart";
import { AutoMovieArchetypeDrive as Drive } from "./AutoMovieArchetypeDrive";

const pump = { id: "pump", leader: "wheel", follower: "plunger" };
const tolerance = { distance: 0.00001, angle: 0.001, time: 0.0001 };

function port(x = 0, z = 0): IAutoMoviePartPort {
  return { frame: { xyz: [x, 0, z], xyzw: [0, 0, 0, 1] }, accepts: "both" };
}

/** A 40 mm arm turns about +Y. The runner travels along +X on the far side of its pin. */
function machine(pair: Drive.IPair, law: IAutoMovieRigCouplingRod | IAutoMovieModelCouplingLinkage) {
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
  const rest = full ? 0.16 : 0.08 * Math.SQRT2;
  return Part.assemble({
    base: "bed",
    uses: {
      bed: block({
        pivot: port(),
        rail: {
          frame: { xyz: [rest, 0, 0], xyzw: [0, 0, -Math.SQRT1_2, Math.SQRT1_2] },
          accepts: "both",
        },
      }),
      arm: block({ axis: port(), pin: full ? port(0.04) : port(0, -0.04) }),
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
    assert.equal(gear.terms[1]!.factor, 1 / 3);
    assert.deepEqual(Drive.brake(pair, { least: 0, most: 0 }).locked, { of: follower });
    assert.equal(Drive.step(pair, 45, -60).oneWay?.toward, "smaller");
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
