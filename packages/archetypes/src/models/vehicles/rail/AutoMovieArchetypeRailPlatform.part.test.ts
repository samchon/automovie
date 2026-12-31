import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeRailCarriage } from "./AutoMovieArchetypeRailCarriage";
import { AutoMovieArchetypeRailPlatform } from "./AutoMovieArchetypeRailPlatform";

test("lays a platform level with the floor of the car beside it", (): void =>
  readPart(AutoMovieArchetypeRailPlatform.part(), (platform) => {
    // 75 mm from a car 126 inches wide, 11 feet deep and as long as the car.
    platform.spans([1.6752, 0, -11.43], [5.028, 1.016, 11.43]);
    platform.stands("platform", [3.3516, 1.016, 0], [0, 1, 0]);
    platform.stands("platformEdge", [1.6752, 1.016, 0], [0, 1, 0]);
    assert.deepEqual(platform.sites(), ["platform", "platformEdge"]);
    const volume = 3.3528 * 1.016 * 22.86;
    assert.ok(Math.abs(platform.weigh().mass / volume - AutoMovieArchetypeRailPlatform.BUILD.density) <= 1e-6);
  }));

test("declares one platform from its own family and from that of the car", (): void => {
  const stated = { gap: 0.05, height: 0.9, length: 10 } as const;
  assert.deepEqual(AutoMovieArchetypeRailCarriage.partPlatform(stated), AutoMovieArchetypeRailPlatform.part(stated));
  readPart(AutoMovieArchetypeRailCarriage.partPlatform(stated), (platform) =>
    platform.spans([1.6502, 0, -5], [5.003, 0.9, 5]),
  );
});

test("refuses a platform no deeper than its edge strip", (): void =>
  refusePart(AutoMovieArchetypeRailPlatform.part({ depth: 0.3 }), /positive/));
