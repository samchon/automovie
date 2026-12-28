import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import type { ICoursePath } from "./ICoursePath";
import { coursePath } from "./coursePath";
import { prepareCourseLine } from "./prepareCourseLine";
import { readCourseLine } from "./readCourseLine";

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
  // One symmetric pair of places of the path carries the bar, and no shorter way between two does.
  const reach = (delta: number): number => {
    const [back, front] = [line.placeAt(middle - delta), line.placeAt(middle + delta)];
    return Math.hypot(front.x - back.x, front.z - back.z);
  };
  let first: number = link / 2;
  while (reach(first) < link) first += 1e-3;
  const [back, front] = [line.placeAt(middle - first), line.placeAt(middle + first)];
  assert.ok(Math.hypot(back.x - ends[0]![0], back.z - ends[0]![1]) < 3e-3);
  assert.ok(Math.hypot(front.x - ends[1]![0], front.z - ends[1]![1]) < 3e-3);
  // Steps of a 64th of the chord, and then halvings to the tolerance, read more pairs than these.
  assert.ok(samples <= 2 * 40, `${samples} samples`);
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
    for (const side of [-1, 1])
      assert.ok(off(translation.x + (side * link! * axis.x) / 2, translation.z + (side * link! * axis.z) / 2) <= 1e-12);
  }
  // The start misses by a share of 1e-3 of the link, and each step squares what is left.
  assert.ok(greatest > 1 && greatest <= 4, `${greatest} chords`);
});
