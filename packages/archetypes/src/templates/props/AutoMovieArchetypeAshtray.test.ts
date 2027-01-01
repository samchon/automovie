import { readObjects } from "../../internal/test/parts/readObjects";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeMeasure } from "../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypeAshtray } from "./AutoMovieArchetypeAshtray";

test("declares a notched default ashtray with vessel sites and circle-course rim", () => {
  const part = AutoMovieArchetypeAshtray.part();
  assert.equal(part.type, "assembly");
  assert.equal(part.base, "rig");
  assert.equal(part.totalKg, AutoMovieArchetypeAshtray.MODELS.nachtmann.mass);
  assert.ok(part.uses.rig && part.uses.body && part.uses.rim);
  assert.ok(part.joins.rest && part.ports?.base);
  assert.ok(part.sites?.rest && part.sites.body && part.sites.inside && part.sites.mouth && part.sites.edge);
  assert.deepEqual(part.sites["rest-"], { use: "rim", name: "rest", each: "copy" });
  const rimCourse = part.uses.rim.course;
  assert.ok(rimCourse && "shape" in rimCourse && rimCourse.shape?.type === "circle");
  assert.equal(rimCourse.count, AutoMovieArchetypeAshtray.BUILD.notches.count);
  assert.equal(rimCourse.least, 0);
});

test("omits rim course and forwards body edge when notch count is zero", () => {
  const diameter = AutoMovieArchetypeMeasure.quantity("d");
  const part = AutoMovieArchetypeAshtray.part({
    model: "harris",
    diameter,
    notches: { count: 0 },
    color: "#ffffff",
  });
  assert.equal(part.uses.rim, undefined);
  assert.equal(part.totalKg, undefined);
  assert.equal(part.sites?.["rest-"], undefined);
  assert.deepEqual(part.sites?.edge, { use: "body", name: "edge" });
});

test("a thicker ashtray wall leaves the five millimetre floor at its own height", () => {
  readObjects({
    thin: AutoMovieArchetypeAshtray.part({ wall: 0.004 }),
    thick: AutoMovieArchetypeAshtray.part({ wall: 0.008 }),
  }, ({ site }) => {
    for (const id of ["thin", "thick"])
      assert.ok(Math.abs(site(id, "inside").at[1] - 0.005) < 1e-12);
  });
});
