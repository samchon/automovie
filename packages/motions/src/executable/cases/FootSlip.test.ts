import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose } from "@automovie/config";
import type { IAutoMovieMotionHumanFoot } from "@automovie/interface";

import { FootSlip } from "./FootSlip";

describe("executable foot slip", () => {
  /** A sole's sockets, the ball lowest. */
  const SOLE: IAutoMovieMotionHumanFoot.ISocket[] = [
    { socket: "heel", point: { x: 0, y: 0.02, z: 0 } },
    { socket: "ball", point: { x: 0, y: 0, z: 0.18 } },
    { socket: "toe", point: { x: 0, y: 0.01, z: 0.24 } },
  ];

  test("a pivot measures the held ball even if the rotating heel is as low", (): void => {
    const flat: IAutoMovieMotionHumanFoot.ISocket[] = [
      { socket: "heel", point: { x: 0, y: 0, z: 0 } },
      SOLE[1]!,
      SOLE[2]!,
    ];
    assert.equal(FootSlip.contact(flat).socket, "heel");
    const anchors: FootSlip.Anchors = {};
    assert.equal(FootSlip.drift(anchors, FootSlip.contact(flat, "ball")), 0);
    flat[0] = { socket: "heel", point: { x: 0.18, y: 0, z: 0.18 } };
    assert.equal(FootSlip.drift(anchors, FootSlip.contact(flat, "ball")), 0);
    flat[1] = { socket: "ball", point: { x: 0.03, y: 0.01, z: 0.18 } };
    assert.ok(nclose(FootSlip.drift(anchors, FootSlip.contact(flat, "ball")), 0.03));
  });

  /**
   * A capture case's foot-slip verdict: the sole's contact is its lowest socket,
   * and a window's drift is that socket's level distance from where the window
   * first saw it.
   *
   * Scenarios:
   *
   * 1. The ball, the lowest socket, is the contact.
   * 2. The first read of a window anchors it, drifting 0; a read 3 cm along and 4 cm
   *    aside drifts 5 cm, its height ignored.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Defines lowest-socket selection and horizontal displacement from the first read in a support window.
   * @evidence contracts/development/testing.md#behavioral-verification Builds a sole with a lowest ball socket, establishes the first support point and reads a later displaced point.
   * @evidence contracts/development/testing.md#independent-expectations The first read has zero drift. Horizontal offsets 3 and 4 cm give 5 cm independently of their height difference.
   */
  test("A capture case's foot-slip verdict: the sole's contact is its lowest socket, and a window's drift is that socket's level distance from where the window first saw it", () => {
    assert.deepStrictEqual(FootSlip.contact(SOLE).socket, "ball", "the lowest socket");
    const anchors: FootSlip.Anchors = {};
    const first: number = FootSlip.drift(anchors, SOLE[1]!);
    const moved: number = FootSlip.drift(anchors, {
      socket: "ball",
      point: { x: 0.04, y: 0.1, z: 0.21 },
    });
    assert.ok(first === 0 && nclose(moved, 0.05, 1e-12), "the window's drift");
  });
});
