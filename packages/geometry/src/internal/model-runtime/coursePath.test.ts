import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import type { ICoursePath } from "./ICoursePath";
import { coursePath } from "./coursePath";

/** How many chords were measured. */
const CHORDS: { count: number } = vi.hoisted(() => ({ count: 0 }));
vi.mock(import("../binary64/binary64Operations"), async (load) => {
  const real = await load();
  return {
    ...real,
    hypotBinary64: (...values: Parameters<typeof real.hypotBinary64>): number => {
      ++CHORDS.count;
      return real.hypotBinary64(...values);
    },
  };
});

test("a link of a chain finds both ends on the pitch line without a long search", (): void => {
  // A chain of 12.7 mm round two wheels of 40 mm, whose middles stand 100 mm apart.
  const [radius, straight, link]: readonly number[] = [0.04, 0.1, 0.0127];
  const chain: ICoursePath = coursePath({
    type: "oval", lap: 2 * straight! + 2 * Math.PI * radius!, radius: radius!, link: link!,
  });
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
    CHORDS.count = 0;
    const { translation, rotation } = chain.at(way);
    // The last reading asks whether the ends stand apart at all.
    const chords: number = CHORDS.count - 1;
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
