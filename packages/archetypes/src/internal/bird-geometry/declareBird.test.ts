import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { requireDrawnFaults } from "../../executable/cases/internal/requireDrawnFaults";
import { AutoMovieArchetypeBird as Bird } from "../../models/animals/wildlife/AutoMovieArchetypeBird";
import { measureArchetypeJoin } from "../test/archetypes/measureArchetypeJoin";
import { prepareArchetype } from "../test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../test/archetypes/requireArchetypeFixture";

for (const [length, span, seed] of [[0.3, 0.67, 13], [0.36, 0.5, 29]] as const)
  for (const detail of ["low", "high"] as const)
    test(`the ${detail} wing at ${span} m folds against its arm and clears the body`, () => {
      const { publication, reader } = prepareArchetype(Bird.create({ length, span, detail }, seed), {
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
    const result = archetypeFamilyCompiler.model.compile(Bird.create({
      length: 0.3, span: 0.67, detail, build: { humerus: 0.01, ulna: 0.01 },
    }, 13));
    const findings = requireDrawnFaults(result);
    assert.ok(findings.some(({ reason }) => /fold/i.test(reason)), JSON.stringify(findings));
    assert.ok(!findings.some(({ path }) => /^\$\.(parts|drawings)\[/.test(path)));
    const spread = archetypeFamilyCompiler.model.compile(Bird.create({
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
