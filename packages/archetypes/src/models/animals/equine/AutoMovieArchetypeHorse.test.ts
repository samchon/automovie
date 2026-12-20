import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieVector3 } from "@automovie/interface";

import { spanArchetypeParts } from "../../../executable/cases/internal/spanArchetypeParts";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeHorse } from "./AutoMovieArchetypeHorse";

describe("AutoMovieArchetypeHorse", (): void => {
  test("lays each saddled stirrup's tread surface over its own iron's tread, edge to edge", (): void => {
    for (const seed of [0, 3]) {
      const horse = requireArchetypeFixture(AutoMovieArchetypeHorse.create({ tack: "saddle" }, seed));
      for (const [site, part] of [
        ["leftStirrup", "stirrup-left"],
        ["rightStirrup", "stirrup-right"],
      ] as const) {
        const label: string = `${site}@${seed}`;
        assert.equal(horse.affordance(site).materialPart, part, `${label} material part`);
        for (const [from, to, name] of [
          [[0.5, 0], [0.5, 1], "depth"],
          [[0, 0.5], [1, 0.5], "width"],
        ] as const) {
          const a: IAutoMovieVector3 = horse.site(site, ...from).translation;
          const b: IAutoMovieVector3 = horse.site(site, ...to).translation;
          const reach: number = AutoMovieGeometryVector3.distance(a, b);
          assert.ok(reach > 0, `${label} ${name}`);
          const along: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.subtract(b, a), 1 / reach);
          const [low, high] = spanArchetypeParts(horse, [part], along);
          const [start, end] = [AutoMovieGeometryVector3.dot(a, along), AutoMovieGeometryVector3.dot(b, along)];
          assert.ok(Math.abs(start - low) <= 1e-9, `${label} ${name} starts at the tread's edge: ${start}, ${low}`);
          assert.ok(Math.abs(end - high) <= 1e-9, `${label} ${name} ends at the tread's edge: ${end}, ${high}`);
        }
      }
    }
  });

  test("refuses each authored dimension its band refuses, naming every one", (): void => {
    const refused = AutoMovieArchetypeHorse.create({ withersHeight: 0, stirrupDrop: 0, tempo: 10 });
    assert.ok(!refused.success);
    assert.deepEqual(
      [...new Set(refused.errors.map(({ axis }) => axis))].sort(),
      ["stirrupDrop", "tempo", "withersHeight"],
    );
  });
});
