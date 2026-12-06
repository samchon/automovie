import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import type { IHumanCustody } from "../../prop-custody/IHumanCustody";
import { prepareCustody } from "./prepareCustody";

describe("prepareCustody", () => {
  const grip: IAutoMovieMotionHumanPerformanceState.IGrip = {
    subject: "ann",
    side: "right",
    start: 1,
    end: 3,
  };

  test("reads the prepared custody, never taking a socket", () => {
    const asked: [number, boolean][] = [];
    const prepared: IHumanCustody = {} as IHumanCustody;
    const state: IAutoMovieMotionHumanPerformanceState.IPropState = {
      ...propState([grip]),
      custody: (t: number, takeSocket: boolean): IHumanCustody => {
        asked.push([t, takeSocket]);
        return prepared;
      },
    };
    const read: (t: number) => IHumanCustody = prepareCustody(placed(state), "box", state);
    assert.equal(read(2), prepared);
    assert.deepEqual(asked, [[2, false]]);
  });

  test("selects custody from the prop's grips while none is prepared", () => {
    const state: IAutoMovieMotionHumanPerformanceState.IPropState = propState([grip]);
    const read: (t: number) => IHumanCustody = prepareCustody(placed(state), "box", undefined);
    assert.equal(read(2).active, grip);
    assert.equal(read(4).active, undefined);
    assert.equal(read(4).released, grip);
  });
});

function propState(
  grips: IAutoMovieMotionHumanPerformanceState.IGrip[],
): IAutoMovieMotionHumanPerformanceState.IPropState {
  const frame: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  return {
    prop: { subject: "box", frame, points: {} },
    frame: (): IAutoMovieRigidTransform => frame,
    grips,
    sharedCarry: [],
    tethered: [],
    writers: () => [],
    travel: () => undefined,
    flights: () => [],
  };
}

function placed(state: IAutoMovieMotionHumanPerformanceState.IPropState): IHumanPerformanceState {
  return {
    people: [],
    props: [state],
    index: {
      people: new Map(),
      props: new Map([["box", 0]]),
      anchors: new Map(),
      actions: new Map(),
    },
  } as Pick<IHumanPerformanceState, "people" | "props" | "index"> as IHumanPerformanceState;
}
