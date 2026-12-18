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

  it("refuses non-finite rectangle coordinates and sizes", (): void => {
    const findings: IEnvironmentFinding[] = [];
    const outline = planEnvironmentOutline(
      {
        type: "rectangle",
        x: Number.NaN,
        z: Number.POSITIVE_INFINITY,
        width: 1,
        depth: 2,
      },
      "outline",
      (finding) => findings.push(finding),
    );
    assert.equal(outline, null);
    assert.deepEqual(
      findings.map(({ axis, value }) => [axis, value]),
      [
        ["outline.x", Number.NaN],
        ["outline.z", Number.POSITIVE_INFINITY],
      ],
    );
  });

  it("refuses non-finite polygon and hole vertices", (): void => {
    const findings: IEnvironmentFinding[] = [];
    const outline: IAutoMovieEnvironmentOutline = {
      type: "polygon",
      vertices: [
        { x: 0, z: 0 },
        { x: 4, z: 0 },
        { x: Number.POSITIVE_INFINITY, z: 4 },
      ],
      holes: [
        [
          { x: 1, z: 1 },
          { x: Number.NaN, z: 1 },
          { x: 2, z: 2 },
        ],
      ],
    };
    assert.equal(
      planEnvironmentOutline(outline, "outline", (finding) =>
        findings.push(finding),
      ),
      null,
    );
    assert.deepEqual(
      findings.map(({ axis }) => axis),
      ["outline.vertices.2.x", "outline.holes.0.1.x"],
    );
  });

  it("refuses an outline whose type is unknown", (): void => {
    const findings: IEnvironmentFinding[] = [];
    const outline = { type: "circle" } as unknown as IAutoMovieEnvironmentOutline;
    assert.equal(
      planEnvironmentOutline(outline, "outline", (finding) =>
        findings.push(finding),
      ),
      null,
    );
    assert.deepEqual(
      findings.map(({ axis, value }) => [axis, value]),
      [["outline.type", "circle"]],
    );
  });
});
