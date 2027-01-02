import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { nameInput } from "../../internal/test/part-changes/nameInput";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeSketch } from "../../primitives/shapes/AutoMovieArchetypeSketch";
import { AutoMovieArchetypeExerciseBall } from "./AutoMovieArchetypeExerciseBall";
import { AutoMovieArchetypePullUpBar } from "./AutoMovieArchetypePullUpBar";
import { AutoMovieArchetypeRhythmicBall } from "./AutoMovieArchetypeRhythmicBall";
import { AutoMovieArchetypeUnevenBars } from "./AutoMovieArchetypeUnevenBars";

function leaf(assembly: IAutoMoviePartAssembly, name: string) {
  const part = assembly.uses[name]?.part;
  assert.ok(part && "type" in part && part.type === "leaf", name);
  return part;
}

test("each authored gym guy size activates the set and reaches the four anchors", () => {
  const parts = {
    span: AutoMovieArchetypePullUpBar.part({ guySpan: 3 }),
    depth: AutoMovieArchetypePullUpBar.part({ guyDepth: 2 }),
    cable: AutoMovieArchetypePullUpBar.part({ guyDiameter: 0.008 }),
    pair: AutoMovieArchetypePullUpBar.part({ guySpan: 5, guyDepth: 3 }),
  };
  const fixture = openPartFixture(parts);
  try {
    for (const [id, span, depth, radius] of [
      ["span", 3, 4, 0.005], ["depth", 5.5, 2, 0.005],
      ["cable", 5.5, 4, 0.004], ["pair", 5, 3, 0.005],
    ] as const) {
      const { min, max } = fixture.extent(id);
      for (const sign of [-1, 1]) {
        const edge = sign > 0 ? max : min;
        assert.ok(Math.abs(edge.x - sign * span / 2) <= radius + 1e-9, id);
        assert.ok(Math.abs(edge.z - sign * depth / 2) <= radius + 1e-9, id);
      }
      for (const hand of ["left", "right"])
        for (const side of ["Front", "Rear"]) {
          const { shape } = leaf(parts[id], `frame/${hand}${side}Guy`).element;
          assert.ok(shape.type === "strut");
          const actual = typeof shape.radius === "number"
            ? shape.radius
            : typeof shape.radius === "object" && "operator" in shape.radius && shape.radius.operator === "*"
              && typeof shape.radius.left === "number" && typeof shape.radius.right === "number"
              ? shape.radius.left * shape.radius.right
              : Number.NaN;
          assert.ok(Math.abs(actual - radius) <= 1e-12, id);
        }
    }
  } finally {
    fixture.close();
  }
});

test("an impossible diagonal stays a symbolic constraint until compilation", () => {
  const bars = (value: number) => nameInput(
    (diagonal) => AutoMovieArchetypeUnevenBars.part({ lowHeight: 1, highHeight: 2, diagonal, diameter: 0.04 }),
    "m",
    value,
  );
  const compiler = new AutoMovieCompiler();
  try {
    const { errors } = readPartProducts(compiler, bars(0.1));
    assert.ok(errors.some(({ reason }) => reason.includes("perpendicular offset exceeds the distance")),
      JSON.stringify(errors));
    // With the diameter included, a 1.25 m diagonal over a 1 m rise gives a 0.75 m run.
    const recovered = readPartProducts(compiler, bars(1.21));
    assert.deepEqual(recovered.errors, []);
    const low = recovered.sites?.find(({ id }) => id === "lowBar");
    const high = recovered.sites?.find(({ id }) => id === "highBar");
    assert.ok(low && high);
    assert.ok(Math.abs(high.frame.translation.z - low.frame.translation.z - 0.75) < 1e-9);
  } finally {
    compiler.close();
  }
});

test("a span defers the full bend to the compiler even for a zero limit", () => {
  const compiler = new AutoMovieCompiler();
  try {
    for (const sag of [0, 0.04]) {
      const bar = AutoMovieArchetypePullUpBar.part({ sag });
      assert.deepEqual(bar.bends, [{ part: "barMiddle/bar", by: "barSag", form: "cubic" }]);
      assert.equal(bar.joins.barLeft1Bend, undefined);
      const slide = bar.joins.barSag;
      assert.ok(slide?.type === "slide");
      assert.deepEqual(slide.range, [0, sag]);
      const bent = readPartProducts(compiler, bar, { barSag: sag });
      assert.deepEqual(bent.errors, []);
      assert.equal(bent.couplings?.length, 8);
    }
    const impossible = readPartProducts(compiler, AutoMovieArchetypePullUpBar.part({ sag: 1 }));
    assert.ok(impossible.errors.some(({ reason }) => reason.includes("geometric limit")),
      JSON.stringify(impossible.errors));
  } finally {
    compiler.close();
  }
});

const drawing = AutoMovieArchetypeSketch.revolve([
  { x: 0, y: -0.08 }, { x: 0.08, y: 0 }, { x: 0, y: 0.08 },
]);

test("a rhythmic ball keeps its supplied surface", () => {
  assert.deepEqual(leaf(AutoMovieArchetypeRhythmicBall.part({ drawing }), "ball/ball").drawing, drawing);
});

test("a squeezed exercise ball keeps an explicit drawing and the squeeze", () => {
  const squeeze = {
    type: "squeeze", area: 0.05, readings: [{ load: 600, depth: 0.08 }],
    greatest: 0.2, source: "seated deflection",
  } as const;
  const ball = leaf(AutoMovieArchetypeExerciseBall.part({ drawing, squeeze }), "ball/ball");
  assert.deepEqual(ball.yields, squeeze);
  assert.deepEqual(ball.drawing, drawing);
  assert.equal(leaf(AutoMovieArchetypeExerciseBall.part({ squeeze }), "ball/ball").drawing, undefined);
});
