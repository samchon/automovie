import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { readObjects } from "../../internal/test/parts/readObjects";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeEscalator } from "./AutoMovieArchetypeEscalator";

test("Escalator truss, landings, rails and run channel composes a reusable assembly with public capabilities", () => {
  const assembly = AutoMovieArchetypeEscalator.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base], "base use exists");
  for (const port of ["base", "lowerLanding", "upperLanding", "leftHandrail", "rightHandrail"] as const) assert.ok(assembly.ports?.[port], "missing port " + port);
  for (const site of ["lowerLanding", "upperLanding", "leftHandrail", "rightHandrail", "lowerCurve", "inclineFoot", "inclineHead", "upperCurve"] as const) assert.ok(assembly.sites?.[site], "missing site " + site);
  for (const control of ["run"] as const) assert.ok(assembly.controls?.[control], "missing control " + control);
});

test("Escalator truss, landings, rails and run channel preserves symbolic measures, faulty values and mirrored uses", () => {
  const symbolic = AutoMovieArchetypeEscalator.part({ rise: { dimension: "rise" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"rise"'), "symbolic measure reaches declaration");
  const faulty = AutoMovieArchetypeEscalator.part({ rise: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"), "invalid authored value is not repaired");
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypeEscalator.part(), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});

test("Escalator way follows the run direction between authored anchors", () => {
  const up = AutoMovieArchetypeEscalator.way({ lower: ["lobby"], upper: ["mezzanine"], runs: "up", height: 2.3 });
  assert.equal(up.id, "steps");
  assert.deepEqual(up.from, ["lobby"]);
  assert.deepEqual(up.to, ["mezzanine"]);
  assert.deepEqual(up.points, ["lowerLanding", "lowerCurve", "inclineFoot", "inclineHead", "upperCurve", "upperLanding"]);
  assert.equal(up.direction, "from-to");
  assert.equal(up.height, 2.3);
  const down = AutoMovieArchetypeEscalator.way({ id: "down", lower: ["lobby"], upper: ["mezzanine"], runs: "down" });
  assert.equal(down.id, "down");
  assert.equal(down.direction, "to-from");
  assert.equal(down.height, undefined);
  const faulty = AutoMovieArchetypeEscalator.way({ lower: ["a"], upper: ["b"], runs: "up", height: -1 });
  assert.equal(faulty.height, -1, "invalid height is not repaired");
});

test("Escalator declares its run channel and uses half railDiameter for rails and grips", () => {
  const assembly = AutoMovieArchetypeEscalator.part({ railDiameter: 0.1 });
  assert.deepEqual(assembly.rig?.channels, [{ id: "run", unit: "m", range: null, rest: 0 }]);
  const truss = assembly.uses.truss?.part;
  assert.ok(truss && truss.type === "frame");
  const leftGrip = truss.sites?.leftHandrail?.surface;
  const rightGrip = truss.sites?.rightHandrail?.surface;
  assert.ok(leftGrip && leftGrip.type === "span");
  assert.ok(rightGrip && rightGrip.type === "span");
  assert.deepEqual(leftGrip.radius, { operator: "*", left: 0.5, right: 0.1 });
  assert.deepEqual(rightGrip.radius, { operator: "*", left: 0.5, right: 0.1 });
  assert.ok(JSON.stringify(assembly.uses.leftRail?.part).includes('{"operator":"*","left":0.5,"right":0.1}'));
});

test("Escalator exposes EN 115-1 transition choices in rated mode and custom transition laws", () => {
  const rated = AutoMovieArchetypeEscalator.part({ rise: 6, incline: 35, speed: 0.5 });
  assert.ok(rated.draw?.choices && "incline" in rated.draw.choices);
  assert.ok(rated.draw?.laws && "tangentRise" in rated.draw.laws);
  const custom = AutoMovieArchetypeEscalator.part({
    rise: 4,
    incline: 32,
    transition: { level: 3, lowerRadius: 0.9, upperRadius: 1.2 },
  });
  assert.equal(custom.draw?.choices, undefined);
  assert.equal(custom.draw?.fixed?.level, 3);
  assert.equal(custom.draw?.fixed?.lowerRadius, 0.9);
  assert.equal(custom.draw?.fixed?.upperRadius, 1.2);
});

test("all seven supports follow the run with tangent bisectors at both bends", () => {
  const escalator = AutoMovieArchetypeEscalator.part({ rise: 4, width: 1, incline: 30, speed: 0.5 });
  const prepared = prepareArchetype(escalator);
  for (const id of AutoMovieArchetypeEscalator.GROUNDS) {
    const surface = prepared.affordance(id).surface;
    assert.ok(surface?.type === "patch", id);
    const xs = surface.outline.map((point) => point.x);
    const zs = surface.outline.map((point) => point.z);
    assert.ok(Math.abs(Math.max(...xs) - Math.min(...xs) - 1) < 1e-9, id);
    if (id.endsWith("Bend"))
      assert.ok(Math.abs(Math.max(...zs) - Math.min(...zs) - 2 * Math.sin(Math.PI / 12)) < 1e-9, id);
  }
  readObjects({ escalator }, ({ site }) => {
    for (const name of ["lowerLanding", "lowerRun", "lowerBend", "incline", "upperBend", "upperRun", "upperLanding"])
      assert.ok(site("escalator", name).out[1] > 0, name);
    for (const [before, bend, after] of [
      ["lowerCurve", "lowerBend", "inclineFoot"],
      ["inclineHead", "upperBend", "upperCurve"],
    ] as const) {
      const a = site("escalator", before).at;
      const b = site("escalator", after).at;
      const { at, out } = site("escalator", bend);
      for (const axis of [0, 1, 2] as const)
        assert.ok(Math.abs(at[axis] - (a[axis] + b[axis]) / 2) < 1e-9, bend);
      assert.ok(Math.abs(out[1] - Math.cos(Math.PI / 12)) < 1e-9);
      assert.ok(Math.abs(out[2] + Math.sin(Math.PI / 12)) < 1e-9);
      assert.ok(Math.abs(Math.hypot(b[1] - a[1], b[2] - a[2]) - 2 * Math.sin(Math.PI / 12)) < 1e-9);
    }
  });
});
