import type { IAutoMovieQuaternion } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { dot as qDot } from "../rotation/quaternion/dot";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import type { ICoursePath } from "./ICoursePath";
import { coursePath } from "./coursePath";
import { prepareCourseLine } from "./prepareCourseLine";
import { readCourseLine } from "./readCourseLine";

/** Shortest orientation error between two unit quaternions, in degrees. */
function shortestAngleDeg(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): number {
  const c: number = Math.min(1, Math.abs(qDot(a, b)));
  return (2 * Math.acos(c) * 180) / Math.PI;
}

/** Policy check: position/size error <= 0.5% of characteristic extent and shortest rotation <= 0.5 deg inclusive. */
function passesCoursePolicy(posErr: number, extent: number, rotErrDeg: number): boolean {
  return posErr <= 0.005 * extent && rotErrDeg <= 0.5;
}

/** Independent 1e-12 chord-length bisection oracle for `(at - delta, at + delta)`. */
function exactChordOnLine(
  line: ReturnType<typeof prepareCourseLine>,
  at: number,
  link: number,
): { readonly midX: number; readonly midZ: number; readonly headingRad: number; readonly backX: number; readonly backZ: number; readonly frontX: number; readonly frontZ: number } {
  const wrap = (p: number): number =>
    line.closed ? ((p % line.way) + line.way) % line.way : p;
  const dist = (delta: number): number => {
    const b = line.placeAt(wrap(at - delta));
    const f = line.placeAt(wrap(at + delta));
    return Math.hypot(f.x - b.x, f.z - b.z);
  };
  let lo: number = link / 2;
  let hi: number = lo;
  if (dist(lo) < link) {
    const step: number = link / 200;
    while (dist(hi) < link) {
      lo = hi;
      hi += step;
    }
    for (let i: number = 0; i < 60; ++i) {
      const mid: number = 0.5 * (lo + hi);
      if (dist(mid) < link) lo = mid;
      else hi = mid;
    }
  }
  const delta: number = 0.5 * (lo + hi);
  const back = line.placeAt(wrap(at - delta));
  const front = line.placeAt(wrap(at + delta));
  return {
    midX: 0.5 * (back.x + front.x),
    midZ: 0.5 * (back.z + front.z),
    headingRad: Math.atan2(front.x - back.x, front.z - back.z),
    backX: back.x,
    backZ: back.z,
    frontX: front.x,
    frontZ: front.z,
  };
}

test("a link across a hairpin finds the first chord of its length in a few long steps", (): void => {
  // Two straights of 2 m side by side, 0.02 m apart, with a bar whose middle lies in the turn between them.
  const [straight, radius, link] = [2, 0.01, 1.2] as const;
  const line = prepareCourseLine({
    type: "path",
    pieces: [{ length: straight }, { radius, turn: 180 }, { length: straight / 4 }, { radius, turn: -180 }, { length: straight }],
  });
  let samples: number = 0;
  const bar: ICoursePath = readCourseLine({
    ...line,
    placeAt(way: number) {
      ++samples;
      return line.placeAt(way);
    },
  }, link);
  const middle: number = straight + (Math.PI * radius) / 2;
  const { translation, rotation } = bar.at(middle);
  const axis = rotateVector(rotation, { x: 0, y: 0, z: 1 });
  const ends = [-1, 1].map((side) => [
    translation.x + (side * link * axis.x) / 2,
    translation.z + (side * link * axis.z) / 2,
  ] as const);
  // Independent exact 1e-12 chord reference at the hairpin middle.
  const exact = exactChordOnLine(line, middle, link);
  const midErr: number = Math.hypot(translation.x - exact.midX, translation.z - exact.midZ);
  const backErr: number = Math.hypot(ends[0]![0] - exact.backX, ends[0]![1] - exact.backZ);
  const frontErr: number = Math.hypot(ends[1]![0] - exact.frontX, ends[1]![1] - exact.frontZ);
  const actualHeadingRad: number = Math.atan2(axis.x, axis.z);
  const rawAngleDiff: number = Math.abs(actualHeadingRad - exact.headingRad);
  const headingErrDeg: number = (Math.min(rawAngleDiff, 2 * Math.PI - rawAngleDiff) * 180) / Math.PI;
  assert.ok(
    passesCoursePolicy(Math.max(midErr, backErr, frontErr), link, headingErrDeg),
    `hairpin err: mid=${midErr}, back=${backErr}, front=${frontErr}, heading=${headingErrDeg} deg`,
  );
  // Boundary discrimination checks: at/below 0.5% & 0.5 deg pass inclusive; above fails.
  assert.equal(passesCoursePolicy(0.005 * link, link, 0.5), true);
  assert.equal(passesCoursePolicy(0.0051 * link, link, 0.5), false);
  assert.equal(passesCoursePolicy(0.005 * link, link, 0.51), false);
  // Reduced work under 0.5%/0.5 deg stopping vs prior 1e-12 Illinois + 1e-6 peak search (<= 2 * 40).
  assert.ok(samples <= 2 * 28, `${samples} samples`);
});

