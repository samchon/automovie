import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import { prepareProp } from "./prepareProp";

describe("prepareProp", () => {
  test("reads the declared prop's frame at the asked film second", () => {
    const seconds: number[] = [];
    const state: IAutoMovieMotionHumanPerformanceState.IPropState = {
      prop: { subject: "box", frame: at(0), points: {} },
      frame: (t: number): IAutoMovieRigidTransform => {
        seconds.push(t);
        return at(t);
      },
      sharedCarry: [],
      tethered: [],
      writers: () => [],
      travel: () => undefined,
      flights: () => [],
    };
    const read: (t: number) => IAutoMovieRigidTransform = prepareProp(
      {
        props: [state],
        index: {
          people: new Map(),
          props: new Map([["box", 0]]),
          anchors: new Map(),
          actions: new Map(),
        },
      } as Pick<IHumanPerformanceState, "props" | "index"> as IHumanPerformanceState,
      "box",
    );
    assert.deepEqual(read(3), at(3));
    assert.deepEqual(read(1.5), at(1.5));
    assert.deepEqual(seconds, [3, 1.5]);
  });
});

function at(x: number): IAutoMovieRigidTransform {
  return { position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}
