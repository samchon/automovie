import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { requireDrawnFaults } from "../../executable/cases/internal/requireDrawnFaults";
import { AutoMovieArchetypeBird } from "../../models/animals/wildlife/AutoMovieArchetypeBird";
import { assertJointContact } from "../test/archetypes/assertJointContact";
import { measureArchetypeJoin } from "../test/archetypes/measureArchetypeJoin";
import { prepareArchetype } from "../test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../test/archetypes/requireArchetypeFixture";

for (const detail of ["low", "high"] as const)
  test(`moving joins keep the ${detail} primaries clear through the wrist sweep`, () => {
    for (const [length, span] of [[0.3, 0.67], [0.36, 0.5]] as const) {
      const { reader } = prepareArchetype(AutoMovieArchetypeBird.create({ length, span, detail }, 13), {
        tables: ["solids", "sweep"],
      });
      const { solids } = requireArchetypeFixture(reader.read({
        type: "solids", state: {}, parts: ["trunk", "breast", "rump", "tail"],
      }));
      assert.ok(solids.length >= 4);
      for (const stroke of [-90, 0, 90]) {
        const shoulders = { leftShoulder: [stroke], rightShoulder: [stroke] };
        const result = reader.read({
          type: "sweep", obstacles: solids,
          start: { ...shoulders, leftWrist: [0], rightWrist: [0] },
          end: { ...shoulders, leftWrist: [90], rightWrist: [90] },
        });
        const sweep = requireArchetypeFixture(result);
        assert.deepEqual(result.warnings ?? [], []);
        assert.equal(sweep.part, null, `${span} m at ${stroke}: ${sweep.part} at ${sweep.phase}`);
      }
    }
  });

for (const detail of ["low", "high"] as const)
  for (const [length, span, seed, build] of [
    [0.3, 0.67, 13, {}], [0.36, 0.5, 29, {}], [0.33, 0.647, 37, { stroke: 81, tuck: 83 }],
  ] as const)
    test(`moving joins keep the ${detail} wrist at ${span} m on the shared face throughout the fold`, () => {
      const { reader, site } = prepareArchetype(AutoMovieArchetypeBird.create({ length, span, detail, build }, seed), {
        tables: ["pose", "mesh", "direction"],
      });
      for (const side of ["left", "right"] as const) {
        const wrist = `${side}Wrist` as const;
        const arm = `${side}-arm-wing`;
        const hand = `${side}-hand-wing`;
        assert.equal(reader.joints.find(({ id }) => id === wrist)?.parent, `${side}Shoulder`);
        const { unit } = requireArchetypeFixture(reader.read({
          type: "direction", state: {}, from: { site: wrist, axis: "y" },
        }));
        // Folding about this normal preserves both half-spaces. Raising the
        // shoulder carries the entire join together.
        assert.ok(Math.abs(unit.x) < 1e-10 && Math.abs(unit.z) < 1e-10);
        const heights = (part: string) => requireArchetypeFixture(reader.read({
          type: "mesh", part, state: {},
        })).mesh.positions.filter((_, i) => i % 3 === 1);
        const y = Math.min(...heights(arm));
        assert.ok(Math.abs(y - Math.max(...heights(hand))) < 1e-10);
        assertJointContact(reader, wrist, { ...site(wrist), y }, arm, hand);
      }
    });

for (const [length, span, seed] of [[0.3, 0.67, 13], [0.36, 0.5, 29]] as const)
  for (const detail of ["low", "high"] as const)
    test(`the ${detail} wing at ${span} m folds against its arm and clears the body`, () => {
      const { publication, reader } = prepareArchetype(AutoMovieArchetypeBird.create({ length, span, detail }, seed), {
        tables: ["pose", "gap", "mesh", "direction"],
      });
      const measure = measureArchetypeJoin(publication);
      for (const [stroke, fold] of [
        [0, 0], [0, 15], [0, 30], [0, 45], [0, 60], [0, 75], [0, 90],
        [-90, 90], [-45, 90], [45, 90], [90, 90],
      ] as const) {
        const state = {
          leftShoulder: [stroke], rightShoulder: [stroke], leftWrist: [fold], rightWrist: [fold],
        };
        const pose = requireArchetypeFixture(reader.read({ type: "pose", state }));
        for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
          const arm = `${side}-arm-wing`;
          const hand = `${side}-hand-wing`;
          const where = `${side}, stroke ${stroke}, fold ${fold}`;
          const contact = measure(pose, arm, hand);
          assert.ok(contact.gap <= 1e-10, `${where}: wrist gap ${contact.gap}`);
          // A flat overlap can count as a surface crossing. Prove the two
          // solids lie on opposite sides of the same moving contact plane.
          const { unit } = requireArchetypeFixture(reader.read({
            type: "direction", state, from: { site: `${side}Wrist`, axis: "y" },
          }));
          const project = (part: string): number[] => {
            const { positions: p } = requireArchetypeFixture(reader.read({ type: "mesh", state, part })).mesh;
            const heights: number[] = [];
            for (let i: number = 0; i < p.length; i += 3)
              heights.push(sign * (unit.x * p[i]! + unit.y * p[i + 1]! + unit.z * p[i + 2]!));
            return heights;
          };
          assert.ok(Math.abs(Math.min(...project(arm)) - Math.max(...project(hand))) < 1e-10, where);
          const body = ["trunk", "breast", "rump", "tail"];
          const gap = requireArchetypeFixture(reader.read({
            type: "gap", state, from: [hand], to: body,
          }));
          assert.ok(gap.metres > 0, `${where}: physical overlap`);
          for (const part of body) {
            const distance = measure(pose, hand, part);
            assert.ok(distance.gap > 0, `${where}: ${part}`);
            assert.equal(distance.relation, "apart", `${where}: ${part}`);
          }
        }
      }
    });

for (const detail of ["low", "high"] as const)
  test(`the ${detail} short arm still draws a hand and reports the designed full fold clearance`, () => {
    const result = archetypeFamilyCompiler.model.compile(AutoMovieArchetypeBird.create({
      length: 0.3, span: 0.67, detail, build: { humerus: 0.01, ulna: 0.01 },
    }, 13));
    const findings = requireDrawnFaults(result);
    assert.ok(findings.some(({ reason }) => /fold/i.test(reason)), JSON.stringify(findings));
    assert.ok(!findings.some(({ path }) => /^\$\.(parts|drawings)\[/.test(path)));
    const spread = archetypeFamilyCompiler.model.compile(AutoMovieArchetypeBird.create({
      length: 0.3, span: 0.67, detail, build: { humerus: 0.01, ulna: 0.01, tuck: 0 },
    }, 13));
    assert.ok(spread.value);
    const messages = [...(spread.warnings ?? []), ...(spread.success ? [] : spread.errors)];
    assert.ok(!messages.some(({ reason }) => /fold/i.test(reason)));
    for (const side of ["left", "right"]) {
      const hand = result.value!.model.parts.find(({ id }) => id === `${side}-hand-wing`);
      assert.ok(hand);
      assert.equal(hand.geometry.type, "mesh");
    }
  });