test("a link of a chain finds both ends on the pitch line without a long search", (): void => {
  // A chain of 12.7 mm round two wheels of 40 mm, whose middles stand 100 mm apart.
  const [radius, straight, link]: readonly number[] = [0.04, 0.1, 0.0127];
  const course = {
    type: "oval", lap: 2 * straight! + 2 * Math.PI * radius!, radius: radius!, link: link!,
  } as const;
  const line = prepareCourseLine(course);
  let samples = 0;
  const chain: ICoursePath = readCourseLine({
    ...line,
    placeAt(way: number) {
      ++samples;
      return line.placeAt(way);
    },
  }, link);
  const actual = coursePath(course);
  const off = (x: number, z: number): number => {
    const beyond: number = Math.max(0, Math.abs(z) - straight! / 2);
    return Math.abs(Math.sqrt(x * x + beyond * beyond) - radius!);
  };
  // Half the angle that the link spans on the wheel.
  const inside: number = radius! * AutoMovieGeometryMath.asin(link! / (2 * radius!));
  const steps: number = 400;
  let greatest: number = 0;
  let maxEndOff: number = 0;
  let maxMidErr: number = 0;
  let maxHeadingErrDeg: number = 0;
  for (let i: number = 0; i < steps; ++i) {
    const way: number = (chain.length * (i + 0.5)) / steps;
    samples = 0;
    const transform = chain.at(way);
    assert.deepEqual(transform, actual.at(way));
    const { translation, rotation } = transform;
    const chords: number = samples / 2;
    greatest = Math.max(greatest, chords);
    const along: number = way % (chain.length / 2);
    if (along >= link! / 2 && along <= straight! - link! / 2 ||
      along >= straight! + inside && along <= chain.length / 2 - inside)
      assert.equal(chords, 1, `${chords} chords at ${way}`);
    const axis = rotateVector(rotation, { x: 0, y: 0, z: 1 });
    for (const side of [-1, 1]) {
      const endOff: number = off(translation.x + (side * link! * axis.x) / 2, translation.z + (side * link! * axis.z) / 2);
      if (endOff > maxEndOff) maxEndOff = endOff;
      assert.ok(endOff <= 0.005 * link!, `endOff=${endOff} vs 0.5% link (${0.005 * link!}) at ${way}`);
    }
    // Compare transitions against exact 1e-12 chord oracle for composed position & shortest heading error.
    if (chords > 1 || maxEndOff > 1e-12) {
      const exact = exactChordOnLine(line, way, link!);
      const midErr: number = Math.hypot(translation.x - exact.midX, translation.z - exact.midZ);
      const qExact: IAutoMovieQuaternion = {
        x: 0,
        y: Math.sin(exact.headingRad / 2),
        z: 0,
        w: Math.cos(exact.headingRad / 2),
      };
      const rotErrDeg: number = shortestAngleDeg(rotation, qExact);
      if (midErr > maxMidErr) maxMidErr = midErr;
      if (rotErrDeg > maxHeadingErrDeg) maxHeadingErrDeg = rotErrDeg;
      assert.ok(
        passesCoursePolicy(midErr, link!, rotErrDeg),
        `way=${way}: midErr=${midErr}, rotErrDeg=${rotErrDeg}`,
      );
    }
  }
  // Under 0.5% / 0.5 deg stopping, transitions accept the initial half-chord (or 1 Newton step)
  // instead of iterating 3-4 chords to 1e-12, with verified nonzero approximation within bounds.
  assert.ok(maxEndOff > 1e-12 && maxEndOff <= 0.005 * link!, `maxEndOff=${maxEndOff}`);
  assert.ok(maxMidErr <= 0.005 * link! && maxHeadingErrDeg <= 0.5);
  assert.ok(greatest <= 2, `expected <= 2 chords per transition (down from 4 at 1e-12), got ${greatest}`);
});
