import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartLeaf } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import {
  AutoMovieArchetypeBar,
  AutoMovieArchetypeBlock,
  AutoMovieArchetypeCourse,
  AutoMovieArchetypeFrame,
  AutoMovieArchetypePart,
} from "../../index";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

const IDENTITY = { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } as const;
const MATTER = {
  material: "wood",
  color: "#8a6d4b",
  roughness: 0.7,
  weight: { type: "measured" as const, kg: 0.2 },
} as const;

function member(): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.04, height: 0.04, depth: 0.04 },
      ...MATTER,
    },
    ports: {
      mark: { frame: IDENTITY, accepts: "base" },
      tip: { frame: { ...IDENTITY, xyz: [0.5, 0, 0] }, accepts: "support" },
    },
    sites: { face: { frame: IDENTITY, surface: { type: "point" } } },
  });
}

function near(actual: number, expected: number, what: string): void {
  assert.ok(Math.abs(actual - expected) <= 1e-9, `${what}: ${actual} instead of ${expected}`);
}

test("course on a circle places four tips ninety degrees apart about the origin", () => {
  const part = AutoMovieArchetypeCourse.part({
    member: member(),
    course: { shape: { type: "circle" }, count: 4 },
    publish: { ports: { tip: "tip" } },
  });
  const result = readPartProducts(compiler, part);
  assert.deepEqual(result.errors, []);
  const tips = [0, 1, 2, 3].map((i) => {
    const xyz = result.ports?.[`tip${i}`]?.xyz;
    assert.ok(xyz, `tip${i}`);
    return xyz;
  });
  for (const [x, y, z] of tips) {
    near(Math.hypot(x, z), 0.5, "circle radius");
    near(y, 0, "circle plane");
  }
  const angles = tips.map(([x, , z]) => Math.atan2(z, x)).sort((a, b) => a - b);
  for (let i = 1; i < angles.length; ++i) near(angles[i]! - angles[i - 1]!, Math.PI / 2, "tip angle");
  near(tips.reduce((sum, [x]) => sum + x, 0), 0, "mean x");
  near(tips.reduce((sum, [, , z]) => sum + z, 0), 0, "mean z");
});

test("course on a line places three copies 0.2 apart from its lower end", () => {
  const part = AutoMovieArchetypeCourse.part({
    member: member(),
    course: {
      shape: { type: "line", along: "x", align: "min" },
      count: 3,
      spacing: 0.2,
    },
    publish: { ports: { mark: "mark" } },
  });
  const result = readPartProducts(compiler, part);
  assert.deepEqual(result.errors, []);
  for (const [i, x] of [0, 0.2, 0.4].entries()) {
    const xyz = result.ports?.[`mark${i}`]?.xyz;
    assert.ok(xyz, `mark${i}`);
    near(xyz[0], x, "line copy");
    near(xyz[1], 0, "line height");
    near(xyz[2], 0, "line depth");
  }
});

test("course travel by distance moves each copy to the next place", () => {
  const part = AutoMovieArchetypeCourse.part({
    member: member(),
    course: { shape: { type: "line", along: "x", align: "min", length: 0.6 }, count: 4 },
    travel: { control: "run", unit: "m", range: null, rest: 0, step: "distance" },
    publish: { ports: { mark: "mark" } },
  });
  const rest = readPartProducts(compiler, part);
  assert.deepEqual(rest.errors, []);
  const moved = readPartProducts(compiler, part, { run: 0.2 });
  assert.deepEqual(moved.errors, []);
  for (let i = 0; i < 3; ++i) {
    const a = rest.ports?.[`mark${i + 1}`]?.xyz;
    const b = moved.ports?.[`mark${i}`]?.xyz;
    assert.ok(a && b, `mark${i}`);
    near(b[0], a[0], "moved to next mark");
  }
  near(moved.ports?.mark3?.xyz[0] ?? 0, 0.6, "last mark stops at end of line");
});

test("course endless travel on a closed lap returns to the same places after one unit", () => {
  const part = AutoMovieArchetypeCourse.part({
    member: member(),
    course: {
      shape: { type: "oval", lap: 1, radius: 0.1 },
      count: 4,
    },
    travel: { control: "run", unit: "m", range: null, rest: 0, step: "distance" },
    publish: { ports: { mark: "mark" } },
  });
  const start = readPartProducts(compiler, part);
  assert.deepEqual(start.errors, []);
  const lap = readPartProducts(compiler, part, { run: 1 });
  assert.deepEqual(lap.errors, []);
  for (let i = 0; i < 4; ++i) {
    const a = start.ports?.[`mark${i}`]?.xyz;
    const b = lap.ports?.[`mark${i}`]?.xyz;
    assert.ok(a && b, `mark${i}`);
    near(b[0], a[0], "lap x");
    near(b[1], a[1], "lap y");
    near(b[2], a[2], "lap z");
  }
});

