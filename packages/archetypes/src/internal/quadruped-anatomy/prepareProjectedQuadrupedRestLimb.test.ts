import { nclose } from "@automovie/config";
import type { IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeHorse } from "../../animals/equine/AutoMovieArchetypeHorse";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { prepareOfQuadrupedSkeletonArchetype } from "./prepareOfQuadrupedSkeletonArchetype";
import { prepareProjectedQuadrupedRestLimb } from "./prepareProjectedQuadrupedRestLimb";

test("distinguishes the two sagittal branches and rejects a laterally offset bar", (): void => {
  const horse: NonNullable<ReturnType<typeof AutoMovieArchetypeHorse.create>["value"]> = requireArchetypeFixture(AutoMovieArchetypeHorse.create({}, 1));
  const rig: ReturnType<ReturnType<typeof prepareOfQuadrupedSkeletonArchetype>> = prepareOfQuadrupedSkeletonArchetype(horse)(horse);
  const parts: Map<string, IAutoMovieModelPart> = new Map(
    horse.parts.map((part: IAutoMovieModelPart): readonly [string, IAutoMovieModelPart] => [part.id, part] as const),
  );
  const points: IAutoMovieVector3[] = [4, 3, 2, 1, 0].map(
    (y: number): IAutoMovieVector3 => ({ x: 0, y, z: 0 }),
  );
  const limb: ReturnType<typeof prepareProjectedQuadrupedRestLimb> =
    prepareProjectedQuadrupedRestLimb("horse", "leftFore", points, parts, rig, 0);
  assert.ok(nclose(limb.reach, 4));
  // Lay the terminal bar flat. The second metre-long bar then has a
  // vertical drop of 0.6 m and a horizontal displacement of 0.8 m.
  const root: IAutoMovieVector3 = { x: 0, y: 2.6 + limb.radius, z: 2 };
  for (const side of [-1, 1]) {
    const z: number = limb.longitude(root, 0, 0, side, { third: 0, fourth: Math.PI / 2 });
    assert.ok(nclose(z, 3 + side * 0.8));
  }
  points[2] = { x: 0.001, y: 2, z: 0 };
  assert.throws(
    () => prepareProjectedQuadrupedRestLimb("horse", "leftFore", points, parts, rig, 0),
    /planar link/,
  );
});
