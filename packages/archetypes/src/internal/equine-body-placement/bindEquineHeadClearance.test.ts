import type { IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IEquineHeadClearanceBar } from "./IEquineHeadClearanceBar";
import type { IEquineHeadClearanceSegment } from "./IEquineHeadClearanceSegment";
import { bindEquineHeadClearance } from "./bindEquineHeadClearance";
import { prepareBarEquineHeadClearance } from "./prepareBarEquineHeadClearance";

function bar(id: string, height: number, translation: IAutoMovieVector3): IAutoMovieModelPart {
  return {
    id,
    name: null,
    geometry: { type: "primitive", shape: { type: "capsule", radius: 0.1, height } },
    material: null,
    attachedBone: null,
    // A quarter turn about +X lays the bar's +Y along +Z.
    transform: { translation, rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 }, scale: { x: 1, y: 1, z: 1 } },
  };
}

describe("bindEquineHeadClearance", (): void => {
  const rest: readonly IAutoMovieModelPart[] = [bar("neck", 0.6, { x: 0, y: 1.4, z: 0.8 }), bar("head", 0.5, { x: 0, y: 1.6, z: 1.3 })];
  const head: IEquineHeadClearanceBar = prepareBarEquineHeadClearance(rest, "head");

  test("reads the displayed bar's axis in model space", (): void => {
    const segment: IEquineHeadClearanceSegment = bindEquineHeadClearance(head, rest);
    assert.equal(segment.id, "head");
    assert.equal(segment.radius, 0.1);
    assert.ok(vclose(segment.from, { x: 0, y: 1.6, z: 1.05 }, 1e-12));
    assert.ok(vclose(segment.to, { x: 0, y: 1.6, z: 1.55 }, 1e-12));
  });

  test("finds a moved slot by id and reads a changed height", (): void => {
    const segment: IEquineHeadClearanceSegment = bindEquineHeadClearance(head, [bar("head", 0.7, { x: 0, y: 1.6, z: 1.3 }), bar("neck", 0.6, { x: 0, y: 1.4, z: 0.8 })]);
    assert.ok(vclose(segment.from, { x: 0, y: 1.6, z: 0.95 }, 1e-12));
    assert.ok(vclose(segment.to, { x: 0, y: 1.6, z: 1.65 }, 1e-12));
  });

  test("refuses a displayed model that lost the bar", (): void => {
    assert.throws(() => bindEquineHeadClearance(head, [rest[0]]), RangeError);
  });
});
