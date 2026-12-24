import { SMALL_CONE } from "./internal/SMALL_CONE";
import { STREET_INPUTS } from "./internal/STREET_INPUTS";
import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelPublication } from "@automovie/interface";
import { OBSTACLE_INPUTS } from "./internal/OBSTACLE_INPUTS";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { AutoMovieArchetypeBollard } from "../../models/architecture/structure/AutoMovieArchetypeBollard";
import { AutoMovieArchetypeCrowdBarrier } from "../../models/architecture/structure/AutoMovieArchetypeCrowdBarrier";
import { AutoMovieArchetypeKerb } from "../../models/architecture/structure/AutoMovieArchetypeKerb";
import { AutoMovieArchetypeLampPost } from "../../models/architecture/structure/AutoMovieArchetypeLampPost";
import { AutoMovieArchetypeSignPost } from "../../models/architecture/structure/AutoMovieArchetypeSignPost";
import { AutoMovieArchetypeTrafficCone } from "../../models/architecture/structure/AutoMovieArchetypeTrafficCone";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { requireDrawnFaults } from "./internal/requireDrawnFaults";

const INCH: number = AutoMovieArchetypeUnits.INCH;
const FOOT: number = AutoMovieArchetypeUnits.FOOT;
// A millimetre, the tolerance of a placed contact.
const MM: number = 1e-3;


const near = (
  actual: number,
  expected: number,
  label: string,
  within: number = MM,
): void =>
  assert.ok(
    Math.abs(actual - expected) <= within,
    `${label}: ${actual} is not ${expected}`,
  );

const obstacleCompiler = new AutoMovieCompiler();
afterAll(() => obstacleCompiler.close());

function span(
  publication: IAutoMovieModelPublication,
  axis: "x" | "y" | "z",
  parts: readonly string[] | null = null,
): readonly [number, number] {
  const reader = requireArchetypeFixture(
    obstacleCompiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
  );
  const { min, max } = requireArchetypeFixture(reader.read({
    type: "extent", state: {}, parts, along: { x: 0, y: 0, z: 0, [axis]: 1 },
  }));
  return [min, max];
}

const size = (
  model: IAutoMovieModelPublication,
  along: "x" | "y" | "z",
  parts: readonly string[] | null = null,
): number => {
  const [low, high] = span(model, along, parts);
  return high - low;
};

describe("a bollard", (): void => {
  // Reliance R-1007: each pipe size with its own mass.
  test("draws every pipe with its own mass and a post bar as tall as it stands", (): void => {
    const models = [
      [4.5, 76],
      [6.625, 133],
      [8.625, 200],
      [10.75, 284],
    ] as const;
    const seen = new Set<number>();
    for (let seed: number = 0; seed < 100; ++seed) {
      const bollard = requireArchetypeFixture(obstacleCompiler.model.compile(AutoMovieArchetypeBollard.create({ location: { file: "src/executable/cases/streetModels.test.ts", line: 71, column: 78 }, }, seed)));
      const width: number = size(bollard, "x");
      const at: number = models.findIndex(
        ([inches, pounds]) =>
          Math.abs(width - inches * INCH) <= MM &&
          Math.abs(
            bollard.model.properties!.mass - pounds * AutoMovieArchetypeUnits.POUND,
          ) <= 1e-6,
      );
      assert.ok(at >= 0, `${seed}: ${width}, ${bollard.model.properties!.mass}`);
      seen.add(at);
      near(bollard.model.affordances.find(({ id }) => id === "post")!.length!, 36 * INCH, `${seed} bar`);
    }
    assert.equal(seen.size, models.length);
  });
});

