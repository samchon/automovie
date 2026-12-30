import type { IAutoMovieModelReader } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { assertArchetypeDetail } from "../../../internal/test/archetypes/assertArchetypeDetail";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { playOpening } from "../../../internal/test/archetypes/playOpening";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeDoor } from "./AutoMovieArchetypeDoor";

for (const params of [
  {
    kind: "hinged", hinge: "right", hardware: "lever", width: 0.81, swing: 100, latchTurn: 60,
    deadbolt: { rise: 0.08, cylinderDiameter: 0.022, cylinderProjection: 0.008, thumbturnLength: 0.045, turn: 90 },
  },
  { kind: "sliding", hinge: "left", width: 1.2 },
  { kind: "sliding", hinge: "right", width: 1.2 },
] as const)
  test(`high detail follows a ${params.kind} leaf through its travel` +
    (params.kind === "sliding" && params.hinge === "right" ? " to the right" : ""), () => {
    const create = AutoMovieArchetypeDoor.create;
    const low = create({ ...params, detail: "low" }, 31);
    const high = create({ ...params, detail: "high" }, 31);
    assert.deepEqual(create(params, 31), low);
    const { model, affordance } = prepareArchetype(high);
    const joint = params.kind === "hinged" ? "hinge" : "slide";
    const travel = affordance(joint).travel!;
    const states: IAutoMovieModelReader.IState[] = [];
    for (const fraction of [0.5, 1]) {
      if (params.kind === "hinged") {
        states.push({ deadboltThumbturn: [fraction * params.deadbolt.turn] });
        states.push({ latch: [fraction * params.latchTurn] });
        states.push({ latch: [params.latchTurn], hinge: [fraction * travel] });
      } else states.push({ slide: [fraction * travel] });
    }
    const { drawn } = assertArchetypeDetail(low, high, states);
    const jambs = params.kind === "hinged"
      ? ["jamb-left", "jamb-right"]
      : [`jamb-${params.hinge}`, "jamb-pocket-front", "jamb-pocket-back"];
    assert.deepEqual([...drawn].filter((id) => id.startsWith("jamb-")).sort(), jambs.sort());
    for (const id of ["head", "leaf"]) assert.ok(drawn.has(id), id);
    const hardware = params.kind === "hinged"
      ? ["deadbolt-rose", "deadbolt-cylinder", "pull-stem", "push-stem"]
      : ["pull-bar", "push-bar"];
    for (const id of hardware) assert.ok(drawn.has(id), id);
    const leaf = model.parts.find(({ id }) => id === "leaf")!;
    assert.ok(leaf.geometry.type === "mesh");
    const p = leaf.geometry.mesh.positions;
    const depth = model.dimensions.thickness!;
    const levels = new Set<number>();
    for (let i = 2; i < p.length; i += 3) levels.add(Math.round(100 * p[i]! / depth));
    // The raised field is below each stile and above the bottom of the recess.
    for (const z of [24, 44, 50]) assert.ok(levels.has(z) && levels.has(-z));
    let span = 0;
    let height = 0;
    for (let i = 0; i < p.length; i += 3) {
      span = Math.max(span, 2 * p[i]!);
      height = Math.max(height, 2 * p[i + 1]!);
    }
    assert.ok(Math.abs(span - params.width) <= 1e-12);
    assert.ok(Math.abs(height - model.dimensions.height!) <= 1e-12);
  });

