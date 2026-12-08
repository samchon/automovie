import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalProfile,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieEnginePhysicalLegCapacity,
  AutoMovieEnginePhysicalStanceAllocation,
  AutoMovieEngineXpbdBody,
} from "../index";
import { PhysicalFixtures } from "../internal/test/engine/PhysicalFixtures";
import { PhysicalTolerance } from "../internal/test/engine/PhysicalTolerance";

describe("AutoMovieEnginePhysicalLegCapacity.prepareCompute", (): void => {
  /**
   * A support leg's force capacity and the region it leaves the centre of
   * pressure, against closed forms:
   *
   * 1. Capacity: a hip at (0, 1, 0) and a knee at (0, 0.55, 0.3), each turning about
   *    x, hold a foot point at (0, 0.1, 0.2). The floor's newton turns the hip by
   *    (p - o) x n . x = -0.2, which its motor holds forward within 100 N m, 500
   *    N, and the knee by +0.1, held in reverse within 60 N m, 600 N: the leg
   *    holds 500 N (tau = J^T f; Herzog et al. 2016, Section 2.1).
   * 2. Region: a front foot spanning z in [0.2, 0.4] that may carry at most 0.6 of
   *    the weight, with a rear foot spanning [-0.4, -0.2], leaves the centre of
   *    pressure a front edge at 0.4 (-0.2) + 0.6 (0.4) = 0.16; a command far
   *    ahead is allocated there, where the front foot's share is exactly 0.6,
   *    never more (MIT Cheetah-Software `maxForce`; Chen et al. 2022, `f_max`).
   *
   * @evidence contracts/development/common.md#meaningful-documentation Documents directional Jacobian torque limits and the pressure region left by a capped front foot.
   * @evidence contracts/development/testing.md#behavioral-verification Computes capacity for known hip and knee geometry, then allocates across two finite foot patches under a front-load limit.
   * @evidence contracts/development/testing.md#independent-expectations Lever and torque bounds give 500 N at the hip and 600 N at the knee, so the leg is limited to 500 N. The front pressure edge is 0.4(−0.2) + 0.6(0.4) = 0.16.
   */
  test("a support leg's force capacity and the region it leaves the centre of pressure, against closed forms", (): void => {
    const failures: string[] = [];
    const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
    const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    function rigid(
      position: IAutoMovieVector3,
    ): Pick<AutoMovieEngineXpbdBody, "translation" | "rotation"> {
      return {
        translation: (): IAutoMovieVector3 => position,
        rotation: (): IAutoMovieQuaternion => identity,
      };
    }

    // 1. The bent leg's capacity.
    const segments: ReadonlyMap<
      string,
      Pick<AutoMovieEngineXpbdBody, "translation" | "rotation">
    > = new Map([
      ["pelvis", rigid({ x: 0, y: 1, z: 0 })],
      ["thigh", rigid({ x: 0, y: 0.55, z: 0.3 })],
      ["shin", rigid({ x: 0, y: 0.1, z: 0.2 })],
    ]);
    function joint(
      parent: string,
      child: string,
      reverse: number,
    ): IAutoMoviePhysicalJoint {
      return {
        id: child,
        parent,
        child,
        parentFrame: { position: zero, rotation: identity },
        childFrame: { position: zero, rotation: identity },
        axes: [
          {
            axis: "x",
            minimum: -Math.PI,
            maximum: Math.PI,
            stiffness: 0,
            damping: 0,
            maximumTorque: 100,
            reverseTorque: reverse,
            channel: "flexion",
          },
        ],
      };
    }
    const piece = PhysicalFixtures.sphere().segments[0]!;
    const profile: Pick<IAutoMoviePhysicalProfile, "joints" | "segments"> = {
      segments: Array.from(segments.keys(), (bone) => ({ ...piece, bone })),
      joints: [joint("pelvis", "thigh", 80), joint("thigh", "shin", 60)],
    };
    const force: number = AutoMovieEnginePhysicalLegCapacity.prepareCompute({
      profile,
      chain: ["thigh", "shin"],
    })({
      segments: Array.from(segments.values()),
      point: { x: 0, y: 0.1, z: 0.2 },
    });
    if (!(Math.abs(force - 500) < PhysicalTolerance.ACCUMULATED))
      failures.push(`the bent leg holds ${force} N against 500`);

    // 2. A front foot bounded at 0.6 of the weight.
    function strip(back: number, front: number): IAutoMovieVector3[] {
      return [
        { x: -0.5, y: 0, z: back },
        { x: 0.5, y: 0, z: back },
        { x: 0.5, y: 0, z: front },
        { x: -0.5, y: 0, z: front },
      ];
    }
    const region: IAutoMovieVector3[] | undefined =
      AutoMovieEnginePhysicalLegCapacity.region([
        { points: strip(0.2, 0.4), share: 0.6 },
        { points: strip(-0.4, -0.2), share: 2 },
      ]);
    if (!region) failures.push("a bounded front foot leaves no region");
    else {
      const front: number = Math.max(...region.map((p) => p.z));
      const back: number = Math.min(...region.map((p) => p.z));
      if (
        !(Math.abs(front - 0.16) < PhysicalTolerance.ROUNDING) ||
        !(Math.abs(back + 0.4) < PhysicalTolerance.ROUNDING)
      )
        failures.push(
          `the region spans ${back} to ${front} against -0.4 to 0.16`,
        );
      const allocated = AutoMovieEnginePhysicalStanceAllocation.prepareAllocate()(
        {
          capture: { x: 0, y: 0, z: 0.1 },
          reference: zero,
          command: { x: 0, y: 0, z: 0.5 },
          offset: zero,
          shrunken: region,
          support: region,
        },
      );
      const share: number = (allocated.pressure.z + 0.2) / (0.4 + 0.2);
      if (
        !(Math.abs(allocated.pressure.z - 0.16) < PhysicalTolerance.ROUNDING) ||
        share > 0.6 + PhysicalTolerance.ROUNDING
      )
        failures.push(
          `a command ahead is allocated at ${allocated.pressure.z}, the front foot's share ${share}`,
        );
    }
    if (
      AutoMovieEnginePhysicalLegCapacity.region([
        { points: strip(0.2, 0.4), share: 2 },
        { points: strip(-0.4, -0.2), share: 2 },
      ]) !== undefined
    )
      failures.push("unbounded feet cut the support");

    assert.deepEqual(failures, [], "leg capacity");
  });
});
