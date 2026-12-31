import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { playOpening } from "../../../internal/test/archetypes/playOpening";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeGate } from "./AutoMovieArchetypeGate";

const tripod = {
  kind: "turnstile", sizes: "specimen", passage: 0.6, width: 0.24, height: 1.05, length: 0.8,
  barrier: 0.88, reach: 0.46, arm: 0.036, mass: 72,
  build: { hub: { reach: 0.07, radius: 0.05, turn: 360 } },
  colors: { cabinet: "#304050", metal: "#d0d4d8" },
} as const;

const wings = {
  kind: "speedGate", sizes: "specimen", passage: 0.8, width: 0.22, height: 1.1, length: 1.2,
  barrier: 0.95, wing: 0.024, mass: 165,
  build: { wing: { foot: 0.18, post: 0.035, gap: 0.012, swing: 80 } },
  colors: { cabinet: "#253545", metal: "#c0c4c8", wing: "#99ccff" },
} as const;

test("gate wings require their hinge mounts through the plural leaf assembly", () => {
  const part = AutoMovieArchetypeGate.part(wings);
  for (const name of ["leftWing", "rightWing"] as const) {
    const use = part.uses[name];
    assert.ok(use, name);
    assert.deepEqual(use.slot?.demand, { mount: `joint/${name}` }, name);
    const join = part.joins[name];
    if (join === undefined || join.type !== "hinge") assert.fail(name);
    assert.deepEqual(join.from, { use: "cabinets", name: `joint/${name}` }, name);
    assert.deepEqual(join.to, { use: name, name: `joint/${name}` }, name);
  }
});

test("places both gate mechanisms at the measured cabinet face", () => {
  for (const params of [tripod, wings]) {
    const gate = prepareArchetype(AutoMovieArchetypeGate.create({ ...params, id: "entry" }, 9));
    assert.equal(gate.model.id, "entry");
    const top = gate.site("top");
    assertTriple([top.x, top.y, top.z], [-(params.passage + params.width) / 2, params.height, 0], "top");
    assertNear(gate.affordance("top").depth!, params.length, "cabinet depth");
    assertNear(gate.affordance("passage").width!, params.passage, "lane width");
    assertNear(Object.values(gate.model.masses).reduce((sum, kg) => sum + kg, 0), params.mass, "gate mass");
    for (const color of Object.values(params.colors))
      assert.ok(gate.model.materials.some(({ baseColor }) => baseColor.hex === color), color);
    if (params.kind === "turnstile") {
      const head = gate.site("barrierArm");
      assertTriple([head.x, head.y, head.z], [-0.23, 0.88, 0], "inclined hub");
      assertNear(archetypeExtent(gate.reader, "x", ["hub-head"]).size, 0.1, "hub diameter");
      const diagonal = 0.05 * Math.SQRT2;
      assertNear(archetypeExtent(gate.reader, "x", ["hub"]).low, -0.3 - diagonal, "rim behind cabinet face");
      assertNear(archetypeExtent(gate.reader, "y", ["hub"]).high, 0.95 + diagonal, "rim below cabinet top");
      assertNear(archetypeExtent(gate.reader, "x", ["arm"]).size, 0.46 - 0.07, "arm from hub to tip");
      assertNear(gate.affordance("armBar").aperture!, 0.036, "arm diameter");
      assertNear(gate.affordance("barrierArm").travel!, 360, "turn");
      const arm = gate.site("armBar");
      const radius = arm.x - head.x;
      assert.ok(radius > 0);
      for (const [angle, sign] of [[120, 1], [240, -1]] as const) {
        const at = gate.site("armBar", { barrierArm: [angle] });
        assertTriple([at.x, at.y, at.z], [
          head.x + radius / 4, head.y - 3 * radius / 4, sign * radius * Math.sqrt(3 / 8),
        ], "arm around the inclined shaft");
      }
    } else {
      for (const name of ["left", "right"]) {
        const leaf = ["wing-" + name];
        assertNear(archetypeExtent(gate.reader, "z", leaf).size, 0.024, "wing thickness");
        assertNear(archetypeExtent(gate.reader, "y", leaf).low, 0.18, "floor clearance");
        assertNear(archetypeExtent(gate.reader, "y", leaf).high, 0.95, "barrier height");
        assertNear(archetypeExtent(gate.reader, "x", leaf).size, 0.4 - 0.0175 - 0.006, "wing span");
      }
    }
  }
});

