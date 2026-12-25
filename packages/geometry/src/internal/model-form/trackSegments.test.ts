import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { spatialFrame } from "../spatial-path/spatialFrame";
import { spatialPathTable } from "../spatial-path/spatialPathTable";
import { distance, dot, scale, subtract } from "../vectors/vector3";
import { trackSegments } from "./trackSegments";

const section = [{ x: -0.03, y: 0 }, { x: 0.03, y: 0 }, { x: 0.03, y: 0.1 }, { x: -0.03, y: 0.1 }];

test("a corner between two straight spans asks for no length", (): void => {
  const corner = spatialPathTable({
    join: "straight", points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 4 }, { x: 3, y: 0, z: 4 }, { x: 0, y: 0, z: 4 }],
  })!;
  assert.equal(trackSegments(corner, section), 1);
});

test("a straight rail is one length, and a bent one follows its course within a millimetre", (): void => {
  const straight = spatialPathTable({ points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 }] })!;
  assert.equal(trackSegments(straight, section), 1);
  const bent = spatialPathTable({ points: [{ x: 0, y: 0, z: 0 }, { x: 5, y: 0, z: 10 }, { x: 0, y: 0, z: 20 }] })!;
  const count: number = trackSegments(bent, section);
  assert.ok(off(count) <= 0.001 && off(Math.floor(count * 0.7)) > 0.001);

  /** How far the path's own line leaves the chords between equal lengths of each span. */
  function off(parts: number): number {
    let most: number = 0;
    let start: number = 0;
    for (const end of bent.ends) {
      for (let i: number = 0; i < parts; ++i) {
        const at = (share: number): IAutoMovieVector3 => spatialFrame(bent, start + (end - start) * ((i + share) / parts)).position;
        const from: IAutoMovieVector3 = at(0);
        const way: IAutoMovieVector3 = subtract(at(1), from);
        for (let k: number = 1; k < 8; ++k) {
          const arm: IAutoMovieVector3 = subtract(at(k / 8), from);
          most = Math.max(most, distance(arm, scale(way, dot(arm, way) / dot(way, way))));
        }
      }
      start = end;
    }
    return most;
  }
});
