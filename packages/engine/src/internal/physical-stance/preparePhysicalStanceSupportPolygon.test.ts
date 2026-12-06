import type { IAutoMovieFootfallPattern, IAutoMoviePhysicalProfile, IAutoMovieVector3 } from "@automovie/interface";

import { PhysicalModelFixtures } from "../../../../../tooling/test-runner/src/support/engine/PhysicalModelFixtures";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalStanceSupportPolygon } from "./preparePhysicalStanceSupportPolygon";

describe("preparePhysicalStanceSupportPolygon", () => {
  // A box sole 0.1 m wide, 0.16 m long and 0.02 m tall on a quadrupod's first
  // support; the margin is 0.02 m (Koolen et al., Section III-B).
  const [WIDTH, LENGTH, HEIGHT] = [0.05, 0.08, 0.02];
  const bone: string = "support-0";
  const base: IAutoMoviePhysicalProfile = PhysicalModelFixtures.quadrupod();
  const corners: IAutoMovieVector3[] = [];
  for (const x of [-WIDTH, WIDTH]) for (const y of [0, HEIGHT]) for (const z of [-LENGTH, LENGTH]) corners.push({ x, y, z });
  const profile: IAutoMoviePhysicalProfile = {
    ...base,
    segments: base.segments.map((segment) =>
      segment.bone === bone
        ? {
            ...segment,
            shapes: [
              {
                id: "sole",
                material: segment.shapes[0]!.material,
                transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
                kind: "hull" as const,
                points: corners,
              },
            ],
          }
        : segment,
    ),
  };
  const limb: IAutoMovieFootfallPattern.ILimb = {
    bone,
    chain: [bone],
    phase: 0,
    duty: 0.5,
    offset: { forward: 0, left: 0 },
    stride: [{ speed: 0, length: 0 }],
  };
  const polygon = preparePhysicalStanceSupportPolygon(profile, [limb], 0);
  const key = (p: IAutoMovieVector3): string => `${Math.round(p.x * 1e9) / 1e9},${Math.round(p.z * 1e9) / 1e9}`;

  test("shrinks the hull of the bearing faces by the margin", () => {
    const flat = polygon({ [bone]: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } });
    assert.deepEqual(flat.map(key).sort(), ["-0.03,-0.06", "-0.03,0.06", "0.03,-0.06", "0.03,0.06"]);
  });

  test("follows the posed foot", () => {
    const moved = polygon({ [bone]: { position: { x: 1, y: 0, z: 2 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } });
    assert.deepEqual(moved.map(key).sort(), ["0.97,1.94", "0.97,2.06", "1.03,1.94", "1.03,2.06"]);
  });
});
