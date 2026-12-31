import type { IAutoMovieModelCoursePath } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ICoursePin } from "./ICoursePin";
import { boundCourseSpan } from "./boundCourseSpan";
import { prepareCourseLine } from "./prepareCourseLine";
import { sharedCoursePins } from "./sharedCoursePins";

interface IPlace {
  readonly x: number;
  readonly z: number;
}

const BEND: number = 0.3;

/** A track that goes 1 m along Z and turns to X on a radius of 0.3 m. */
const ELBOW: IAutoMovieModelCoursePath["pieces"] = [{ length: 1 }, { radius: BEND, turn: 90 }, { length: 3 }];

/** The elbow by hand, without the tables of the source. */
function onElbow(way: number): IPlace {
  const angle: number = (way - 1) / BEND;
  if (angle <= 0) return { x: 0, z: way };
  if (angle >= Math.PI / 2) return { x: BEND + way - 1 - (BEND * Math.PI) / 2, z: 1 + BEND };
  return { x: BEND * (1 - Math.cos(angle)), z: 1 + BEND * Math.sin(angle) };
}

const apart = (a: IPlace, b: IPlace): number => Math.hypot(a.x - b.x, a.z - b.z);

/** Search the first place ahead at the length of a link, which is never nearer than that along the track. */
function nextWay(place: (way: number) => IPlace, way: number, link: number): number {
  const rear: IPlace = place(way);
  let low: number = way + link * (1 - 1e-9);
  let high: number = low;
  while (apart(rear, place(high)) < link) {
    low = high;
    high += link / 1000;
  }
  for (let i: number = 0; i < 60; ++i) {
    const middle: number = (low + high) / 2;
    if (apart(rear, place(middle)) < link) low = middle;
    else high = middle;
  }
  return high;
}

/** Pins between two rows, where the first middle moves evenly and every link turns evenly. */
function between(from: readonly ICoursePin[], to: readonly ICoursePin[], share: number, link: number): readonly IPlace[] {
  const middle = (axis: "x" | "z"): number =>
    ((1 - share) * (from[0]![axis] + from[1]![axis]) + share * (to[0]![axis] + to[1]![axis])) / 2;
  const angle = (i: number): number => {
    const [a, b]: readonly number[] = [from, to].map((pins) =>
      Math.atan2(pins[i + 1]!.x - pins[i]!.x, pins[i + 1]!.z - pins[i]!.z));
    return (1 - share) * a! + share * b!;
  };
  const pins: IPlace[] = [{
    x: middle("x") - (link / 2) * Math.sin(angle(0)), z: middle("z") - (link / 2) * Math.cos(angle(0)),
  }];
  for (let i: number = 0; i + 1 < from.length; ++i)
    pins.push({ x: pins[i]!.x + link * Math.sin(angle(i)), z: pins[i]!.z + link * Math.cos(angle(i)) });
  return pins;
}

test("the bound holds at every place between two rows and falls with the square of their distance", (): void => {
  const [link, count]: readonly [number, number] = [0.5, 3];
  const line = prepareCourseLine({ type: "path", pieces: ELBOW });
  const pinsOf = sharedCoursePins(line, link);
  const stray = boundCourseSpan(line, link);
  let most: number = 0;
  const sums: readonly number[] = [0.002, 0.001].map((span) => {
    let sum: number = 0;
    for (let i: number = 0; i < 40; ++i) {
      // The chain begins on the first straight and ends on the second one.
      const start: number = 2.2 * i / 40;
      const [from, to] = [pinsOf(start, count), pinsOf(start + span, count)];
      const bound: number = stray(span, from, to);
      for (let j: number = 0; j <= 8; ++j) {
        let way: number = start + (span * j) / 8 - link / 2;
        for (const [k, pin] of between(from, to, j / 8, link).entries()) {
          if (k > 0) way = nextWay(onElbow, way, link);
          const miss: number = apart(pin, onElbow(way));
          assert.ok(miss <= bound, `pin ${k} of ${start} m: ${miss} beyond ${bound}`);
          most = Math.max(most, miss);
        }
      }
      assert.ok(bound <= 0.005 * link, `${start}: ${bound}`);
      sum += bound;
    }
    return sum;
  });
  // The rows alone are exact, so the control is that something is missed between them.
  assert.ok(most > 1e-8);
  assert.ok(sums[1]! < sums[0]! / 3, sums.join(" and "));
});

test("links on one straight stray by rounding alone, however long the way", (): void => {
  const line = prepareCourseLine({ type: "path", pieces: [{ length: 1000 }] });
  const pinsOf = sharedCoursePins(line, 0.5);
  assert.ok(boundCourseSpan(line, 0.5)(990, pinsOf(0, 4), pinsOf(990, 4)) <= 1e-8);
});

test("a pin that jumps ahead and comes back between two rows is not taken for a steady one", (): void => {
  // The track turns down again and passes a loop of 0.25 m, whose far side is 1.5 m from the first
  // straight. A link that is hardly longer slips past the loop only while its rear pin is abreast of it.
  const link: number = 1.5001;
  const line = prepareCourseLine({ type: "path", pieces: [
    { length: 1 }, { radius: 0.5, turn: 180 }, { length: 0.5 }, { radius: 0.25, turn: -200 }, { length: 1 },
  ] });
  const pinsOf = sharedCoursePins(line, link);
  const at = (rear: number): readonly ICoursePin[] => pinsOf(rear + link / 2, 1);
  const [from, abreast, to] = [at(0.47), at(0.5), at(0.53)];
  assert.ok(Math.abs(from[1]!.way - to[1]!.way) < 0.1);
  assert.ok(abreast[1]!.way > Math.max(from[1]!.way, to[1]!.way) + 0.5);
  assert.equal(boundCourseSpan(line, link)(0.06, from, to), Infinity);
});

test("a nearer crossing that opens only between two rows leaves the span undecided", (): void => {
  // The rear pin goes round an arc about (0.5, 0), and the loop lies about (1.25, -0.5). The far side
  // of the loop is hypot(0.75, 0.5) + 0.5 + 0.25 m from the pin at most, where the pin is opposite to it.
  const link: number = Math.hypot(0.75, 0.5) + 0.75 - 0.0003;
  const line = prepareCourseLine({ type: "path", pieces: [
    { radius: 0.5, turn: 180 }, { length: 0.5 }, { radius: 0.25, turn: -200 }, { length: 3 },
  ] });
  const pinsOf = sharedCoursePins(line, link);
  const at = (rear: number): readonly ICoursePin[] => pinsOf(rear + link / 2, 1);
  const opposite: number = 0.5 * Math.atan2(0.5, 0.75);
  const [from, facing, to] = [at(opposite - 0.03), at(opposite), at(opposite + 0.03)];
  // Both rows seat the front pin on the last straight, where it goes on steadily.
  assert.ok(Math.abs(from[1]!.way - to[1]!.way) < 0.2);
  assert.ok(facing[1]!.way < Math.min(from[1]!.way, to[1]!.way) - 0.5);
  assert.equal(boundCourseSpan(line, link)(0.06, from, to), Infinity);
  // Further on, a span too short to bring the loop within reach is decided.
  assert.ok(boundCourseSpan(line, link)(0.003, at(opposite + 0.2), at(opposite + 0.203)) < 0.005 * link);
});
