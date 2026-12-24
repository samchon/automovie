import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeSphericalBall } from "./AutoMovieArchetypeSphericalBall";

test("rests every kind on the ground with its top at its diameter", (): void => {
  for (const kind of AutoMovieArchetypeSphericalBall.KINDS)
    for (const seed of [1, 2, 3]) {
      const ball = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeSphericalBall.create({ location: { file: "src/models/sport/equipment/AutoMovieArchetypeSphericalBall.test.ts", line: 12, column: 108 }, grip: "two-hand", kind }, seed)));
      const reader = requireArchetypeFixture(compiler.model.prepare(ball, { tables: ["extent"], sites: [] }));
      assert.ok(ball.model.properties && ball.model.properties.mass > 0, kind);
      const height = archetypeExtent(reader, "y");
      const label: string = `${kind}@${seed}`;
      assert.ok(Math.abs(height.low) <= 1e-9, label);
      assert.ok(
        Math.abs(ball.model.affordances.find(({ id }) => id === "top")!.frame.translation.y - height.high) <= 1e-9,
        label,
      );
      assert.ok(Math.abs(height.size - ball.model.dimensions.diameter!) <= 1e-9, label);
    }
});

test("rebounds each ball dropped from its rule's height into its rule's rebound band", (): void => {
  // FIBA Official Basketball Rules 2.4: dropped 1.8 m, 1.035 to 1.085 m back;
  // ITF Rules of Tennis Appendix I: 254 cm, 135 to 147 cm back; FIFA Quality
  // Programme: 2 m, 1.35 to 1.65 m back; ITTF T3: 305 mm, 240 to 265 mm back.
  // A ball leaving the floor at e times its impact speed rises e^2 of its drop.
  const rules = [
    ["basketball", 1.8, 1.035, 1.085],
    ["tennis", 2.54, 1.35, 1.47],
    ["football", 2, 1.35, 1.65],
    ["tableTennis", 0.305, 0.24, 0.265],
  ] as const;
  for (const [kind, drop, low, high] of rules)
    for (const seed of [1, 2, 3]) {
      const restitution: number | null = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeSphericalBall.create({ location: { file: "src/models/sport/equipment/AutoMovieArchetypeSphericalBall.test.ts", line: 39, column: 130 }, grip: "two-hand", kind }, seed))).model.restitution;
      assert.ok(restitution !== null, kind);
      const rebound: number = restitution * restitution * drop;
      assert.ok(
        rebound >= low && rebound <= high,
        `${kind}@${seed} rebounds ${rebound} m, outside ${low} to ${high} m`,
      );
    }
});

test("carries an authored restitution and rolling resistance for a staged grounder, and none unread", (): void => {
  const baseball = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeSphericalBall.create({ location: { file: "src/models/sport/equipment/AutoMovieArchetypeSphericalBall.test.ts", line: 50, column: 108 }, grip: "two-hand",
      kind: "baseball",
      restitution: 0.4,
      rolling: 0.03,
    }, 1)));
  assert.equal(baseball.model.restitution, 0.4);
  assert.equal(baseball.model.contact?.rolling, 0.03);
  assert.equal(
    requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeSphericalBall.create({ location: { file: "src/models/sport/equipment/AutoMovieArchetypeSphericalBall.test.ts", line: 58, column: 93 }, grip: "two-hand", kind: "baseball" }, 1))).model.restitution,
    null,
  );
});

const location = { file: "src/models/sport/equipment/AutoMovieArchetypeSphericalBall.test.ts", line: 66, column: 7 };

test("draws the rebound within its rule, takes a stated one and leaves it out beside a restitution", (): void => {
  const football = (params: Partial<AutoMovieArchetypeSphericalBall.IParams>, seed: number = 1) =>
    requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeSphericalBall.create({
      location, grip: "two-hand", kind: "football", ...params,
    }, seed))).model;
  const drawn: readonly number[] = [1, 2, 3].map((seed) => football({}, seed).dimensions.rebound!);
  assert.ok(new Set(drawn).size > 1, "every seed came back as high");
  assert.ok(Math.abs(football({ rebound: 1.5 }).restitution! - Math.sqrt(1.5 / 2)) <= 1e-12);
  const own = football({ restitution: 0.5 });
  assert.equal(own.restitution, 0.5);
  assert.equal(own.dimensions.rebound, undefined);
  // A softly pumped training ball comes back lower than the rule's.
  assert.ok(Math.abs(football({ sizes: "specimen", diameter: 0.22, mass: 0.43, rebound: 0.8 }).restitution! - Math.sqrt(0.8 / 2)) <= 1e-12);
});

test("turns by its stated wall, between a thin shell and a solid ball", (): void => {
  const turning = (params: Partial<AutoMovieArchetypeSphericalBall.IParams>): number => {
    const { model } = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeSphericalBall.create({
      location, grip: "power", kind: "tennis", diameter: 0.067, mass: 0.058, ...params,
    }, 1)));
    return model.properties!.inertia.xx / (model.properties!.mass * 0.0335 * 0.0335);
  };
  assert.ok(Math.abs(turning({}) - 2 / 3) <= 1e-9);
  // A shell's moment is two fifths of the fifth powers' difference over the cubes'.
  const inner: number = 0.0335 - 0.0065;
  const shell: number = (0.4 * (0.0335 ** 5 - inner ** 5)) / (0.0335 ** 3 - inner ** 3) / 0.0335 ** 2;
  assert.ok(Math.abs(turning({ wall: 0.0065 }) - shell) <= 1e-9);
  assert.ok(shell > 0.4 && shell < 2 / 3);
});
