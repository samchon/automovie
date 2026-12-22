import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import { test } from "vitest";

import { standGait } from "../test/human-gait/standGait";
import type { IGaitFooting } from "./IGaitFooting";
import { placeLevel } from "./placeLevel";
import { readLeadFoot } from "./readLeadFoot";
import { readStanceHeading } from "./readStanceHeading";

const ankle: IAutoMovieVector3 = { x: 0, y: 0.08, z: -0.08 };

function stand(left: IAutoMovieRigidTransform | null, right: IAutoMovieRigidTransform | null): IGaitFooting {
  return { left: { bears: true, place: left }, right: { bears: true, place: right } };
}
function level(x: number, z: number): IAutoMovieRigidTransform {
  return placeLevel({ x, y: 0, z }, 0, { x: 0, y: 0, z: 0 });
}

test("the ankle farther along the heading leads", () => {
  const footing = stand(level(0.2, 0.2), level(-0.1, -0.1));
  assert.equal(readLeadFoot({ footing, heading: 0, ankle }), "left");
  // Turned about, the same feet stand the other way round.
  assert.equal(readLeadFoot({ footing, heading: 180, ankle }), "right");
  assert.ok(nclose(readStanceHeading({ footing, heading: 0, ankle })!, 45, 1e-9));
  assert.ok(nclose(Math.abs(readStanceHeading({ footing, heading: 180, ankle })!), 135, 1e-9));
});

test("feet at rest are level at every heading, and their axes face as the body does", () => {
  for (const heading of [0, 37, 180, -90]) {
    const { feet } = standGait({ x: 3, y: 0, z: -2 }, heading);
    const footing = stand(feet.left, feet.right);
    assert.equal(readLeadFoot({ footing, heading, ankle }), "level");
    assert.equal(readStanceHeading({ footing, heading, ankle }), heading);
  }
});

test("a lifted foot leads, and two unknown feet tell nothing", () => {
  const lifted: IGaitFooting = { left: { bears: true, place: level(0.1, 0.5) }, right: { bears: false, place: null } };
  assert.equal(readLeadFoot({ footing: lifted, heading: 0, ankle }), "right");
  assert.equal(readStanceHeading({ footing: lifted, heading: 0, ankle }), null);
  assert.equal(readLeadFoot({ footing: stand(null, level(0, 0)), heading: 0, ankle }), null);
});