for (const target of ["model", "part-model"] as const) {
  test.each([
    [0, 0, 120, 0], [120, 0, 240, 120], [240, 0, 360, 240],
    [0, 1, 120, 120], [120, 1, 240, 240], [240, 1, 360, 360], [120, 1, 0, 120],
  ] as const)("turns the " + target + " tripod from %i with release %i towards %i", (start, release, goal, stop) => {
    const fixture = openPartFixture({ turn: AutoMovieArchetypeGate.part(tripod) });
    try {
      const model = AutoMovieArchetypeGate.create(tripod, 9);
      const rig = target === "model"
        ? { type: "reference", target, id: model.id } as const
        : { type: "reference", target, id: "turn" } as const;
      if (target === "model") requireArchetypeFixture(fixture.compiler.add(model));
      const row = (angle: number, reader: number) =>
        [{ of: "barrierArm", value: angle }, { of: "release", value: reader }];
      const rows = [row(start, 0), row(start, release), row(goal, release)];
      const { read, errors, message, met } = playOpening(fixture.compiler, rig, rows, "tripod");
      assert.equal(met, goal === stop, message);
      assertNear(read("release", 2), release, "reader");
      for (const second of [0.5, 1, 1.5, 2]) {
        const at = read("barrierArm", second);
        if (second <= 1 || stop === start) assert.ok(Math.abs(at - start) <= 0.1, message + " " + at);
        else if (second === 2) assert.ok(Math.abs(at - stop) <= 0.1, message + " " + at);
        else assert.ok(at > start && at < stop, message);
      }
      assert.deepEqual(errors.map(({ kind }) => kind), goal === stop ? [] : ["missed"], message);
      if (!met) assert.match(errors[0]!.reason, /barrierArm/);
    } finally {
      fixture.close();
    }
  });

  test.each([0, 1])("plays the two " + target + " wings with release %i", (release) => {
    const fixture = openPartFixture({ pair: AutoMovieArchetypeGate.part(wings) });
    try {
      const model = AutoMovieArchetypeGate.create(wings, 9);
      const rig = target === "model"
        ? { type: "reference", target, id: model.id } as const
        : { type: "reference", target, id: "pair" } as const;
      if (target === "model") requireArchetypeFixture(fixture.compiler.add(model));
      const row = (angle: number, reader: number) => [
        { of: "leftWing", value: angle }, { of: "rightWing", value: -angle }, { of: "release", value: reader },
      ];
      const rows = [row(0, 0), row(0, release), row(80, release)];
      const { read, errors, message, met } = playOpening(fixture.compiler, rig, rows, "wings");
      assert.equal(met, release === 1, message);
      for (const [side, sign] of [["leftWing", 1], ["rightWing", -1]] as const) {
        assert.ok(Math.abs(read(side, 1)) <= 0.1, message);
        assert.ok(Math.abs(read(side, 2) - sign * 80 * release) <= 0.1, message);
        const middle = sign * read(side, 1.5);
        assert.ok(release ? middle > 0 && middle < 80 : Math.abs(middle) <= 0.1, message);
      }
      // One keyed statement reports its worst miss and both binding catches.
      assert.deepEqual(errors.map(({ kind }) => kind), release ? [] : ["missed"], message);
      if (!release) {
        assert.match(errors[0]!.reason, /leftWingCatch/);
        assert.match(errors[0]!.reason, /rightWingCatch/);
      }
    } finally {
      fixture.close();
    }
  });
}
