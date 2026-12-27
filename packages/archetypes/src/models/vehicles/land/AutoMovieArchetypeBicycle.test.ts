import type { IAutoMovieModelPart, IAutoMovieModelReader } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { BICYCLE_INPUTS } from "../../../executable/cases/internal/BICYCLE_INPUTS";
import { measureArchetypeJoin } from "../../../internal/test/archetypes/measureArchetypeJoin";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeBicycle } from "./AutoMovieArchetypeBicycle";

/** Full widths of the drawn saddle in metres by their place along it, rear first. */
function measureSaddle(parts: readonly IAutoMovieModelPart[]): [z: number, width: number][] {
  const shape = parts.find(({ id }) => id === "saddle")!.geometry;
  assert.ok(shape.type === "mesh");
  const { positions } = shape.mesh;
  const sections = new Map<number, number>();
  for (let i = 0; i < positions.length; i += 3) {
    const z = positions[i + 2]!;
    sections.set(z, Math.max(sections.get(z) ?? 0, 2 * Math.abs(positions[i]!)));
  }
  return [...sections].sort(([a], [b]) => a - b);
}

test("the saddle holds its stated width, then tapers to its nose without reversing", () => {
  const [saddleLength, saddleWidth, wide, nose] = [0.32, 0.2, 0.8, 0.7] as const;
  const model = (detail: "low" | "high") => prepareArchetype(AutoMovieArchetypeBicycle.create({
    ...BICYCLE_INPUTS, saddleWidth, saddleLength, stem: 0.105, build: { saddle: { wide, nose, thick: 0.05 } }, detail,
  }, 7), { tables: ["pose", "solids"] });
  const high = model("high");
  const low = model("low");
  const state = { steering: [35], crank: [270] };
  assert.deepEqual(high.reader.read({ type: "solids", state }), low.reader.read({ type: "solids", state }));
  assert.deepEqual(high.site("seat", state), low.site("seat", {}));
  const sections = measureSaddle(high.model.parts);
  assert.ok(Math.abs(sections.at(-1)![0] - sections[0]![0] - saddleLength) <= 1e-12);
  let previous: number = saddleWidth;
  let full = 0;
  let tapered = 0;
  for (const [z, width] of sections) {
    const label = JSON.stringify({ z, width, previous });
    if (z <= (wide - 0.5) * saddleLength) {
      assert.ok(Math.abs(width - saddleWidth) <= 1e-12, label);
      ++full;
    } else ++tapered;
    assert.ok(width <= previous + 1e-12 && width >= saddleWidth * nose - 1e-12, label);
    previous = width;
  }
  assert.ok(full > 0 && tapered > 1);
  assert.ok(Math.abs(previous - saddleWidth * nose) <= 1e-12);
});

test("the seat post meets the underside through both steering locks with no undeclared insertion", () => {
  const missed: string[] = [];
  for (const detail of ["low", "high"] as const) {
    const model = prepareArchetype(AutoMovieArchetypeBicycle.create({
      ...BICYCLE_INPUTS, saddleWidth: 0.18, saddleLength: 0.24, stem: 0.105,
      build: { saddle: { thick: 0.04, wide: 0.48, nose: 0.9 } }, detail,
    }, 23), { tables: ["pose", "mesh"] });
    const contact = measureArchetypeJoin(model.publication);
    const states: readonly IAutoMovieModelReader.IState[] =
      [{}, { steering: [-70], crank: [90] }, { steering: [70], crank: [180] }];
    for (const state of states) {
      const [pose, seat, post] = model.reader.batch([
        { type: "pose", state },
        { type: "mesh", part: "saddle", state },
        { type: "mesh", part: "seat-post", state },
      ]);
      const placed = requireArchetypeFixture(pose);
      const join = contact(placed, "seat-post", "saddle");
      const topOfPost = Math.max(...Array.from(requireArchetypeFixture(post).mesh.positions).filter((_, i) => i % 3 === 1));
      const points = Array.from(requireArchetypeFixture(seat).mesh.positions);
      const heights = points.filter((_, i) => i % 3 === 1);
      const under = Math.min(...heights);
      const front = Math.max(...points.filter((_, i) => i % 3 === 2));
      const origin = placed.affordances.find(({ id }) => id === "seat")!.frame.translation;
      assert.ok(Math.abs(origin.y - Math.max(...heights)) <= 1e-12);
      assert.ok(Math.abs(origin.z - front) <= 1e-12);
      const depth = topOfPost - under;
      if (join.gap > 1e-12 || Math.abs(depth) > 1e-12 || join.inside || join.otherInside)
        missed.push(JSON.stringify({ state, detail, depth, join }));
    }
  }
  assert.deepEqual(missed, []);
});

test("a saddle may taper from its rear edge on or keep its width to the nose", () => {
  const saddleWidth = 0.16;
  for (const [wide, nose] of [[0, 0.35], [1, 1]] as const) {
    const sections = measureSaddle(prepareArchetype(AutoMovieArchetypeBicycle.create({
      ...BICYCLE_INPUTS, saddleWidth, stem: 0.105, detail: "high",
      build: { saddle: { ...AutoMovieArchetypeBicycle.BUILD.saddle, wide, nose } },
    }, 7)).model.parts);
    assert.ok(Math.abs(sections[0]![1] - saddleWidth) <= 1e-12, `rear at ${wide}`);
    assert.ok(Math.abs(sections.at(-1)![1] - saddleWidth * nose) <= 1e-12, `nose at ${wide}`);
  }
});