test("course refuses distance travel on a circle at the travel step", () => {
  const part = AutoMovieArchetypeCourse.part({
    member: member(),
    course: { shape: { type: "circle" }, count: 4 },
    travel: { control: "run", unit: "m", range: null, rest: 0, step: "distance" },
  });
  const result = readPartProducts(compiler, part);
  const fault = result.errors.find(({ path }) => path.endsWith("uses.member.course.travels"));
  assert.ok(fault, JSON.stringify(result.errors));
  assert.equal(fault.kind, "range");
  assert.ok(fault.reason.includes("distinct"), fault.reason);
});

test("course count zero with least zero publishes no copy and gives no finding", () => {
  const empty = AutoMovieArchetypeCourse.part({
    member: member(),
    course: { shape: { type: "line", along: "x", align: "min", length: 0.2 }, count: 0, least: 0 },
    publish: { ports: { mark: "mark" } },
  });
  const result = readPartProducts(compiler, empty);
  assert.deepEqual(result.errors, []);
  assert.deepEqual(Object.keys(result.ports ?? {}), ["base"]);

  const refusedPart = AutoMovieArchetypeCourse.part({
    member: member(),
    course: { shape: { type: "line", along: "x", align: "min", length: 0.2 }, count: 0 },
  });
  const refused = readPartProducts(compiler, refusedPart);
  const fault = refused.errors.find(({ path }) => path.endsWith("uses.member.course"));
  assert.ok(fault, JSON.stringify(refused.errors));
  assert.equal(fault.kind, "range");
  assert.equal(fault.value, 0);
});

test("course publishes member sites by copy key and reports a missing member site", () => {
  const published = AutoMovieArchetypeCourse.part({
    member: member(),
    course: { shape: { type: "line", along: "x", align: "min" }, count: 3, spacing: 0.2 },
    publish: { sites: { tread: "face" } },
  });
  const result = readPartProducts(compiler, published);
  assert.deepEqual(result.errors, []);
  assert.deepEqual((result.sites ?? []).map(({ id }) => id).sort(), ["tread0", "tread1", "tread2"]);

  const hidden = readPartProducts(
    compiler,
    AutoMovieArchetypeCourse.part({
      member: member(),
      course: { shape: { type: "line", along: "x", align: "min" }, count: 3, spacing: 0.2 },
    }),
  );
  assert.deepEqual(hidden.errors, []);
  assert.deepEqual((hidden.sites ?? []).map(({ id }) => id), []);

  const broken = readPartProducts(
    compiler,
    AutoMovieArchetypeCourse.part({
      member: member(),
      course: { shape: { type: "line", along: "x", align: "min" }, count: 3, spacing: 0.2 },
      publish: { sites: { tread: "missing" } },
    }),
  );
  const fault = broken.errors.find(({ path }) => path.endsWith("sites.tread.name"));
  assert.ok(fault, JSON.stringify(broken.errors));
  assert.equal(fault.kind, "reference");
  assert.equal(fault.value, "missing");
  near(broken.weight?.mass ?? 0, 0.6, "copies remain");
});

test("course composes a row of bars on a frame from public declarations", () => {
  const plank = AutoMovieArchetypeBlock.part({
    matter: { ...MATTER, weight: { type: "measured", kg: 0.5 } },
    width: 0.5,
    height: 0.05,
    depth: 0.1,
  });
  const bar = AutoMovieArchetypeBar.straight({
    matter: { ...MATTER, weight: { type: "measured", kg: 0.1 } },
    length: 0.2,
    radius: 0.01,
  });
  const row = AutoMovieArchetypeCourse.part({
    member: bar,
    course: { shape: { type: "line", along: "x", align: "center", length: 0.4 }, count: 3 },
    publish: { ports: { top: "top" } },
  });
  const rack = AutoMovieArchetypeFrame.part({
    base: "plank",
    body: plank,
    members: {
      bars: { part: row, demand: { mount: "base" }, at: AutoMovieArchetypePart.ref("plank", "top") },
    },
    publish: { ports: { base: AutoMovieArchetypePart.ref("plank", "base") } },
  });
  const result = readPartProducts(compiler, rack);
  assert.deepEqual(result.errors, []);
  near(result.weight?.mass ?? 0, 0.8, "plank and three bars");
});

test("course scales N and 2N copies from one member definition and forwards draw and ground", () => {
  const draw = { family: "course-test", units: { spacing: "m" }, fixed: { spacing: 0.2 } } as const;
  const ground = { stands: true };
  for (const count of [4, 8]) {
    const part = AutoMovieArchetypeCourse.part({
      member: member(),
      course: { shape: { type: "line", along: "x", align: "min" }, count, spacing: 0.2 },
      draw,
      ground,
      publish: { ports: { mark: "mark" } },
    });
    assert.deepEqual(Object.keys(part.uses), ["origin", "member"]);
    assert.deepEqual(part.draw, draw);
    assert.deepEqual(part.ground, ground);
    const result = readPartProducts(compiler, AutoMovieArchetypePart.use(part, { detail: "low" }));
    assert.deepEqual(result.errors, []);
    assert.equal(
      Object.keys(result.ports ?? {}).filter((key) => key.startsWith("mark")).length,
      count,
    );
  }
});
