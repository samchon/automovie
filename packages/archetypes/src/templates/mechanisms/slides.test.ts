import { AutoMovieGeometryModel } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeSlides } from "./AutoMovieArchetypeSlides";

const identity = { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } as const;
const mount = { frame: identity, accepts: "both" } as const;
const mountAt = (x: number, y: number = 0) => ({
  frame: { xyz: [x, y, 0] as const, xyzw: [0, 0, 0, 1] as const },
  accepts: "both" as const,
});

function slidingLeaf() {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.2, height: 0.1, depth: 0.1 },
      material: "wood",
      weight: { type: "measured", kg: 0.5 },
    },
    ports: { socket: mount, mark: mount, guide: mount },
  });
}

test("slides travel moves the mount along the rail and refuses past its range", () => {
  const part = AutoMovieArchetypeSlides.part({
    base: "body",
    body: AutoMovieArchetypePart.frame({ rail: mountAt(0) }),
    slides: {
      drawer: {
        part: slidingLeaf(), demand: { mount: "socket" }, at: AutoMovieArchetypePart.ref("body", "rail"),
        travel: [0, 0.35], publish: { ports: { mark: "mark" } },
      },
    },
  });
  readPart(part, (reading) => {
    reading.stands("mark", [0, 0, 0]);
    reading.shifts("mark", { drawer: 0.35 }, [0, 0.35, 0]);
    reading.refuses({ drawer: 0.36 });
  });
});

test("slides guide adds one carrier and member pair for a single or copied slide", () => {
  const single = AutoMovieArchetypeSlides.part({
    base: "body",
    body: AutoMovieArchetypePart.frame({ rail: mountAt(0), guide: mountAt(0) }),
    slides: {
      drawer: {
        part: slidingLeaf(), demand: { mount: "socket" }, at: AutoMovieArchetypePart.ref("body", "rail"),
        travel: [0, 0.35],
        guide: { on: AutoMovieArchetypePart.ref("body", "guide"), port: "guide", gap: 0.001 },
      },
    },
  });
  assert.deepEqual(single.guides, [
    { a: AutoMovieArchetypePart.ref("body", "guide"), b: AutoMovieArchetypePart.ref("drawer", "guide"), gap: 0.001 },
  ]);
  const copies = AutoMovieArchetypeSlides.part({
    base: "body",
    body: AutoMovieArchetypePart.frame({
      r0: mountAt(0), r1: mountAt(0.5), g0: mountAt(0), g1: mountAt(0.5),
    }),
    slides: {
      drawer: {
        part: slidingLeaf(), demand: { mount: "socket" },
        at: { copies: { a: AutoMovieArchetypePart.ref("body", "r0"), b: AutoMovieArchetypePart.ref("body", "r1") } },
        travel: [0, 0.35],
        guide: { on: AutoMovieArchetypePart.ref("body", "g0"), port: "guide", gap: 0.001 },
      },
    },
  });
  assert.deepEqual(copies.guides, [
    { a: AutoMovieArchetypePart.ref("body", "g0"), b: AutoMovieArchetypePart.ref("drawer", "guide", "a"), gap: 0.001 },
    { a: AutoMovieArchetypePart.ref("body", "g0"), b: AutoMovieArchetypePart.ref("drawer", "guide", "b"), gap: 0.001 },
  ]);
});

test("slides copes with a missing mount and keeps its sibling", () => {
  const part = AutoMovieArchetypeSlides.part({
    base: "body",
    body: AutoMovieArchetypePart.frame({ good: mountAt(0), bad: mountAt(0.5) }),
    slides: {
      good: {
        part: slidingLeaf(), demand: { mount: "socket" }, at: AutoMovieArchetypePart.ref("body", "good"),
        travel: [0, 0.35], publish: { ports: { mark: "mark" } },
      },
      bad: {
        part: slidingLeaf(), demand: { mount: "missing" }, at: AutoMovieArchetypePart.ref("body", "bad"),
        travel: [0, 0.35],
      },
    },
  });
  const result = AutoMovieGeometryModel.assemblePart({ id: "slides-missing", root: AutoMovieArchetypePart.use(part) });
  assert.equal(result.success, false);
  assert.ok(result.errors.some(({ kind, segments, value }) =>
    kind === "reference" && segments.includes("bad") && segments.includes("slot") && value === "missing"));
  assert.ok(result.value?.model.parts.some(({ id }) => id.startsWith("good:")));
});

test("slides travel along one rail reports the mount at the end of the range", () => {
  const part = AutoMovieArchetypeSlides.part({
    base: "body",
    body: AutoMovieArchetypePart.frame({ rail: mountAt(0, 0.25) }),
    slides: {
      drawer: {
        part: slidingLeaf(), demand: { mount: "socket" }, at: AutoMovieArchetypePart.ref("body", "rail"),
        travel: [-0.1, 0.25], home: 0, publish: { ports: { mark: "mark" } },
      },
    },
  });
  readPart(part, (reading) => {
    assertTriple(reading.port("mark").at, [0, 0.25, 0], "slide rest");
    reading.shifts("mark", { drawer: 0.25 }, [0, 0.25, 0]);
    reading.shifts("mark", { drawer: -0.1 }, [0, -0.1, 0]);
  });
});