describe("a crowd barrier", (): void => {
  const barrier = requireArchetypeFixture(
    obstacleCompiler.model.compile(AutoMovieArchetypeCrowdBarrier.create({ location: { file: "src/executable/cases/streetModels.test.ts", line: 101, column: 36 }, ...OBSTACLE_INPUTS.crowdBarrier }, 9)),
  );
  const { length, tube, spacing } = barrier.model.dimensions;
  const inner: number = length! - 2 * tube!;
  const centre = (id: string): number => {
    const [low, high] = span(barrier, "x", [id]);
    return (low + high) / 2;
  };

  test("spaces as many pickets as fit evenly between its two posts", (): void => {
    const pickets = barrier.model.parts.filter(({ id }) => id.startsWith("picket-"));
    const count: number = Math.floor(inner / spacing!) - 1;
    assert.equal(pickets.length, count);
    const at: number[] = pickets
      .map(({ id }) => centre(id))
      .sort((a, b) => a - b);
    at.forEach((x: number, k: number): void =>
      near(x, -inner / 2 + (inner * (k + 1)) / (count + 1), `picket ${k}`, 1e-9),
    );
    const posts = barrier.model.parts
      .filter(({ id }) => id.startsWith("post-"))
      .map(({ id }) => centre(id));
    assert.equal(posts.length, 2);
    for (const x of posts)
      near(Math.abs(x), length! / 2 - tube! / 2, "post", 1e-9);
  });

  test("grips its top rail along the length between the posts", (): void => {
    const rail = barrier.model.affordances.find((site) => site.id === "rail")!;
    assert.equal(rail.kind, "bar");
    near(rail.aperture!, tube!, "diameter", 1e-12);
    near(rail.length!, inner, "length", 1e-9);
  });
});

describe("a step and a kerb", (): void => {
  test("stand on the ground with their backs at the origin", (): void => {
    const step = requireArchetypeFixture(obstacleCompiler.model.compile(AutoMovieArchetypeKerb.create({ location: { file: "src/executable/cases/streetModels.test.ts", line: 127, column: 73 },
        kind: "step",
        length: 1,
        height: 0.196,
        depth: 0.254,
        mass: 60,
      })));
    for (const [along, low, high] of [
      ["x", -0.5, 0.5],
      ["y", 0, 0.196],
      ["z", 0, 0.254],
    ] as const) {
      near(span(step, along)[0], low, `${along} low`, 1e-12);
      near(span(step, along)[1], high, `${along} high`, 1e-12);
    }
    near(requireArchetypeFixture(obstacleCompiler.model.product(step, { type: "body" }))!.mass, 60, "mass", 1e-12);
  });

  test("offer the HB2 unit's top and its front edge", (): void => {
    const kerb = requireArchetypeFixture(obstacleCompiler.model.compile(AutoMovieArchetypeKerb.create({ location: { file: "src/executable/cases/streetModels.test.ts", line: 146, column: 73 },  kind: "kerb", height: 0.12 })));
    const [bottom, crown] = span(kerb, "y");
    near(crown - bottom, 0.255, "full HB2", 1e-12);
    near(bottom, -0.135, "bedded depth", 1e-12);
    const top = kerb.model.affordances.find(({ id }) => id === "top")!;
    near(top.frame.translation.y, 0.12, "top", 1e-12);
    near(top.frame.translation.z, 0.0625, "middle", 1e-12);
    near(top.width!, 0.915, "width", 1e-12);
    near(top.depth!, 0.125, "depth", 1e-12);
    const edge = kerb.model.affordances.find(({ id }) => id === "edge")!;
    near(edge.frame.translation.y, 0.12, "edge height", 1e-12);
    near(edge.frame.translation.z, 0.125, "edge front", 1e-12);
    near(edge.length!, 0.915, "edge length", 1e-12);
    const faulty = obstacleCompiler.model.compile(AutoMovieArchetypeKerb.create({ location: { file: "src/executable/cases/streetModels.test.ts", line: 159, column: 52 },
      kind: "kerb",
      height: 0,
    }));
    const faults = requireDrawnFaults(faulty);
    assert.deepEqual(
      faults.map(({ segments }) => segments.at(-1)),
      ["height"],
    );
  });
});