test("holds each finished leaf by the push that opens it at the hand", () => {
  const size = { width: 1, height: 2.2, thickness: 0.05, backset: 0.08, force: 30, mass: 42 } as const;
  const catalogue = { hardwareHeight: 1, latchTurn: 45 } as const;
  for (const hinge of ["left", "right"] as const)
    for (const [params, joint, friction] of [
      // 1 m less 0.08 m and half of a 0.12 m arm leaves 0.86 m to the pin.
      [{ kind: "hinged", hinge, hardware: "lever", ...catalogue, grip: 0.12, projection: 0.06 }, "hinge", 25.8],
      [{ kind: "hinged", hinge, hardware: "knob", ...catalogue, grip: 0.055, projection: 0.065 }, "hinge", 27.6],
      [{ kind: "hinged", hinge, hardware: "plate" }, "hinge", 27.6],
      [{ kind: "sliding", hinge, hardwareHeight: 1 }, "slide", 30],
    ] as const) {
      const { publication } = prepareArchetype(AutoMovieArchetypeDoor.create({ ...params, ...size }, 3));
      const rig = requireArchetypeFixture(archetypeFamilyCompiler.model.product(publication, { type: "statedRig" }));
      const rows = rig?.coordinates ?? [];
      assert.deepEqual(rows.map(({ coordinate }) => coordinate.of), [joint]);
      assertNear(rows[0]!.friction!, friction, `${hinge} ${joint}`);
    }
});

for (const [target, hinge] of [
  ["model", "right"], ["part-model", "right"], ["model", "left"], ["part-model", "left"],
] as const)
  test.each([
    ["latched", 0, 0, false],
    ["last latch contact", 48, 0, false],
    ["bolted", 60, 90, false],
    ["first deadbolt contact", 60, 18, false],
    ["past both catches", 49, 17, true],
    ["fully released", 60, 0, true],
  ] as const)(`plays a %s door through the ${target} rig on the ${hinge} jamb`, (label, latch, thumbturn, released) => {
    const params = {
      kind: "hinged", hinge, hardware: "lever", latchTurn: 60, swing: 90,
      deadbolt: { rise: 0.15, cylinderDiameter: 0.032, cylinderProjection: 0.012, thumbturnLength: 0.045, turn: 90 },
    } as const;
    const fixture = openPartFixture({ leaf: AutoMovieArchetypeDoor.part(params) });
    try {
      const { compiler } = fixture;
      const model = AutoMovieArchetypeDoor.create(params, 17);
      const rig = target === "model"
        ? { type: "reference", target, id: model.id } as const
        : { type: "reference", target, id: "leaf" } as const;
      if (target === "model") requireArchetypeFixture(compiler.add(model));
      const values = (hinge: number, lever: number, bolt: number) => [
        { of: "hinge", value: hinge },
        { of: "latch", value: lever },
        { of: "deadboltThumbturn", value: bolt },
      ];
      // Begin locked. Work the spindle and thumbturn before asking the leaf to swing.
      const rows = [values(0, 0, 90), values(0, latch, thumbturn), values(60, latch, thumbturn)];
      // Once ajar, returning the lever by hand must not catch the leaf in mid-swing.
      if (released) rows.push(values(90, 0, 0));
      const { read, errors, message, met } = playOpening(compiler, rig, rows, label);
      assert.equal(met, released, message);
      for (const second of [1, 2]) {
        assert.ok(Math.abs(read("latch", second) - latch) <= 0.1, message);
        assert.ok(Math.abs(read("deadboltThumbturn", second) - thumbturn) <= 0.1, message);
      }
      const end = read("hinge", 2);
      for (const second of [0.25, 0.5, 0.75, 1])
        assert.ok(Math.abs(read("hinge", second)) <= 0.1, message);
      for (const second of [1.25, 1.5, 1.75]) {
        const angle = read("hinge", second);
        assert.ok(released ? angle > 0 && angle < 60 : Math.abs(angle) <= 0.1, message);
      }
      if (released) {
        assert.ok(Math.abs(read("hinge", 3) - 90) <= 0.1, message);
        assert.ok(Math.abs(read("latch", 3)) <= 0.1, message);
        assert.ok(Math.abs(read("deadboltThumbturn", 3)) <= 0.1, message);
      }
      assert.ok(Math.abs(end - (released ? 60 : 0)) <= 0.1, message + " hinge " + end);
      assert.deepEqual(errors.map(({ kind }) => kind), released ? [] : ["missed"], message);
      if (!released) assert.match(errors[0]!.reason, /hinge/);
    } finally {
      fixture.close();
    }
  });
