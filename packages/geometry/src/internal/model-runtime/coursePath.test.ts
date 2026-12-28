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

/** Bounded independent 1e-12 chord-length bisection oracle for `(at - delta, at + delta)`. */
function exactChordOnLine(
  line: ReturnType<typeof prepareCourseLine>,
  at: number,
  link: number,
): {
  readonly midX: number;
  readonly midZ: number;
  readonly headingRad: number;
  readonly backX: number;
  readonly backZ: number;
  readonly frontX: number;
  readonly frontZ: number;
} | null {
  const wrap = (p: number): number =>
    line.closed ? ((p % line.way) + line.way) % line.way : p;
  const dist = (delta: number): number => {
    const b = line.placeAt(wrap(at - delta));
    const f = line.placeAt(wrap(at + delta));
    return Math.hypot(f.x - b.x, f.z - b.z);
  };
  const maxDelta: number = line.closed ? line.way / 2 : line.way + link;
  let lo: number = link / 2;
  let hi: number = lo;
  if (dist(lo) < link) {
    const step: number = Math.min(
      link / 400,
      line.minRadius < Infinity ? line.minRadius * 0.05 : link / 400,
    );
    let found: boolean = false;
    while (hi < maxDelta) {
      const next: number = Math.min(maxDelta, hi + step);
      if (dist(next) >= link) {
        lo = hi;
        hi = next;
        found = true;
        break;
      }
      hi = next;
    }
    if (!found) return null;
    for (let i: number = 0; i < 64; ++i) {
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
  // Exact rigid link length preserved.
  assert.ok(Math.abs(Math.hypot(ends[1]![0] - ends[0]![0], ends[1]![1] - ends[0]![1]) - link) <= 1e-12);
  // Independent exact 1e-12 chord reference at the hairpin middle.
  const exact = exactChordOnLine(line, middle, link)!;
  assert.ok(exact);
  const midErr: number = Math.hypot(translation.x - exact.midX, translation.z - exact.midZ);
  const backErr: number = Math.hypot(ends[0]![0] - exact.backX, ends[0]![1] - exact.backZ);
  const frontErr: number = Math.hypot(ends[1]![0] - exact.frontX, ends[1]![1] - exact.frontZ);
  const qExact: IAutoMovieQuaternion = {
    x: 0,
    y: Math.sin(exact.headingRad / 2),
    z: 0,
    w: Math.cos(exact.headingRad / 2),
  };
  const headingErrDeg: number = shortestAngleDeg(rotation, qExact);
  assert.ok(
    passesCoursePolicy(Math.max(midErr, backErr, frontErr), link, headingErrDeg),
    `hairpin err: mid=${midErr}, back=${backErr}, front=${frontErr}, heading=${headingErrDeg} deg`,
  );
  // Rigid track-seating invariant (< 1e-6 m) on both ends.
  assert.ok(Math.max(backErr, frontErr) < 1e-6, `end err: back=${backErr}, front=${frontErr}`);
  // Reduced work vs prior 1e-12 Illinois search (<= 2 * 36).
  assert.ok(samples <= 2 * 36, `${samples} samples`);
});

test("analytic circle diameter at seam, near-diameter, closed no-root and small straight-arc join", (): void => {
  const radius: number = 0.5;
  const lap: number = 2 * Math.PI * radius;
  const circleLine = prepareCourseLine({ type: "path", closed: true, pieces: [{ radius, turn: 360 }] });

  // 1. Exact circle diameter (link === 2*radius) resolves in closed form (1 chord = 2 samples) on a single arc.
  let exactSamples: number = 0;
  const exactDiam: ICoursePath = readCourseLine({
    ...circleLine,
    placeAt(way: number) {
      ++exactSamples;
      return circleLine.placeAt(way);
    },
  }, 2 * radius);
  const atMid = exactDiam.at(lap / 2);
  assert.equal(exactSamples, 2, `expected 1 closed-form chord at exact diameter, got ${exactSamples} samples`);
  const axisMid = rotateVector(atMid.rotation, { x: 0, y: 0, z: 1 });
  const endBack = [atMid.translation.x - radius * axisMid.x, atMid.translation.z - radius * axisMid.z] as const;
  const endFront = [atMid.translation.x + radius * axisMid.x, atMid.translation.z + radius * axisMid.z] as const;
  assert.ok(Math.abs(Math.hypot(endBack[0] - radius, endBack[1]) - radius) < 1e-6);
  assert.ok(Math.abs(Math.hypot(endFront[0] - radius, endFront[1]) - radius) < 1e-6);

  // 2. Just under diameter across the seam (at = 0) resolves cleanly onto the circle (< 1e-6 m).
  const underLink: number = 2 * radius - 1e-5;
  const underPath: ICoursePath = readCourseLine(circleLine, underLink);
  const underPose = underPath.at(0);
  const underAxis = rotateVector(underPose.rotation, { x: 0, y: 0, z: 1 });
  for (const side of [-1, 1] as const) {
    const ex: number = underPose.translation.x + side * (underLink / 2) * underAxis.x;
    const ez: number = underPose.translation.z + side * (underLink / 2) * underAxis.z;
    assert.ok(Math.abs(Math.hypot(ex - radius, ez) - radius) < 1e-6, `under-diameter end off circle: (${ex}, ${ez})`);
  }

  // 3. Impossible closed chord strictly above diameter (2*radius + 1e-5) terminates cleanly without hanging.
  const overLink: number = 2 * radius + 1e-5;
  assert.equal(exactChordOnLine(circleLine, 0, overLink), null);
  const overPose = readCourseLine(circleLine, overLink).at(0);
  assert.ok(Math.abs(overPose.translation.x) < Infinity && Math.abs(overPose.translation.z) < Infinity);

  // 4. Small straight-arc join keeps both endpoints seated within 1e-6 m and exact chord length.
  const joinLink: number = 0.02;
  const joinLine = prepareCourseLine({
    type: "path",
    pieces: [{ length: 0.05 }, { radius: 0.03, turn: 90 }, { length: 0.05 }],
  });
  const joinAt: number = 0.05;
  const joinPose = readCourseLine(joinLine, joinLink).at(joinAt);
  const exactJoin = exactChordOnLine(joinLine, joinAt, joinLink)!;
  assert.ok(exactJoin);
  const joinAxis = rotateVector(joinPose.rotation, { x: 0, y: 0, z: 1 });
  const jb = [joinPose.translation.x - (joinLink / 2) * joinAxis.x, joinPose.translation.z - (joinLink / 2) * joinAxis.z] as const;
  const jf = [joinPose.translation.x + (joinLink / 2) * joinAxis.x, joinPose.translation.z + (joinLink / 2) * joinAxis.z] as const;
  assert.ok(Math.hypot(jb[0] - exactJoin.backX, jb[1] - exactJoin.backZ) < 1e-6);
  assert.ok(Math.hypot(jf[0] - exactJoin.frontX, jf[1] - exactJoin.frontZ) < 1e-6);
  assert.ok(Math.abs(Math.hypot(jf[0] - jb[0], jf[1] - jb[1]) - joinLink) <= 1e-12);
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
      assert.ok(endOff < 1e-6, `endOff=${endOff} vs 1e-6 track seat at ${way}`);
    }
    // Compare transitions against exact 1e-12 chord oracle for composed position & shortest heading error.
    if (chords > 1 || maxEndOff > 1e-12) {
      const exact = exactChordOnLine(line, way, link!)!;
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
  // Stops at rigid track-seat tolerance (5e-7 m) in 1 Newton step (<= 2 chords vs 4 at 1e-12),
  // with verified nonzero approximation well inside both < 1e-6 m track seating and 0.5%/0.5 deg policy.
  assert.ok(maxEndOff > 1e-12 && maxEndOff < 1e-6, `maxEndOff=${maxEndOff}`);
  assert.ok(maxMidErr <= 0.005 * link! && maxHeadingErrDeg <= 0.5);
  assert.ok(greatest <= 2, `expected <= 2 chords per transition (down from 4 at 1e-12), got ${greatest}`);
});
