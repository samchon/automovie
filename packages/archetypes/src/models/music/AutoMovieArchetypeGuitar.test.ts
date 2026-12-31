import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeGuitar } from "./AutoMovieArchetypeGuitar";

test("both stringings put every string stop on its line at the midpoint of each fret interval", (): void => {
  const { strings, frets, joint } = AutoMovieArchetypeGuitar.BUILD;
  const scale: number = AutoMovieArchetypeGuitar.BANDS.scale!.value;
  const nut: number = AutoMovieArchetypeGuitar.BANDS.nut!.value;
  const saddle: number = AutoMovieArchetypeGuitar.BANDS.saddle!.value;
  const guitarNeckReach: number = scale * (1 - AutoMovieGeometryMath.pow(2, -joint / 12));
  readObjects(
    {
      right: AutoMovieArchetypeGuitar.part({ handed: "right" }),
      left: AutoMovieArchetypeGuitar.part({ handed: "left" }),
    },
    ({ site }) => {
      for (const handed of ["right", "left"] as const) {
        for (let n = 1; n <= frets; ++n) {
          const fraction =
            1 -
            (AutoMovieGeometryMath.pow(2, -(n - 1) / 12) +
              AutoMovieGeometryMath.pow(2, -n / 12)) /
              2;
          const x = guitarNeckReach - fraction * scale;
          const span = (1 - fraction) * strings.span * nut + fraction * saddle;
          const [cx, , cz] = site(handed, `fret${n}`).at;
          assert.ok(Math.abs(cx - x) <= 1e-6);
          assert.ok(Math.abs(cz) <= 1e-12);
          for (let i = 1; i <= 6; ++i) {
            const [sx, , sz] = site(handed, `string${i}Fret${n}`).at;
            const share = (handed === "right" ? 1 : -1) * (0.5 - (i - 1) / 5);
            assert.ok(Math.abs(sx - cx) <= 1e-12);
            assert.ok(Math.abs(sz - share * span) <= 1e-6);
          }
        }
      }
    },
  );
});

test("the shaped neck reaches the nut and keeps the fret and peg frames", () => {
  const { joint } = AutoMovieArchetypeGuitar.BUILD;
  const scale: number = 0.35 / (1 - AutoMovieGeometryMath.pow(2, -joint / 12));
  const guitar = AutoMovieArchetypeGuitar.part({
    neckThickness: 0.026,
    head: 0.21,
    scale,
  });
  assertPartDualDetail({ guitar });
  assertPartDetail(guitar, {
    ports: ["base"],
    state: { string1Peg: 90, string6Peg: -180 },
    label: "Guitar",
  });
  const fixture = openPartFixture({ high: AutoMovieArchetypePart.use(guitar, { detail: "high" }) });
  try {
    const scene = requireArchetypeFixture(
      fixture.compiler.model.product(
        { type: "reference", target: "part-model", id: "high" },
        { type: "scene" },
      ),
    );
    const neck = scene.parts.find(
      ({ id, name }) =>
        name === "neck" || id === "neck" || id === "neck:neck" || id.startsWith('["neck:neck",'),
    );
    assert.ok(neck !== undefined && neck.geometry.type === "mesh");
    const values = Array.from(neck.geometry.mesh.positions).filter((_, i) => i % 3 === 1);
    assert.ok(Math.abs(Math.max(...values) - Math.min(...values) - 0.35) <= 1e-12);
  } finally {
    fixture.close();
  }
});
