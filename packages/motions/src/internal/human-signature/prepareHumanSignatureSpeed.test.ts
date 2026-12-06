import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanSignature,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanSignatureSpeed } from "./prepareHumanSignatureSpeed";

test("reads the shared neighbours of a joint speed window once and in order", () => {
  const observed: number[] = [];
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const reader: IAutoMovieMotionHumanSignature.IBones = {
    subject: "subject",
    motion: {
      end: 1,
      bones(subject) {
        assert.equal(subject, "subject");
        return (second) => {
          observed.push(second);
          const resolved: (IAutoMovieResolvedBone | undefined)[] = [];
          resolved[AutoMovieEngineBoneIndex.head] = {
            bone: "head",
            localRotation: identity,
            worldPosition: { x: 2 * second, y: 0, z: 0 },
            worldRotation: identity,
          };
          return resolved;
        };
      },
    },
  };

  const peak = prepareHumanSignatureSpeed(reader, "head");
  assert.deepEqual(observed, []);
  assert.equal(peak(0, 3 / 240), 2);
  assert.deepEqual(observed, [0, 1 / 240, 1 / 120, 1 / 80, 1 / 60]);
});

test("returns zero without sampling when no joint speed window fits", () => {
  const reader: IAutoMovieMotionHumanSignature.IBones = {
    subject: "subject",
    motion: {
      end: 0.001,
      bones: () => () => assert.fail("a central difference cannot fit"),
    },
  };

  const peak = prepareHumanSignatureSpeed(reader, "head");
  assert.equal(peak(0, reader.motion.end), 0);
});
