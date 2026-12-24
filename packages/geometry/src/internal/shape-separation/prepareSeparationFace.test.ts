import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { ISeparation } from "./ISeparation";
import type { ISeparationCore } from "./ISeparationCore";
import { createSeparation } from "./createSeparation";
import { createSeparationWorkspace } from "./createSeparationWorkspace";
import { prepareSeparationCore } from "./prepareSeparationCore";
import { prepareSeparationFace } from "./prepareSeparationFace";
import { separateCores } from "./separateCores";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const PLACE: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1);
const square: readonly IAutoMovieVector3[] = [{ x: 1, y: 0, z: 1 }, { x: -1, y: 0, z: -1 }, { x: 1, y: 0, z: -1 }, { x: -1, y: 0, z: 1 }];

const ball = (x: number, y: number, z: number): ISeparationCore => prepareSeparationCore({
  kind: "sphere", id: "ball", material: "", radius: 0.1, transform: { position: { x, y, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
});

/** The signed distance between two cores that stand where they were prepared. */
function between(a: ISeparationCore, b: ISeparationCore): number {
  const out: ISeparation = createSeparation();
  assert.ok(separateCores(a, PLACE, 0, b, PLACE, 0, Infinity, createSeparationWorkspace([a, b]), out));
  return out.distance;
}

describe("prepareSeparationFace", () => {
  it("measures from the middle, the edge and either side of a face", () => {
    const face: ISeparationCore = prepareSeparationFace(square, UP, 0);
    assert.ok(Math.abs(between(face, ball(0, 0.5, 0)) - 0.4) < 1e-12);
    assert.ok(Math.abs(between(face, ball(0.2, -0.5, 0.3)) - 0.4) < 1e-12);
    assert.ok(Math.abs(between(face, ball(1.3, 0.4, 0)) - 0.4) < 1e-12);
  });

  it("gives the least move out of a solid that the face cuts", () => {
    const face: ISeparationCore = prepareSeparationFace(square, UP, 0);
    assert.ok(Math.abs(between(face, ball(0, 0.04, 0)) + 0.06) < 1e-12);
    const block: ISeparationCore = prepareSeparationCore({
      kind: "box", id: "block", material: "", halfExtents: { x: 0.1, y: 0.3, z: 0.1 },
      transform: { position: { x: 0, y: 0.2, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    });
    assert.ok(Math.abs(between(face, block) + 0.1) < 1e-12);
  });

  it("shrinks to a line or a point and grows by its radius", () => {
    const line: readonly IAutoMovieVector3[] = [{ x: 0, y: 0, z: 0 }, { x: 0.5, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }];
    assert.ok(Math.abs(between(prepareSeparationFace(line, UP, 0), ball(0.7, 0, 0.5)) - 0.4) < 1e-12);
    assert.ok(Math.abs(between(prepareSeparationFace(line.slice(0, 1), UP, 0.05), ball(0, 0.5, 0)) - 0.35) < 1e-12);
  });
});
