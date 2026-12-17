import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { createBoatArchetype } from "./createBoatArchetype";

const rowboat = requireArchetypeFixture(
  createBoatArchetype({ kind: "rowboat", model: "thamesSkiff" }),
);
const lock: IAutoMovieVector3 = rowboat.affordance("leftOarlock").frame.translation;
const blade: IAutoMovieModelPart | undefined = rowboat.parts.find(
  (part) => part.id === "blade-left",
);
const { bladeLength, bladeWidth } = rowboat.dimensions;
assert.ok(blade?.transform && bladeLength && bladeWidth);
const toBlade: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
  blade.transform.translation,
  lock,
);
const middle: number = AutoMovieCoreVector3.length(toBlade);
const dip: number = Math.atan2(-toBlade.y, toBlade.x);

test("rests a rowboat's blade just covered, its upper root corner at the waterline", () => {
  const height: number =
    lock.y -
    (middle - bladeLength / 2) * Math.sin(dip) +
    (bladeWidth / 2) * Math.cos(dip);
  assert.ok(Math.abs(height) < 1e-9, `${height}`);
});

test("lifts the blade's lower tip corner 0.1 m clear of the water over the oar's travel", () => {
  const { travel } = rowboat.affordance("leftOar");
  assert.ok(travel !== undefined);
  const raised: number = dip - (travel * Math.PI) / 180;
  const height: number =
    lock.y -
    (middle + bladeLength / 2) * Math.sin(raised) -
    (bladeWidth / 2) * Math.cos(raised);
  assert.ok(Math.abs(height - 0.1) < 1e-9, `${height}`);
});
