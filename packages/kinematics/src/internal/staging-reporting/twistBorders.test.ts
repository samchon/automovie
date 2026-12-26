import type { IAutoMovieRigJointBall } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILeadBorder } from "./ILeadBorder";
import { twistBorders } from "./twistBorders";

type Sample = IAutoMovieRigJointBall.ITwist;

const sampleOf = (x: number, y: number): Sample => ({ x, y, range: { least: -10, most: 10 } });

const isOn = ({ weights: [a, b], value }: ILeadBorder, { x, y }: Pick<Sample, "x" | "y">): boolean =>
  Math.abs(a! * x + b! * y - value) < 1e-9;

/** All lines through two samples and square to them at both, as they come. */
function linesOf(samples: readonly Sample[]): readonly ILeadBorder[] {
  return samples.flatMap((a, index) => samples.slice(index + 1).flatMap((b): readonly ILeadBorder[] => {
    const [dx, dy] = [b.x - a.x, b.y - a.y];
    if (dx === 0 && dy === 0) return [];
    return [
      { weights: [-dy, dx], value: dx * a.y - dy * a.x },
      { weights: [dx, dy], value: dx * a.x + dy * a.y },
      { weights: [dx, dy], value: dx * b.x + dy * b.y },
    ];
  }));
}

/** Whether two lines are the same one, whatever the length of their weights. */
const isSame = (one: ILeadBorder, other: ILeadBorder): boolean => {
  const [a, b, c]: readonly number[] = [...one.weights, one.value];
  const [d, e, f]: readonly number[] = [...other.weights, other.value];
  return [a! * e! - b! * d!, a! * f! - c! * d!, b! * f! - c! * e!].every((area) => Math.abs(area) < 1e-9);
};

test("a line that a grid names many times is told once, and none is lost", (): void => {
  const grid: readonly Sample[] = [-30, 0, 30].flatMap((x) => [-20, 0, 20].map((y) => sampleOf(x, y)));
  const [borders, lines] = [twistBorders(grid), linesOf(grid)];
  for (const line of lines) assert.equal(borders.filter((border) => isSame(border, line)).length, 1);
  for (const border of borders) assert.ok(lines.some((line) => isSame(border, line)));
  assert.ok(borders.length < lines.length / 2, `${borders.length} of ${lines.length}`);
});

test("two swings give the line through them and the two lines square to it at both", (): void => {
  const [a, b] = [sampleOf(10, 5), sampleOf(30, -5)];
  const borders: readonly ILeadBorder[] = twistBorders([a, b]);
  assert.deepEqual(borders.map((border) => [isOn(border, a), isOn(border, b)]).sort(), [[false, true], [true, false], [true, true]]);
  // A swing that was measured twice names no line.
  assert.equal(twistBorders([a, b, { ...a }]).length, borders.length);
  assert.deepEqual(twistBorders([a, { ...a }]), []);
});
