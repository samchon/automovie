import type { IAutoMovieMotionHumanAuditMotion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareCarried } from "./prepareCarried";

describe("prepareCarried", () => {
  const point = { x: 1, y: 0.5, z: 2 };
  const support = (subject: string) => ({ kind: "prop", subject, point: "deck", carries: true }) as const;
  // Each carrier's frame is an unturned shift along X, at 10 for the cart and 20 for the sled.
  const motion = {
    support: (held: { subject: string }) => () => ({
      position: { x: held.subject === "cart" ? 10 : 20, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    }),
  } as unknown as IAutoMovieMotionHumanAuditMotion;
  const window = (subject: string, start: number, end: number): IAutoMovieMotionHumanAuditMotion.IWindow =>
    ({ start, end, contact: { support: support(subject) } }) as unknown as IAutoMovieMotionHumanAuditMotion.IWindow;
  const cart = window("cart", 1, 3);
  const sled = window("sled", 2, 5);

  test("reads a point on the floor before any carrier starts", () => {
    assert.deepEqual(prepareCarried(motion, [cart, sled])(0.5)(0.5, point), point);
    assert.deepEqual(prepareCarried(motion, [])(4)(4, point), point);
  });

  test("reads a point on the started carrier", () => {
    assert.deepEqual(prepareCarried(motion, [cart, sled])(1.5)(1.5, point), { x: -9, y: 0.5, z: 2 });
  });

  test("prefers the started carrier that ends last, and the later of two that end together", () => {
    assert.deepEqual(prepareCarried(motion, [cart, sled])(2.5)(2.5, point), { x: -19, y: 0.5, z: 2 });
    assert.deepEqual(prepareCarried(motion, [sled, cart])(2.5)(2.5, point), { x: -19, y: 0.5, z: 2 });
    const together = window("cart", 2, 5);
    assert.deepEqual(prepareCarried(motion, [sled, together])(2.5)(2.5, point), { x: -9, y: 0.5, z: 2 });
  });
});
