import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeBird } from "../../models/animals/wildlife/AutoMovieArchetypeBird";
import { requireDrawnFaults } from "./internal/requireDrawnFaults";
import { requireStatedFaults } from "./internal/requireStatedFaults";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

const SIDES = ["left", "right"] as const;
const MID = {
  length: 0.33,
  span: 0.585,
  mass: 0.3225,
} as const;

function buildMid() {
  const publication = requireArchetypeFixture(
    compiler.model.compile(AutoMovieArchetypeBird.create(MID)),
  );
  const { model } = publication;
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, {
      tables: ["pose", "extent", "direction", "distance", "gap"],
      sites: model.affordances.map(({ id }) => id),
    }),
  );
  return { publication, model, reader };
}

describe("a pigeon", (): void => {
  test("reports a length, a span and a mass of nothing together", (): void => {
    const result = compiler.model.compile(
      AutoMovieArchetypeBird.create({
        length: 0,
        span: 0,
        mass: 0,
      }),
    );
    const faults = requireStatedFaults(result);
    const fields = faults
      .map(({ segments }) => segments[segments.length - 1])
      .sort();
    assert.deepEqual(fields, ["length", "mass", "span"]);
  });

  test("swings each shoulder 90 degrees each way and sweeps each wrist up to 90", (): void => {
    const { reader } = buildMid();
    for (const side of SIDES)
      for (const [joint, inside, outside] of [
        [`${side}Shoulder`, [-90, 90], [-91, 91]],
        [`${side}Wrist`, [0, 90], [-1, 91]],
      ] as const) {
        for (const travel of inside)
          assert.ok(
            reader.read({ type: "pose", state: { [joint]: [travel] } }).success,
            `${joint} at ${travel}`,
          );
        for (const travel of outside)
          requireDrawnFaults(
            reader.read({ type: "pose", state: { [joint]: [travel] } }),
            `${joint} at ${travel}`,
          );
      }
  });

  test("lays the arm wing on Johnston's 45.4 mm humerus and 54.9 mm ulna at the band's middle", (): void => {
    const { model } = buildMid();
    const site = (id: AutoMovieArchetypeBird.Affordance) =>
      model.affordances.find((contact) => contact.id === id)!;
    for (const side of SIDES) {
      const shoulder = site(`${side}Shoulder`).frame.translation;
      const wrist = site(`${side}Wrist`).frame.translation;
      assert.ok(
        Math.abs(Math.abs(wrist.x - shoulder.x) - (0.0454 + 0.0549)) <= 1e-12,
        side,
      );
    }
  });

  test("lays each hand wing under its arm wing and turns the wrist about the wings' normal", (): void => {
    const { reader } = buildMid();
    for (const side of SIDES) {
      const gap = requireArchetypeFixture(reader.read({
        type: "gap", state: {}, from: [`${side}-arm-wing`], to: [`${side}-hand-wing`],
      }));
      assert.equal(gap.metres, 0);
      assert.ok(
        archetypeExtent(reader, "y", [`${side}-hand-wing`]).high <=
          archetypeExtent(reader, "y", [`${side}-arm-wing`]).low + 1e-12,
        `${side} hand wing under the arm wing`,
      );
      const normal = requireArchetypeFixture(
        reader.read({
          type: "direction",
          state: {},
          from: { site: `${side}Wrist`, axis: "y" },
        }),
      ).unit;
      assert.ok(Math.abs(Math.abs(normal.y) - 1) <= 1e-12, `${side} wrist axis`);
    }
  });

  test("raises each wing on a positive shoulder travel and sweeps each hand back on a positive wrist travel", (): void => {
    const { model, reader } = buildMid();
    const restY = (id: string): number =>
      model.affordances.find((contact) => contact.id === id)!.frame
        .translation.y;
    for (const side of SIDES) {
      const raised = requireArchetypeFixture(
        reader.read({ type: "pose", state: { [`${side}Shoulder`]: [40] } }),
      );
      const wristY = raised.affordances.find(
        ({ id }) => id === `${side}Wrist`,
      )!.frame.translation.y;
      assert.ok(wristY > restY(`${side}Wrist`) + 0.05, `${side} wrist rises`);
      const along = requireArchetypeFixture(
        reader.read({
          type: "direction",
          state: { [`${side}Wrist`]: [60] },
          from: { site: `${side}Wrist`, axis: "x" },
        }),
      ).unit;
      assert.ok(along.z < -0.8, `${side} hand sweeps back: ${along.z}`);
    }
  });

  test("reaches with legs of Johnston's bones and stands their soles on the floor", (): void => {
    const { publication, reader } = buildMid();
    const rig = requireArchetypeFixture(compiler.model.product(publication, { type: "statedRig" }))!;
    assert.deepEqual(rig.ends!.map(({ id, from, site }) => [id, from, site]),
      SIDES.map((side) => [`${side}Foot`, "root", `${side}Sole`]));
    for (const side of SIDES) {
      const sole = rig.sites!.find(({ id }) => id === `${side}Sole`)!;
      const chain = [`${side}Knee`, `${side}Hock`, `${side}Foot`];
      assert.equal(sole.on.id, chain[2]);
      assert.equal(reader.joints.find(({ id }) => id === chain[0])!.parent, null);
      for (const [step, length] of [0.0581, 0.0317].entries()) {
        // Ball joints have no working affordance. Their rest translations
        // locate each pivot in the preceding bone's frame.
        const joint = reader.joints.find(({ id }) => id === chain[step + 1])!;
        assert.equal(joint.parent, chain[step]);
        const { x, y, z } = joint.rest.translation;
        const span: number = Math.hypot(x, y, z);
        assert.ok(
          Math.abs(span - length) < 1e-12,
          `${side} bone ${step}: ${span}`,
        );
      }
      assert.ok(Math.abs(archetypeExtent(reader, "y", [`${side}-toes`]).low) < 1e-12);
    }
  });
});
