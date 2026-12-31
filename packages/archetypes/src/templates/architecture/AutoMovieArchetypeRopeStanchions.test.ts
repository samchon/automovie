import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeRopeStanchions } from "./AutoMovieArchetypeRopeStanchions";

test("declares rope stanchions with post, end and rope sites", () => {
  readPart(AutoMovieArchetypeRopeStanchions.part(), (part) => {
    assert.ok(Math.abs(part.weigh().mass - 20) <= 1e-6);
    for (const site of ["leftPost", "rightPost", "leftEnd", "rightEnd", "rope"]) {
      assert.ok(part.sites().includes(site), site);
    }
  });
});

test("declares sagging rope stanchions from stated dimensions", () => {
  readPart(
    AutoMovieArchetypeRopeStanchions.part({
      length: 2, height: 1.1, post: 0.08, base: 0.38, sag: 0.15, gripLength: 0.3, mass: 24,
    }),
    (part) => {
      assert.ok(Math.abs(part.weigh().mass - 24) <= 1e-6);
      assert.ok(part.sites().includes("rope"));
    },
  );
});

test("refuses a grip span wider than the clear span or a sagging rope touching the ground", () => {
  refusePart(
    AutoMovieArchetypeRopeStanchions.part({ length: 1, post: 0.1, gripLength: 1.0 }),
    /grip|post/i,
  );
  refusePart(
    AutoMovieArchetypeRopeStanchions.part({ height: 1, ropeDiameter: 0.05, sag: 0.98 }),
    /ground|clear/i,
  );
});

test("keeps physical dimensions, sites and ports in high detail", () => {
  assertPartDetail(AutoMovieArchetypeRopeStanchions.part(), {
    ports: ["leftPost", "rightPost", "rope"],
    label: "rope-stanchions",
  });
});
