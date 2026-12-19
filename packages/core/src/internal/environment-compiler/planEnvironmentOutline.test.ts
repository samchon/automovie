import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IAutoMovieEnvironmentOutline } from "@automovie/interface";

import type { IEnvironmentFinding } from "./IEnvironmentFinding";
import { planEnvironmentOutline } from "./planEnvironmentOutline";

describe("planEnvironmentOutline", (): void => {
  it("names a rectangle's edges from its least corner", (): void => {
    const findings: IEnvironmentFinding[] = [];
    const outline = planEnvironmentOutline(
      { type: "rectangle", x: 1, z: 2, width: 3, depth: 4 },
      "outline",
      (finding) => findings.push(finding),
    );
    assert.deepEqual(findings, []);
    assert.ok(outline !== null);
    assert.deepEqual(outline.edges, ["-z", "+x", "+z", "-x"]);
  });

  it("refuses rectangle sizes that are not above zero", (): void => {
    const findings: IEnvironmentFinding[] = [];
    const outline = planEnvironmentOutline(
      { type: "rectangle", x: 0, z: 0, width: 0, depth: -2 },
      "outline",
      (finding) => findings.push(finding),
    );
    assert.equal(outline, null);
    assert.deepEqual(
      findings.map(({ axis, value }) => [axis, value]),
      [
        ["outline.width", 0],
        ["outline.depth", -2],
      ],
    );
  });

  it("refuses a polygon that crosses itself", (): void => {
    const findings: IEnvironmentFinding[] = [];
    const outline: IAutoMovieEnvironmentOutline = {
      type: "polygon",
      vertices: [
        { x: 0, z: 0 },
        { x: 4, z: 4 },
        { x: 4, z: 0 },
        { x: 0, z: 4 },
      ],
    };
    assert.equal(
      planEnvironmentOutline(outline, "outline", (finding) =>
        findings.push(finding),
      ),
      null,
    );
    assert.notEqual(findings.length, 0);
    assert.ok(findings.every(({ axis }) => axis === "outline"));
  });
});