describe("a lamp post", (): void => {
  // Wave's 12 ft shaft on its 9 1/4 in base under Sternberg's luminaire.
  test("carries its published luminaire and base, with a post bar above the base", (): void => {
    const lamp = requireArchetypeFixture(obstacleCompiler.model.compile(AutoMovieArchetypeLampPost.create({ location: { file: "src/executable/cases/streetModels.test.ts", line: 174, column: 73 },  ...STREET_INPUTS.lampPost }, 3)));
    near(size(lamp, "x", ["luminaire"]), 21 * INCH, "luminaire width");
    near(size(lamp, "y", ["luminaire"]), 40 * INCH, "luminaire height");
    near(size(lamp, "x", ["base"]), 9.25 * INCH, "base");
    near(size(lamp, "y", ["base"]), 11.875 * INCH, "base height");
    near(
      lamp.model.affordances.find(({ id }) => id === "post")!.length!,
      12 * FOOT - span(lamp, "y", ["base"])[1],
      "bar",
    );
  });
});

describe("a STOP sign post", (): void => {
  test("draws the MUTCD's two octagons on a 2 in post with their lower edge at 7 ft", (): void => {
    const sides = new Set<number>();
    for (let seed: number = 0; seed < 32; ++seed) {
      const sign = requireArchetypeFixture(obstacleCompiler.model.compile(AutoMovieArchetypeSignPost.create({ location: { file: "src/executable/cases/streetModels.test.ts", line: 190, column: 75 },  ...STREET_INPUTS.signPost }, seed)));
      const width: number = size(sign, "x", ["sign"]);
      const inches: number = Math.round(width / INCH);
      assert.ok(inches === 30 || inches === 36, `${seed}: ${width}`);
      near(width, inches * INCH, `${seed} width`);
      sides.add(inches);
    }
    assert.equal(sides.size, 2);
    for (const [model, inches] of [
      ["STOP 30 in", 30],
      ["STOP 36 in", 36],
    ] as const) {
      const sign = requireArchetypeFixture(obstacleCompiler.model.compile(AutoMovieArchetypeSignPost.create({ location: { file: "src/executable/cases/streetModels.test.ts", line: 202, column: 75 },  ...STREET_INPUTS.signPost, model }, 1)));
      near(span(sign, "y", ["sign"])[0], 7 * FOOT, `${model} bottom`);
      near(size(sign, "x", ["post"]), 2 * INCH, `${model} post`);
      near(sign.model.affordances.find(({ id }) => id === "post")!.length!, 7 * FOOT, `${model} bar`);
      const face = sign.model.affordances.find(({ id }) => id === "face")!;
      near(face.width!, inches * INCH, `${model} face width`);
      near(face.depth!, inches * INCH, `${model} face height`);
      // A regular octagon: eight corners equally far out, 45 degrees apart.
      const outline = face.outline!;
      assert.equal(outline.length, 8, model);
      const radius: number = (inches * INCH) / 2 / Math.cos(Math.PI / 8);
      const angles: number[] = outline
        .map((point): number => Math.atan2(point.z, point.x))
        .sort((a, b) => a - b);
      angles.forEach((angle: number, k: number): void =>
        near(angle, -Math.PI + Math.PI / 8 + (k * Math.PI) / 4, model, 1e-9),
      );
      for (const point of outline)
        near(Math.hypot(point.x, point.z), radius, `${model} corner`, 1e-9);
    }
  });
});

describe("a traffic cone", (): void => {
  test("offers a handle at its top", (): void => {
    for (const seed of [0, 9]) {
      const cone = requireArchetypeFixture(obstacleCompiler.model.compile(AutoMovieArchetypeTrafficCone.create({ location: { file: "src/executable/cases/streetModels.test.ts", line: 228, column: 75 },  ...(seed === 0 ? SMALL_CONE : { ...STREET_INPUTS.trafficCone, model: "cone 28 in" as const }) }, seed)));
      near(size(cone, "x", ["base"]), seed === 0 ? SMALL_CONE.base : 13.4 * INCH, "base");
      near(size(cone, "x", ["cone-1"]), seed === 0 ? SMALL_CONE.foot : 9.8 * INCH, "foot");
      near(cone.model.properties!.mass, seed === 0 ? SMALL_CONE.mass : 7 * AutoMovieArchetypeUnits.POUND, "mass", 1e-9);
      near(
        cone.model.affordances.find(({ id }) => id === "top")!.frame.translation.y,
        span(cone, "y")[1],
        `${seed}`,
      );
    }
  });
});
