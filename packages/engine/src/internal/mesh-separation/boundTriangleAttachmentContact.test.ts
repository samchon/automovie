import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { boundTriangleAttachmentContact } from "./boundTriangleAttachmentContact";

describe("boundTriangleAttachmentContact", () => {
  test("refuses an incomplete fan or support and a support whose differences overflow", () => {
    const seat: IAutoMovieVector3 = { x: 0.375, y: 0.375, z: 0.25 };
    const fan: IAutoMovieVector3[] = [seat, { ...seat, z: 0.26 }, { ...seat, x: 0.385, z: 0.26 }];
    const support: IAutoMovieVector3[] = [
      { x: 0.1, y: 0.2, z: 0.7 },
      { x: 0.6, y: 0.3, z: 0.1 },
      { x: 0.2, y: 0.7, z: 0.1 },
    ];
    assert.throws(() => boundTriangleAttachmentContact(fan.slice(1), support), /complete fan/);
    assert.throws(() => boundTriangleAttachmentContact(fan, support.slice(1)), /complete fan/);
    const M: number = Number.MAX_VALUE;
    assert.throws(
      () => boundTriangleAttachmentContact(fan, [{ x: -M, y: 0, z: 0 }, { x: M, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }]),
      /differences/,
    );
  });
});
