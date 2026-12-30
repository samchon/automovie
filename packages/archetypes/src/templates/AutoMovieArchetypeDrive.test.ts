import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAxis,
  IAutoMoviePartPerformance,
  IAutoMovieRigCouplingLatch,
  IAutoMovieRigCouplingLoop,
  IAutoMovieRigCouplingSum,
  IAutoMovieRigCouplingTable,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeDrive as Drive, AutoMovieArchetypePart as Part } from "../index";
import { openPartFixture } from "../internal/test/archetypes/openPartFixture";
import { readPart } from "../internal/test/archetypes/readPart";
import { requireArchetypeFixture } from "../internal/test/archetypes/requireArchetypeFixture";

const pair = { id: "index", leader: "dial", follower: "pointer" };

function instrument(
  law:
    | IAutoMovieModelDeclaration.IBind<IAutoMovieRigCouplingSum | IAutoMovieRigCouplingTable, string>
    | IAutoMovieRigCouplingLatch
    | IAutoMovieRigCouplingLoop,
  drive: "independent" | "follower",
  range: IAutoMoviePartAxis["range"] = "endless",
) {
  const axle = { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" } as const;
  const needle = Part.leaf({
    element: {
      shape: { type: "box", width: 0.1, height: 0.01, depth: 0.01 },
      material: "wood", weight: { type: "measured", kg: 0.01 },
    },
    sites: { pivot: { frame: axle.frame, surface: { type: "point" } } },
    ports: { axis: axle, tip: { ...axle, frame: { ...axle.frame, xyz: [0.05, 0, 0] } } },
  });
  return Part.assemble({
    base: "stand",
    uses: {
      stand: Part.use(Part.frame({
        left: axle, right: { ...axle, frame: { ...axle.frame, xyz: [0.2, 0, 0] } },
      })),
      input: Part.use(needle), output: Part.use(needle),
    },
    joins: {
      dial: Part.hinge(Part.ref("stand", "left"), Part.ref("input", "axis"), "endless"),
      pointer: Part.hinge(Part.ref("stand", "right"), Part.ref("output", "axis"), range, { drive }),
    },
    controls: { dial: { joint: "dial" }, pointer: { joint: "pointer" } },
    ports: { mark: Part.ref("output", "tip") },
    sites: { inputSite: Part.ref("input", "pivot"), outputSite: Part.ref("output", "pivot") },
    rig: { couplings: [law] },
  });
}

test("a closed cam returns its pointer on successive forward and reverse turns", () => {
  const rows = [
    { leader: 0, follower: 0 }, { leader: 90, follower: 60 },
    { leader: 270, follower: 60 }, { leader: 360, follower: 0 },
  ] as const;
  const law = Drive.cam(pair, rows);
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

test("the signed follower reaches either stop from an offset datum", () => {
  const law = Drive.follow(pair, -0.5, 15);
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

test("the brake releases at both ends of its free interval and holds a displaced pointer outside", () => {
  const brake = Drive.brake(pair, { least: 10, most: 20 });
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

test("a working stroke advances one signed tooth and the return leaves the pointer there", () => {
  for (const [spacing, pitch] of [
    [{ toward: "smaller", pitch: 30 }, -30],
    [{ toward: "greater", pitch: 45 }, 45],
  ] as const) {
    // The ratchet can run ahead. Its previous tooth is an independent coordinate.
    const law = Drive.step(pair, 60, spacing);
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

test("a ratchet refuses a nonpositive stroke or tooth spacing", () => {
  for (const [stroke, pitch, toward, field] of [
    [0, 10, "greater", "rows[1].leader"],
    [-10, 10, "greater", "rows[1].leader"],
    [10, 0, "greater", "oneWay.pitch"],
    [10, -15, "greater", "oneWay.pitch"],
    [10, -15, "smaller", "oneWay.pitch"],
  ] as const) {
    const law = Drive.step(pair, stroke, { toward, pitch });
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

test("the default catch opens as soon as the dial leaves zero", () => {
  const fixture = openPartFixture({ part: instrument(Drive.catchAtHome(pair), "independent") });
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

test("a catch rejects a release threshold below zero", () => {
  const fixture = openPartFixture({ part: instrument(Drive.catchAtHome(pair, -1), "independent") });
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

test("the pointer needs a prior release beyond the catch interval", () => {
  const catchLaw = Drive.catchAtHome(pair, 10);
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
  const pin = Drive.pin("parallel", "inputSite", end, { x: open, y: open, z: open });
  assert.deepEqual(pin, {
    type: "loop", id: "parallel", a: "inputSite", b: end, hold: { x: open, y: open, z: open },
  });
  return instrument(pin, "independent");
}

test("a pin holds two separate shafts parallel without drawing their centres together", () => {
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

test("a pin reports the missing end of its loop", () => {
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

test("a four-bar linkage keeps its moving pin closed throughout the swing", () => {
  const port = (x: number, z: number) => ({
    frame: { xyz: [x, 0, z], xyzw: [0, 0, 0, 1] }, accepts: "both",
  } as const);
  const link = (width: number, depth: number) => {
    const end = port(width / 2, depth / 2);
    return Part.leaf({
      element: {
        shape: { type: "box", width: width || 0.01, height: 0.01, depth: depth || 0.01 },
        material: "wood", weight: { type: "measured", kg: 0.1 },
      },
      ports: { base: port(-width / 2, -depth / 2), end },
      sites: { pin: { frame: end.frame, surface: { type: "point" } } },
    });
  };
  const arm = link(0, 0.1);
  const part = Part.assemble({
    base: "bed",
    uses: {
      bed: Part.use(Part.frame({ left: port(0, 0), right: port(0.2, 0) })),
      left: Part.use(arm), right: Part.use(arm), bar: Part.use(link(0.2, 0)),
    },
    joins: {
      dial: Part.hinge(Part.ref("bed", "left"), Part.ref("left", "base"), [-45, 45]),
      pointer: Part.hinge(Part.ref("bed", "right"), Part.ref("right", "base"), [-45, 45]),
      elbow: Part.hinge(Part.ref("left", "end"), Part.ref("bar", "base"), [-45, 45]),
    },
    controls: { dial: { joint: "dial" }, pointer: { joint: "pointer" }, elbow: { joint: "elbow" } },
    ports: { ear: Part.ref("right", "end"), eye: Part.ref("bar", "end") },
    sites: { earSite: Part.ref("right", "pin"), eyeSite: Part.ref("bar", "pin") },
    rig: { couplings: [Drive.pin("pivot", "earSite", "eyeSite", { turnY: { type: "open" } })] },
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
