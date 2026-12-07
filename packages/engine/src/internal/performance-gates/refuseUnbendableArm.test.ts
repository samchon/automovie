import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { refuseUnbendableArm } from "./refuseUnbendableArm";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

function bone(
  name: AutoMovieHumanoidBone,
  parent: AutoMovieHumanoidBone | null,
  x: number,
  y: number,
  z: number,
): IAutoMovieBone {
  return {
    bone: name,
    parent,
    rest: { translation: { x, y, z }, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } },
    constraint: null,
  };
}

describe("refuseUnbendableArm", (): void => {
  test("files a diagnostic only for performers whose elbow flexion axis is collinear with the forearm", (): void => {
    // Valid bendable left arm along +X (elbow flexion defaults to +Z or orthogonal axis).
    const bendable: IAutoMovieSkeleton = {
      id: "human",
      bones: [
        bone("hips", null, 0, 1, 0),
        bone("leftUpperArm", "hips", 0.2, 0.4, 0),
        bone("leftLowerArm", "leftUpperArm", 0.3, 0, 0),
        bone("leftHand", "leftLowerArm", 0.25, 0, 0),
      ],
    };
    // Unbendable arm where hand offset from elbow lies purely along the elbow's declared flexion axis (+Z).
    const unbendable: IAutoMovieSkeleton = {
      id: "rigid",
      bones: [
        bone("hips", null, 0, 1, 0),
        bone("leftUpperArm", "hips", 0.2, 0.4, 0),
        {
          ...bone("leftLowerArm", "leftUpperArm", 0, 0, 0.3),
          axes: {
            flexion: { x: 0, y: 0, z: 1 },
            abduction: { x: 1, y: 0, z: 0 },
            twist: { x: 0, y: 1, z: 0 },
          },
        },
        bone("leftHand", "leftLowerArm", 0, 0, 0.25),
      ],
    };

    const rigs = new Map<string, IAutoMovieSkeleton | null>([
      ["ada", bendable],
      ["prop", null],
      ["statue", unbendable],
    ]);
    const out = new AutoMovieEngineViolationCollector();
    refuseUnbendableArm(
      {
        skeleton: (id: string) => rigs.get(id) ?? null,
        out,
      },
      "left",
      "$input.beats[0]",
      ["ada", "prop", "statue"],
    );

    assert.equal(out.items.length, 1);
    assert.equal(out.items[0]!.path, "$input.beats[0]");
    assert.ok(out.items[0]!.expected.includes("statue"));
  });
});
