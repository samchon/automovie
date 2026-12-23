import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeRefused } from "../../internal/test/archetypes/assertArchetypeRefused";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeKettlebell } from "./AutoMovieArchetypeKettlebell";

function prepare(seed: number) {
  const publication = requireArchetypeFixture(compiler.model.compile(
    AutoMovieArchetypeKettlebell.create({
      location: { file: "src/models/gym/AutoMovieArchetypeKettlebell.test.ts", line: 13, column: 5 },
      ...GYM_INPUTS.kettlebell,
    }, seed),
  ));
  const reader = requireArchetypeFixture(compiler.model.prepare(publication, { tables: ["extent"], sites: [] }));
  return { model: publication.model, reader };
}

const location = { file: "src/models/gym/AutoMovieArchetypeKettlebell.test.ts", line: 30, column: 18 };
/** An author's own cast bell: small, thick in the handle and light. */
const cast = {
  kind: "competition", diameter: 0.17, window: 0.09, height: 0.22, handleDiameter: 0.036, mass: 8, base: 0.09,
} as const;

describe("AutoMovieArchetypeKettlebell", (): void => {
  test("takes every size from the author and stands on a flat foot as wide as stated", (): void => {
    for (const params of [cast, { ...GYM_INPUTS.kettlebell, height: 0.28, handleDiameter: 0.032, mass: 16 }]) {
      const { model, reader, affordance } = prepareArchetype(AutoMovieArchetypeKettlebell.create({ location, ...params }));
      assertNear(archetypeExtent(reader, "y").low, 0, "floor");
      assertNear(archetypeExtent(reader, "y").high, params.height, "height");
      assertNear(archetypeExtent(reader, "x", ["body"]).size, params.diameter, "bell");
      assertNear(affordance("grip").aperture!, params.handleDiameter, "handle");
      assertNear(affordance("grip").length!, params.window, "window");
      assertNear(model.properties!.mass, params.mass, "mass");
      assertNear(archetypeExtent(reader, "x", ["foot"]).size, params.base, "foot");
      const foot = archetypeExtent(reader, "y", ["foot"]);
      assertNear(foot.low, 0, "the foot lies flat on the floor");
      const radius = params.diameter / 2;
      assertNear(foot.high, radius - Math.sqrt(radius ** 2 - (params.base / 2) ** 2), "up to where the bell is as wide");
    }
    const { base: _base, ...round } = cast;
    const { parts } = AutoMovieArchetypeKettlebell.create({ location, ...round });
    assert.ok(!parts.some(({ id }) => id === "foot"));
  });

  test("refuses horns beside the bell, a handle in it and a foot wider than it", (): void => {
    const create = (params: Partial<AutoMovieArchetypeKettlebell.IParams>) =>
      AutoMovieArchetypeKettlebell.create({ location, ...cast, ...params });
    assertArchetypeRefused(create({ window: 0.1 }), /Both horns must meet the body/);
    assertArchetypeRefused(create({ height: 0.18 }), /handle must clear the body/);
    assertArchetypeRefused(create({ base: 0.17 }), /foot narrower than the bell/);
  });

  test("rests the bell on the floor and grips the handle round its own thickness on its axis under the bell's height", (): void => {
    for (const seed of [0, 4]) {
      const bell = prepare(seed);
      const { height } = bell.model.dimensions;
      assert.ok(height !== undefined);
      assert.ok(Math.abs(archetypeExtent(bell.reader, "y", ["body"]).low) <= 1e-12, `${seed} on the floor`);
      const handle = archetypeExtent(bell.reader, "y", ["handle"]);
      assert.ok(Math.abs(handle.high - height) <= 1e-12, `${seed} the handle tops the height`);
      const grip = bell.model.affordances.find(({ id }) => id === "grip")!;
      assert.ok(Math.abs(grip.frame.translation.y - (handle.low + handle.high) / 2) <= 1e-12, `${seed} on the handle's axis`);
      assert.ok(Math.abs((grip.aperture ?? 0) - handle.size) <= 1e-12, `${seed} round the handle`);
    }
  });

  test("gives two hands a half of the bar each, side by side and inside the horns", (): void => {
    for (const seed of [0, 2]) {
      const { model } = prepare(seed);
      const site = (id: string) => model.affordances.find((candidate) => candidate.id === id)!;
      const whole = site("grip");
      const left = site("gripLeft");
      const right = site("gripRight");
      const window: number = whole.length ?? 0;
      assert.ok(window > 0, `${seed} the bar has a free span`);
      for (const half of [left, right]) {
        assert.ok(Math.abs((half.length ?? 0) - window / 2) <= 1e-12, `${seed} ${half.id} is a half`);
        assert.ok(Math.abs(half.frame.translation.y - whole.frame.translation.y) <= 1e-12, `${seed} ${half.id} on the bar`);
        assert.equal(half.aperture, whole.aperture);
      }
      assert.ok(Math.abs(left.frame.translation.x - window / 4) <= 1e-12, `${seed} the left half on +X`);
      assert.ok(Math.abs(right.frame.translation.x + window / 4) <= 1e-12, `${seed} the right half on -X`);
    }
  });

  test("offers each horn where it is bare, between the handle and the body", (): void => {
    for (const seed of [0, 2]) {
      const bell = prepare(seed);
      const handle = archetypeExtent(bell.reader, "y", ["handle"]);
      const radius: number = archetypeExtent(bell.reader, "y", ["body"]).size / 2;
      for (const [id, part] of [["hornLeft", "horn-left"], ["hornRight", "horn-right"]] as const) {
        const site = bell.model.affordances.find((candidate) => candidate.id === id)!;
        const horn = archetypeExtent(bell.reader, "x", [part]);
        const { x, y } = site.frame.translation;
        const half: number = (site.length ?? 0) / 2;
        assert.ok(half > 0, `${seed} ${id} has room`);
        assert.ok(Math.abs(x - (horn.low + horn.high) / 2) <= 1e-9, `${seed} ${id} on the horn's axis`);
        assert.ok(Math.abs(y + half - handle.low) <= 1e-9, `${seed} ${id} starts under the handle`);
        const surface: number = radius + Math.sqrt(radius ** 2 - x ** 2);
        assert.ok(Math.abs(y - half - surface) <= 1e-9, `${seed} ${id} ends on the body`);
      }
    }
  });

  test("stands the horns outside the hand's window, from the handle down to the bell's middle", (): void => {
    for (const seed of [1, 3]) {
      const bell = prepare(seed);
      const window: number = bell.model.affordances.find(({ id }) => id === "grip")!.length ?? 0;
      const body = archetypeExtent(bell.reader, "y", ["body"]);
      for (const [horn, side] of [["horn-left", 1], ["horn-right", -1]] as const) {
        const x = archetypeExtent(bell.reader, "x", [horn]);
        const inner: number = side > 0 ? x.low : -x.high;
        assert.ok(Math.abs(inner - window / 2) <= 1e-12, `${seed} ${horn} beside the window`);
        assert.ok(Math.abs(archetypeExtent(bell.reader, "y", [horn]).low - (body.low + body.high) / 2) <= 1e-12, `${seed} ${horn} down to the bell's middle`);
      }
    }
  });
});
