import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { SPORT_INPUTS } from "../../../executable/cases/internal/SPORT_INPUTS";
import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import assert from "node:assert/strict";

import type { IAutoMovieVector3 } from "@automovie/interface";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeRefused } from "../../../internal/test/archetypes/assertArchetypeRefused";
import { AutoMovieArchetypeShuttlecock } from "./AutoMovieArchetypeShuttlecock";

const LOCATION = { file: "src/models/sport/ball/AutoMovieArchetypeShuttlecock.test.ts", line: 1, column: 1 } as const;

function declare(params: Partial<AutoMovieArchetypeShuttlecock.IParams>, seed: number) {
  return AutoMovieArchetypeShuttlecock.create({ ...SPORT_INPUTS.shuttlecock, ...params, location: LOCATION }, seed);
}

function mean(points: readonly IAutoMovieVector3[]): IAutoMovieVector3 {
  return AutoMovieGeometryVector3.scale(
    points.reduce(
      (sum, point) => AutoMovieGeometryVector3.add(sum, point),
      AutoMovieGeometryVector3.create(0, 0, 0),
    ),
    1 / points.length,
  );
}

test("sets sixteen feathers, each a quill with a vane, on a cork standing on the origin at its drawn size", (): void => {
  // BWF Laws of Badminton, Law 2.2: 16 feathers fixed in the base.
  for (const seed of [1, 2, 3]) {
    const shuttle = requireArchetypeFixture(compiler.model.compile(declare({}, seed)));
    const reader = requireArchetypeFixture(compiler.model.prepare(shuttle, { tables: ["extent", "solids"], sites: [] }));
    const { solids } = requireArchetypeFixture(reader.read({ type: "solids", state: {} }));
    for (const name of ["quill", "vane"])
      assert.equal(solids.filter(({ id }) => id.startsWith(`${name}-`)).length, 16, `seed ${seed} ${name}`);
    const cork = shuttle.model.parts.filter(({ name }) => name === "cork").map(({ id }) => id);
    const { corkDiameter, corkHeight } = shuttle.model.dimensions;
    const y = archetypeExtent(reader, "y", cork);
    assert.ok(Math.abs(y.low) <= 1e-12, `seed ${seed}`);
    assert.ok(Math.abs(y.size - corkHeight!) <= 1e-12, `seed ${seed}`);
    assert.ok(Math.abs(archetypeExtent(reader, "x", cork).size - corkDiameter!) <= 1e-12, `seed ${seed}`);
  }
});

test("lays each feather its drawn length from the base's top to its tip, the tips on the skirt's circle", (): void => {
  for (const [seed, params] of [
    [1, {}], [2, {}],
    [3, { corkHeight: 0.022, quillCircle: 0.0205, seatDepth: 0.004, vaneLength: 0.045 }],
  ] as const) {
    const shuttle = requireArchetypeFixture(compiler.model.compile(declare(params, seed)));
    const reader = requireArchetypeFixture(compiler.model.prepare(shuttle, { tables: ["extent", "solids"], sites: [] }));
    const { corkHeight, featherLength, seatDepth, skirtDiameter, vaneLength } = shuttle.model.dimensions;
    for (const shape of requireArchetypeFixture(reader.read({ type: "solids", state: {} })).solids) {
      const quill: boolean = shape.id.startsWith("quill-");
      if (!quill && !shape.id.startsWith("vane-")) continue;
      assert.equal(shape.kind, "hull", shape.id);
      if (shape.kind !== "hull") continue;
      const points: IAutoMovieVector3[] = shape.points.map((point) =>
        AutoMovieGeometryVector3.add(
          shape.transform.position,
          AutoMovieGeometryQuaternion.rotateVector(shape.transform.rotation, point),
        ),
      );
      const y = archetypeExtent(reader, "y", [shape.id]);
      const middle: number = (y.low + y.high) / 2;
      const root = mean(points.filter((point) => point.y < middle));
      const tip = mean(points.filter((point) => point.y >= middle));
      const length: number = AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.subtract(tip, root));
      const label: string = `seed ${seed} ${shape.id}`;
      if (quill) {
        assert.ok(Math.abs(y.low - (corkHeight! - seatDepth!)) <= 1e-9, `${label} seat`);
        // The share of the quill's line above the cork's top.
        const above: number = (y.high - corkHeight!) / (y.high - y.low);
        assert.ok(Math.abs(length * above - featherLength!) <= 1e-9, `${label} length`);
      } else assert.ok(Math.abs(length - vaneLength!) <= 1e-9, `${label} length`);
      assert.ok(
        Math.abs(Math.hypot(tip.x, tip.z) - skirtDiameter! / 2) <= 1e-9,
        `${label} tip circle`,
      );
    }
  }
});

test("divides the mass between the cork and the skirt", (): void => {
  for (const [params, skirt] of [[{ mass: 0.005 }, 0.002], [{ mass: 0.005, skirtMass: 0.0018 }, 0.0018]] as const) {
    const { model } = requireArchetypeFixture(compiler.model.compile(declare(params, 1)));
    const weigh = (names: readonly string[]): number =>
      model.parts.filter(({ id }) => names.some((name) => id.startsWith(name)))
        .reduce((sum, { id }) => sum + (model.masses[id] ?? 0), 0);
    assert.ok(Math.abs(weigh(["quill-", "vane-"]) - skirt) <= 1e-12);
    assert.ok(Math.abs(model.properties!.mass - 0.005) <= 1e-12);
  }
});

test("refuses a cork, quills and vanes that do not fit each other", (): void => {
  for (const [params, reason] of [
    [{ corkDiameter: 0.026, corkHeight: 0.012 }, /at least as tall as its round nose/],
    [{ corkDiameter: 0.026, quillCircle: 0.025 }, /quills stand within the cork's top/],
    [{ corkHeight: 0.02, seatDepth: 0.021 }, /quills end inside the cork/],
    [{ featherLength: 0.064, vaneLength: 0.065 }, /barbs begin above the cork/],
    [{ mass: 0.005, skirtMass: 0.006 }, /weighs no more than the whole shuttlecock/],
    // Sixteen quills of this width stand through each other on so small a circle.
    [{ quillCircle: 0.012 }, /quill-\d+ .*quill-\d+ at rest/],
  ] as const) assertArchetypeRefused(declare(params, 1), reason);
});

test("points the grip and the strike face down through the cork, which leads in flight", (): void => {
  const shuttle = requireArchetypeFixture(compiler.model.compile(declare({ corkHeight: 0.022 }, 1)));
  for (const [id, height] of [["grip", shuttle.model.dimensions.corkDiameter! / 2], ["strike", 0]] as const) {
    const { frame } = shuttle.model.affordances.find((site) => site.id === id)!;
    assert.ok(Math.abs(AutoMovieGeometryTransform.axis(frame, "y").y + 1) <= 1e-12, `${id} faces down`);
    assert.ok(Math.abs(frame.translation.y - height) <= 1e-12, `${id} height`);
  }
  const reader = requireArchetypeFixture(compiler.model.prepare(shuttle, { tables: ["extent"], sites: [] }));
  const cork = shuttle.model.parts.filter(({ name }) => name === "cork").map(({ id }) => id);
  const across: number = archetypeExtent(reader, "x", cork).size;
  assert.ok(Math.abs(shuttle.model.affordances.find((site) => site.id === "grip")!.aperture! - across) <= 1e-12);
});
