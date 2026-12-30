import type {
  IAutoMovieError,
  IAutoMoviePartAssembly,
  IAutoMoviePartPort,
  IAutoMoviePartReader,
  IAutoMovieRigCouplingTable,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart as Part } from "../models/core/AutoMovieArchetypePart";
import { AutoMovieArchetypeDrive as Drive } from "./AutoMovieArchetypeDrive";

const mesh: Drive.IPair = { id: "mesh", leader: "handle", follower: "shaft" };
const copy: Drive.IPair = { id: "copy", leader: "shaft", follower: "drum" };
const lift: Drive.IPair = { id: "lift", leader: "drum", follower: "shoe" };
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

function transmission(
  couplings: NonNullable<NonNullable<IAutoMoviePartAssembly["rig"]>["couplings"]>,
  drive: "independent" | "follower" = "follower",
): IAutoMoviePartAssembly {
  const axle: IAutoMoviePartPort = {
    frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both",
  };
  const wheel = Part.use(Part.leaf({
    element: {
      shape: { type: "cylinder", radius: 1 / 16, height: 0.01 },
      material: "wood", weight: { type: "measured", kg: 0.1 }, color: "#754422", roughness: 0.55,
    },
    ports: {
      axis: axle, rim: { ...axle, frame: { ...axle.frame, xyz: [1 / 16, 0, 0] } },
    },
  }));
  return Part.assemble({
    base: "bed",
    uses: {
      bed: Part.use(Part.frame({
        input: { ...axle, frame: { ...axle.frame, xyz: [-0.25, 0, 0] } },
        output: { ...axle, frame: { ...axle.frame, xyz: [-0.125, 0, 0] } },
        axis: axle,
        rail: {
          accepts: "both",
          frame: { xyz: [0.25, 0, 0], xyzw: [0, 0, -Math.SQRT1_2, Math.SQRT1_2] },
        },
      })),
      driver: wheel, driven: wheel, cam: wheel,
      runner: Part.use(Part.frame({ base: axle })),
    },
    joins: {
      handle: Part.hinge(Part.ref("bed", "input"), Part.ref("driver", "axis"),
        "endless", { drive: "independent" }),
      shaft: Part.hinge(Part.ref("bed", "output"), Part.ref("driven", "axis"),
        "endless", { drive: "follower" }),
      drum: Part.hinge(Part.ref("bed", "axis"), Part.ref("cam", "axis"),
        "endless", { drive: "follower" }),
      shoe: Part.slide(Part.ref("bed", "rail"), Part.ref("runner", "base"),
        [-1 / 32, 3 / 32], { home: 1 / 32, drive }),
    },
    controls: {
      handle: { joint: "handle" }, shaft: { joint: "shaft" },
      drum: { joint: "drum" }, shoe: { joint: "shoe" },
    },
    ports: { mark: Part.ref("cam", "rim"), seat: Part.ref("runner", "base") },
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

test("a geared cam drives a horizontal slide through linked laws in reverse declaration order", () => {
  for (const [driver, driven, quarter] of [[20, 40, -180], [40, 40, -90], [20, 20, -90]] as const) {
    const part = transmission([Drive.cam(lift, profile), Drive.follow(copy), Drive.gear(mesh, driver, driven)]);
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

test("a cam rejects a last height above or below its nonzero starting height", () => {
  for (const end of [0, 1 / 16, (1 + Number.EPSILON) / 32]) {
    const law = Drive.cam(lift, [profile[0]!, profile[1]!, { leader: 360, follower: end }]);
    checkAssemblyErrors(transmission([law, Drive.follow(copy), Drive.gear(mesh, 20, 40)]), [
      ["range", "$.root.rig.couplings[0].rows[2].follower", end],
    ]);
  }
});

test("a transmission rechecks closure when the same rows change from belt to cam", () => {
  const gears = [Drive.follow(copy), Drive.gear(mesh, 20, 40)];
  const fixture = openPartFixture({ part: transmission([belt, ...gears]) });
  try {
    const parts = fixture.compiler.parts;
    const retained = requireArchetypeFixture(parts.prepare("part", request));
    try {
      const before = requireArchetypeFixture(retained.pose({ handle: -720 }));
      assert.equal(before.values.shoe, 1 / 16);
      const replacement = transmission([Drive.cam(lift, belt.rows), ...gears]);
      requireArchetypeFixture(parts.replace([Part.model("part", Part.use(replacement))]));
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

test("a repeating belt may advance between turns up to either slide stop", () => {
  readTransmission(transmission([belt, Drive.follow(copy), Drive.gear(mesh, 20, 40)]), (reader) => {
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

test("a transmission distinguishes conflicting drivers, missing laws and follower cycles", () => {
  const gear = Drive.gear(mesh, 20, 40);
  const cam = Drive.cam(lift, profile);
  const mirror = Drive.follow(copy);
  checkAssemblyErrors(transmission([gear, mirror, cam, Drive.follow({ ...copy, id: "second" }, -1)]), [
    ["conflict", "$.root.rig.couplings[3]", "drum"],
  ]);
  checkAssemblyErrors(transmission([gear, mirror, cam], "independent"), [
    ["conflict", "$.root.rig.couplings[2]", "shoe"],
  ]);
  checkAssemblyErrors(transmission([mirror, cam]), [
    ["reference", "$.root.joins.shaft", "shaft"],
  ]);
  checkAssemblyErrors(transmission([mirror, cam, Drive.gear({ ...mesh, leader: "drum" }, 20, 40)]), [
    ["cycle", "$.root.rig.couplings[0]", "drum"],
  ]);
});

test("a transmission reports both faulty counts and a reversed brake interval together", () => {
  checkAssemblyErrors(transmission([
    Drive.gear(mesh, 1.5, -4), Drive.follow(copy), Drive.brake(lift, { least: 10, most: 5 }),
  ], "independent"), [
    ["reference", "$.root.joins.shaft", "shaft"],
    ["range", "$.root.rig.couplings[0].terms[0].factor", -4],
    ["range", "$.root.rig.couplings[0].terms[1].factor", 1.5],
    ["range", "$.root.rig.couplings[2].free", 10],
  ]);
});

test("a transmission releases the brake through the driven drum and holds the new slide position", () => {
  const part = transmission([
    Drive.brake(lift, { least: 45, most: 90 }),
    Drive.follow(copy, -1, 15),
    Drive.gear(mesh, 20, 40),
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

test("a transmission takes up a partial tooth before a ratchet advances again", () => {
  for (const [toward, pitch, start, partial, whole] of [
    ["greater", 1 / 64, 1 / 32, 5 / 128, 3 / 64], ["smaller", -1 / 64, -1 / 64, -3 / 128, -1 / 32],
  ] as const) {
    const part = transmission([
      Drive.step(lift, 40, { toward, pitch: 1 / 64 }), Drive.follow(copy), Drive.gear(mesh, 20, 40),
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
