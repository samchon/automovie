import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeSaloonDoor } from "./AutoMovieArchetypeSaloonDoor";

test("saloon doors require hinge mounts through the plural leaf assembly", () => {
  const part = AutoMovieArchetypeSaloonDoor.part({
    size: "32in", gap: 0.4, mass: 10,
    build: { spring: { stiffness: 12, damping: 2.5, friction: 0.02 } },
  });
  for (const name of ["leftLeaf", "rightLeaf"] as const) {
    const use = part.uses[name];
    assert.ok(use, name);
    assert.deepEqual(use.slot?.demand, { mount: `joint/${name}` }, name);
    const join = part.joins[name];
    if (join === undefined || join.type !== "hinge") assert.fail(name);
    assert.deepEqual(join.from, { use: "install", name: `joint/${name}` }, name);
    assert.deepEqual(join.to, { use: name, name: `joint/${name}` }, name);
  }
});

for (const [title, left, right] of [
  ["returns both saloon leaves after release from opposite sides of the opening", 55, -40],
  ["returns both saloon leaves after release with reversed deflections", -38, 62],
] as const)
  test(title, () => {
    const params = {
      size: "32in", gap: 0.4, mass: 10,
      build: { spring: { stiffness: 12, damping: 2.5, friction: 0.02 } },
    } as const;
    const fixture = openPartFixture({ pair: AutoMovieArchetypeSaloonDoor.part(params) });
    try {
      const { compiler } = fixture;
      const model = AutoMovieArchetypeSaloonDoor.create({ ...params, id: "doors" }, 17);
      requireArchetypeFixture(compiler.add(model));
      for (const rig of [
        { type: "reference", target: "model", id: model.id },
        { type: "reference", target: "part-model", id: "pair" },
      ] as const) {
        const stated = requireArchetypeFixture(compiler.model.product(rig, { type: "statedRig" }));
        const springs = stated?.loose?.find((group) => group.type === "joints" && group.id.endsWith("leaves"));
        assert.ok(springs?.type === "joints");
        const values = [{ of: "leftLeaf", value: left }, { of: "rightLeaf", value: right }];
        const motion = requireArchetypeFixture(compiler.staging.motion({ staging: {
          type: "staging", id: "release-" + rig.id, end: { type: "instant", id: "end" },
          tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
          gravity: { x: 0, y: -9.80665, z: 0 }, clearance: null,
          bodies: [{
            id: "door", rig, fixed: true, simulates: [springs.id],
            start: {
              in: { type: "world" }, values,
              place: { position: { x: 1, y: 0, z: 2 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            },
          }],
          statements: [{ type: "instant", id: "end", at: { type: "second", second: 3 } }],
        } }));
        const body = motion.bodies[0]!;
        for (const { of, value } of values) {
          const joint = springs.joints.find((id) => id.endsWith(of));
          assert.ok(joint);
          const index = body.rig.coordinates.findIndex((axis) => axis.of === joint);
          assert.ok(index >= 0);
          const curve = motion.curves[body.coordinates[index]!];
          assert.ok(curve, `${rig.id} ${of} stays at ${body.still[index]} degrees`);
          assert.equal(curve.kind, "scalar");
          const angle = (second: number): number => {
            assert.ok(second >= curve.times[0]! && second < curve.times[curve.times.length - 1]!);
            const sample = new Float64Array(1);
            AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, "right", sample);
            return sample[0]!;
          };
          assertNear(angle(0), value, "angle at release");
          assert.ok(angle(0.15) / value > 0 && angle(0.15) / value < 0.9, "moves towards the jamb plane");
          assert.ok(Math.abs(angle(2.9)) < 0.5, `${of} ends at ${angle(2.9)} degrees`);
        }
      }
    } finally {
      fixture.close();
    }
  });

test("swings both finished saloon leaves to either stop and centres each spring", () => {
  const inch = AutoMovieArchetypeUnits.INCH;
  const spring = { stiffness: 11, damping: 2.5, friction: 0.15 };
  for (const [size, inches] of [["30in", 30], ["32in", 32], ["36in", 36]] as const) {
    const params = {
      size, mass: 12, gap: 0.4,
      build: { swing: 80, jamb: 0.012, meeting: 0.018, spring },
    };
    const plain = prepareArchetype(AutoMovieArchetypeSaloonDoor.create(params, 17));
    const doors = prepareArchetype(AutoMovieArchetypeSaloonDoor.create({ ...params, detail: "high" }, 17));
    const rig = requireArchetypeFixture(
      archetypeFamilyCompiler.model.product(doors.publication, { type: "statedRig" }),
    );
    const outer = inches * inch / 2 - 0.012;
    const width = outer - 0.009;
    const half = 0.375 * inch;
    const arm = width / 2 - half;
    assertNear(doors.affordance("passage").width!, inches * inch, "catalogue opening");
    for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
      const leaf = `${side}Leaf` as const;
      const push = `${side}Push` as const;
      const id = "leaf-" + side;
      const part = doors.model.parts.find((p) => p.id === id);
      const base = plain.model.parts.find((p) => p.id === id);
      assert.ok(part && base);
      assert.notDeepEqual(part.geometry, base.geometry);
      assertNear(doors.affordance(push).width!, width, "clearances at jamb and meeting");
      assertNear(doors.site(push).x, sign * (outer - width / 2), "closed leaf centre");
      const axis = doors.reader.joints.find((joint) => joint.id === leaf)?.axes[0];
      const row = rig?.coordinates?.find(({ coordinate }) => coordinate.of === leaf);
      assert.ok(axis && row);
      assert.equal(row.stiffness, spring.stiffness);
      assert.equal(row.damping, spring.damping);
      assert.equal(row.friction, spring.friction);
      const rest = row.rest ?? axis.home ?? 0;
      assert.equal(rest, 0);
      assert.deepEqual(doors.site(push, { [leaf]: [rest] }), doors.site(push));
      assert.deepEqual(axis.range, [-80, 80]);
      for (const angle of [-80, 80]) {
        const at = doors.site(push, { [leaf]: [angle] });
        const radians = Math.PI * angle / 180;
        assertNear(at.x, sign * (outer - half - arm * Math.cos(radians) + half * Math.sin(radians)), "push x");
        assertNear(at.z, arm * Math.sin(radians) + half * Math.cos(radians), "push z");
        assertNear(at.y, 0.4 + 20 * inch, "push height");
      }
    }
  }
});
