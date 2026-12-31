import assert from "node:assert/strict";
import { test } from "vitest";

import { openPartFixture } from "../../test/archetypes/openPartFixture";
import type { PartMeasure } from "./PartMeasure";
import { boxSolid } from "./boxSolid";
import { declareDrawnPart } from "./declareDrawnPart";
import { declareMechanismPart } from "./declareMechanismPart";
import { tapering } from "./tapering";

test("a tapered section retains both stations and compiles at, between and beyond them", () => {
  for (const [at, size] of [[1, 0.6], [2, 0.1], [1.5, 0.35], [0, 1.1]] as const) {
    const section = (station: PartMeasure) => {
      const width = tapering(station, [1, 0.6], [2, 0.1]);
      assert.ok(typeof width === "object" && "operator" in width && width.operator === "+");
      assert.equal(width.left, 0.6);
      const change = width.right;
      assert.ok(typeof change === "object" && "operator" in change && change.operator === "*");
      assert.deepEqual(change.left, { operator: "-", left: station, right: 1 });
      return declareMechanismPart({
        members: {
          body: {
            solids: { section: boxSolid("oak", [width, 1, 1], [0, 0, 0]) },
            ports: { edge: { at: [width, 0, 0] } },
          },
        },
      });
    };
    const fixture = openPartFixture({
      stated: section(at),
      drawn: declareDrawnPart<"at">(
        { family: "taper", units: { at: "m" } }, { at }, (sizes) => section(sizes.at),
      ),
    });
    try {
      for (const id of ["stated", "drawn"]) {
        const [edge] = fixture.port(id, "edge").at;
        assert.ok(Math.abs(edge - size) <= 1e-12, id + " at " + at);
      }
    } finally {
      fixture.close();
    }
  }
});
