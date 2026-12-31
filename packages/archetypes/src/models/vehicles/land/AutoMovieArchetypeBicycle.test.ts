import type { IAutoMovieModelPart } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeBicycle } from "./AutoMovieArchetypeBicycle";

/** Full widths of the saddle in metres by their place along it, rear first. */
function measureSaddle(parts: readonly IAutoMovieModelPart[]): [z: number, width: number][] {
  const saddle = parts.find(({ id }) => /(^|[:\-])saddle$/.test(id))!;
  assert.ok(saddle !== undefined, "missing saddle");
  assert.equal(saddle.geometry.type, "mesh");
  const { positions } = saddle.geometry.mesh;
  const tz: number = saddle.transform?.translation.z ?? 0;
  const sections = new Map<number, number>();
  for (let i = 0; i < positions.length; i += 3) {
    const z: number = Math.round((positions[i + 2]! + tz) * 1e6) / 1e6;
    sections.set(z, Math.max(sections.get(z) ?? 0, 2 * Math.abs(positions[i]!)));
  }
  return [...sections].sort(([a], [b]) => a - b);
}

test("the saddle holds its stated width, then tapers to its nose without reversing", (): void => {
  const [saddleLength, saddleWidth, wide, nose] = [0.32, 0.2, 0.8, 0.7] as const;
  const part = AutoMovieArchetypeBicycle.part({
    saddleWidth,
    saddleLength,
    stem: 0.105,
    build: { saddle: { wide, nose, thick: 0.05 } },
  });
  assertPartDetail(part, {
    ports: ["seat", "leftGrip", "leftPedal"],
    state: { steering: 35, crank: 270 },
    label: "bicycle-saddle",
  });
  const fixture = openPartFixture({ low: { part, detail: "low" } });
  try {
    const appearance = requireArchetypeFixture(fixture.compiler.parts.appearance("low"));
    const sections = measureSaddle(appearance.parts);
    assert.ok(Math.abs(sections.at(-1)![0] - sections[0]![0] - saddleLength) <= 1e-5);
    let previous: number = saddleWidth;
    for (const [, width] of sections) {
      assert.ok(width <= previous + 1e-5 && width >= saddleWidth * nose - 1e-5);
      previous = width;
    }
    assert.ok(Math.abs(sections[0]![1] - saddleWidth) <= 1e-5);
    assert.ok(Math.abs(sections.at(-1)![1] - saddleWidth * nose) <= 1e-5);
  } finally {
    fixture.close();
  }
});

test("the seat stays fixed at its top front through steering locks and crank turns", (): void => {
  const part = AutoMovieArchetypeBicycle.part({
    saddleWidth: 0.18,
    saddleLength: 0.24,
    stem: 0.105,
    build: { saddle: { thick: 0.04, wide: 0.48, nose: 0.9 } },
  });
  assertPartDetail(part, {
    ports: ["seat", "leftGrip", "leftPedal"],
    state: { steering: -70, crank: 90 },
    label: "bicycle-lock-left",
  });
  assertPartDetail(part, {
    ports: ["seat", "leftGrip", "leftPedal"],
    state: { steering: 70, crank: 180 },
    label: "bicycle-lock-right",
  });
  readPart(part, (bicycle) => {
    bicycle.shifts("seat", { steering: -70, crank: 90 }, [0, 0, 0]);
    bicycle.shifts("seat", { steering: 70, crank: 180 }, [0, 0, 0]);
  });
});

test("a saddle may taper from its rear edge on or keep its width to the nose", (): void => {
  const saddleWidth = 0.16;
  for (const [wide, nose] of [[0, 0.35], [1, 1]] as const) {
    const fixture = openPartFixture({
      low: {
        part: AutoMovieArchetypeBicycle.part({
          saddleWidth,
          stem: 0.105,
          build: { saddle: { ...AutoMovieArchetypeBicycle.BUILD.saddle, wide, nose } },
        }),
        detail: "low",
      },
    });
    try {
      const sections = measureSaddle(
        requireArchetypeFixture(fixture.compiler.parts.appearance("low")).parts,
      );
      assert.ok(Math.abs(sections[0]![1] - saddleWidth) <= 1e-5, `rear at ${wide}`);
      assert.ok(Math.abs(sections.at(-1)![1] - saddleWidth * nose) <= 1e-5, `nose at ${wide}`);
    } finally {
      fixture.close();
    }
  }
});
