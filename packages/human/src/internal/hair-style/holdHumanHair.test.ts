import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanHairShell } from "../scalp-hair/IHumanHairShell";
import { createHumanHairRandom } from "../scalp-hair/createHumanHairRandom";
import type { IHumanHairBody } from "./IHumanHairBody";
import { holdHumanHair } from "./holdHumanHair";

const RADIUS: number = 0.09;
const NEAR: number = 0.00001;

/** A round head whose middle lies aside, over a level shoulder, with a count of the clearances asked. */
function wearer(floor: number): { readonly shell: IHumanHairShell; readonly body: IHumanHairBody; readonly take: () => number } {
  let asked: number = 0;
  return {
    shell: {
      base: -1,
      radius: (): number => RADIUS,
      clear: (points, at, margin): void => {
        ++asked;
        const from: AutoMovieVector3Tuple = [points[at]!, points[at + 1]!, points[at + 2]!];
        const far: number = AutoMovieGeometrySolidVector.norm(from);
        if (far < RADIUS + margin) points.set(AutoMovieGeometrySolidVector.scale(from, (RADIUS + margin) / far), at);
      },
    },
    body: {
      roof: floor,
      side: (): 1 => 1,
      clear: (points, at, margin): boolean => {
        const inside: boolean = points[at + 1]! < floor + margin;
        if (inside) points[at + 1] = floor + margin;
        return inside;
      },
    },
    take: (): number => {
      const count: number = asked;
      asked = 0;
      return count;
    },
  };
}

test("a step into a round head leaves it by its first turn, near the least angle, and keeps its length", (): void => {
  const random = createHumanHairRandom(5);
  const { shell, body, take } = wearer(-1);
  let turned: number = 0;
  for (let i: number = 0; i < 500; ++i) {
    const out: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit([random.next() - 0.5, random.next() - 0.5, random.next() - 0.5])!;
    const start: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(out, RADIUS + 0.001 + 0.003 * random.next());
    const step: number = 0.004 + 0.008 * random.next();
    const way: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit([random.next() - 0.5, random.next() - 0.5, random.next() - 0.5])!;
    const end: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(start, AutoMovieGeometrySolidVector.scale(way, step));
    const path: Float64Array = Float64Array.from([...start, ...end]);
    holdHumanHair(path, 3, step, shell, body, 0.001, 0);
    const asked: number = take();
    const held: AutoMovieVector3Tuple = [path[3]!, path[4]!, path[5]!];
    assert.ok(Math.abs(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(held, start)) - step) < 1e-12);
    if (AutoMovieGeometrySolidVector.norm(end) >= RADIUS + 0.001 - NEAR) {
      assert.equal(asked, 1);
      assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(held, end)) < 1e-12);
      continue;
    }
    ++turned;
    // A plane that touches the head has all of it behind, so the second reading finds the step outside.
    assert.equal(asked, 2);
    assert.ok(AutoMovieGeometrySolidVector.norm(held) >= RADIUS + 0.001 - NEAR);
    // Over a way of at most 24 mm the head falls behind that plane by at most 3.2 mm.
    assert.ok(AutoMovieGeometrySolidVector.norm(held) <= RADIUS + 0.001 + 4 * step * step / (2 * RADIUS), `${AutoMovieGeometrySolidVector.norm(held)} for a step of ${step}`);
  }
  assert.ok(turned > 100, `${turned} steps turned`);
});

test("a step into the hollow between a head and a shoulder leaves both", (): void => {
  const { shell, body, take } = wearer(-0.06);
  for (let angle: number = 0; angle < 2 * Math.PI; angle += 0.1) {
    const start: AutoMovieVector3Tuple = [0.075, -0.054, 0];
    const path: Float64Array = Float64Array.from([
      ...start, start[0] + 0.006 * AutoMovieGeometryMath.cos(angle), start[1] + 0.006 * AutoMovieGeometryMath.sin(angle), 0,
    ]);
    holdHumanHair(path, 3, 0.006, shell, body, 0, 1);
    // The search that stood here asked 14 times for each of its turns.
    assert.ok(take() <= 4);
    assert.ok(path[4]! >= -0.06 - NEAR && AutoMovieGeometryMath.hypot(path[3]!, path[4]!) >= RADIUS - NEAR, `${angle}: ${path.join()}`);
  }
});
