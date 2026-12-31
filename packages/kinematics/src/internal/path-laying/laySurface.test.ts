import type {
  IAutoMovieRigSurface,
  IAutoMovieSurfacePlace,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import { laySurface } from "./laySurface";
import { readPart } from "./readPart";

const start = { at: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, along: null, bend: null, rate: null };
/** A way of 1 mm over a surface from the site, through one place. */
function lay(surface: IAutoMovieRigSurface | null, stated: IAutoMovieSurfacePlace) {
  const findings: StagedFinding[] = [];
  const answer = laySurface(
    {
      type: "surface",
      frame: { type: "body", body: "moving" },
      on: { type: "body", body: "support", frame: "site" },
      places: [{ place: stated }],
      attitude: { type: "free" },
    },
    start,
    surface,
    null,
    1e-3,
    findings,
  );
  assert.ok(answer.success);
  return { end: readPart(answer.value.place, 3, 1), findings };
}

describe("A way over a surface to a place that is stated as shares of it", (): void => {
  test("ends where the shares of the surface are in metres", (): void => {
    const patch: IAutoMovieRigSurface = { type: "patch", outline: [{ x: -0.5, z: -1 }, { x: 1, z: -1 }, { x: 1, z: 1 }, { x: -0.5, z: 1 }] };
    const { end, findings } = lay(patch, { along: -0.5, across: 0.5, unit: "share" });
    assert.deepEqual(findings, []);
    // Half of the 0.5 m behind the site and half of the 1 m to its side.
    [-0.25, 0, 0.5].forEach((expected: number, axis: number): void => assert.ok(Math.abs(end[axis]! - expected) < 1e-3, `${axis}: ${end[axis]}`));
  });

  test("passes the site where a plane without a surface has no share", (): void => {
    const { end, findings } = lay(null, { along: 0.5, unit: "share" });
    assert.deepEqual(findings.map(({ kind, severity }) => [kind, severity]), [["conflict", "error"], ["missing", "warning"]]);
    assert.deepEqual(Array.from(end), [0, 0, 0]);
  });

  test("takes shares of zero on a plane without a surface as the site", (): void => {
    const { findings } = lay(null, { along: 0, across: 0, unit: "share" });
    assert.deepEqual(findings.map(({ kind }) => kind), ["missing"]);
  });
});
