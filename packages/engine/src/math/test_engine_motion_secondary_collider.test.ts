import {
  AutoMovieEngineMotionSecondary,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieSecondaryChain,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Project an overlapping tip onto the rim of each collider at the live time.
 *
 * Scenarios:
 *
 * 1. The inflated plane intersects the segment's length sphere at y = 0.05 m.
 * 2. A sphere and a capsule with its axis along Z share a rim in the XY plane.
 *    The tip reaches that rim and keeps its 0.5 m segment length.
 * 3. Reads with and without the live collider can alternate on one chain.
 */
export function test_engine_motion_secondary_collider(): void {
  const point: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const tip: IAutoMovieVector3 = { x: 0.4, y: -0.3, z: 0 };
  const length: number = 0.5;
  const jointRadius: number = 0.05;
  const colliderRadius: number = 0.4;
  const gap: number = 0.3;
  const reach: number = colliderRadius + jointRadius;
  const sphereY: number = (reach ** 2 - gap ** 2 - length ** 2) / (2 * gap);
  const sphereRim: IAutoMovieVector3 = {
    x: Math.sqrt(length ** 2 - sphereY ** 2),
    y: sphereY,
    z: 0,
  };
  const anchor: IAutoMovieTransform = {
    translation: point,
    rotation: AutoMovieEngineQuaternion.identity(),
    scale: { x: 1, y: 1, z: 1 },
  };
  const cases: readonly ICase[] = [
    {
      collider: {
        type: "plane",
        point,
        normal: { x: 0, y: 1, z: 0 },
      },
      rim: {
        x: Math.sqrt(length ** 2 - jointRadius ** 2),
        y: jointRadius,
        z: 0,
      },
    },
    {
      collider: {
        type: "sphere",
        centre: { x: 0, y: -gap, z: 0 },
        radius: colliderRadius,
      },
      rim: sphereRim,
    },
    {
      collider: {
        type: "capsule",
        from: { x: 0, y: -gap, z: -0.2 },
        to: { x: 0, y: -gap, z: 0.2 },
        radius: colliderRadius,
      },
      rim: sphereRim,
    },
  ];
  for (const { collider, rim } of cases) {
    const active: readonly IAutoMovieSecondaryChain.ICollider[] = [collider];
    const inactive: readonly IAutoMovieSecondaryChain.ICollider[] = [];
    const result = AutoMovieEngineMotionSecondary.prepare({
      root: point,
      joints: [
        { tip, frequency: 1, damping: 0.5, gravity: 0, radius: jointRadius },
      ],
      anchor: (): IAutoMovieTransform => anchor,
      colliders: (t: number): readonly IAutoMovieSecondaryChain.ICollider[] =>
        t < 1 ? active : inactive,
      start: 0,
      end: 2,
      step: 0.5,
    });
    if (!result.success) throw new Error(result.reason);
    const chain: IAutoMovieSecondaryChain.IPrepared = result.value;
    for (const t of [1.5, 0.5, 1.5, 0.5])
      TestValidator.predicate(
        `the ${collider.type} tip at ${t} s`,
        vclose(chain.sample(t).segments[0]!.tip, t < 1 ? rim : tip, 1e-12),
      );
  }
}

interface ICase {
  collider: IAutoMovieSecondaryChain.ICollider;
  rim: IAutoMovieVector3;
}
