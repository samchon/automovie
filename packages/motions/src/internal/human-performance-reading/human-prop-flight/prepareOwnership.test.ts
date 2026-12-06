import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPropFlight,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionPropLaunch,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { prepareOwnership } from "./prepareOwnership";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";

describe("prepareOwnership", () => {
  test("publishes each launch until a later grip or launch supersedes it, sweeping nothing", () => {
    const { self, state, swept } = scene();
    const ownership = prepareOwnership(self, state)!;
    assert.equal(ownership.launchAt(-0.1), undefined);
    assert.equal(ownership.launchAt(0), RELEASE);
    assert.equal(ownership.launchAt(0.8), RELEASE);
    assert.equal(ownership.launchAt(GRIP), undefined);
    assert.equal(ownership.launchAt(1.5), LATER);
    assert.equal(ownership.launchAt(0.8), RELEASE);
    assert.deepEqual(swept, []);
  });

  test("admits the swept flights once, through the caller's last probe", () => {
    const { self, state, swept } = scene();
    const ownership = prepareOwnership(self, state)!;
    const admitted = ownership.admit(GRIP);
    assert.deepEqual(swept, [GRIP]);
    for (const t of [0.5, 0, 0.9, 0.5, 0.874])
      assert.equal(admitted(t), t < GRIP ? RELEASE : undefined, `t=${t}`);
    assert.deepEqual(swept, [GRIP]);
  });

  test("leaves the live reader to a settled performance, an active flight or a nested sweep", () => {
    const settled = scene();
    settled.self.resolving = false;
    assert.equal(prepareOwnership(settled.self, settled.state), undefined);

    const active = scene();
    active.state.activeFlight = (() => undefined) as never;
    assert.equal(prepareOwnership(active.self, active.state), undefined);

    const nested = scene();
    nested.state.flying = [];
    assert.equal(prepareOwnership(nested.self, nested.state), undefined);
  });
});

interface IScene {
  self: IHumanPerformanceState;
  state: IAutoMovieMotionHumanPerformanceState.IPropState;
  swept: number[];
}

const GRIP: number = 0.875;
const RELEASE = { prop: "ball", time: 0 } as IAutoMovieMotionPropLaunch;
const LATER = { prop: "ball", time: 0 } as IAutoMovieMotionPropLaunch;

/**
 * A launcher releases the ball at 0 s in its first action and again at 1 s
 * in its second; a grip at 0.875 s takes the ball between them. The sweep
 * records each horizon it is asked through.
 */
function scene(): IScene {
  const swept: number[] = [];
  const launcher = {
    performer: { subject: "launcher" },
    segments: [segment(0, RELEASE), segment(1, LATER)],
    overlays: [],
  } as unknown as IAutoMovieMotionHumanSegment.IPerson;
  const self = {
    resolving: true,
    people: [launcher],
    schedule: { end: 0 },
  } as unknown as IHumanPerformanceState;
  const state = {
    prop: { subject: "ball" },
    grips: [{ subject: "launcher", side: "right", start: GRIP, end: 1 }],
    flights: (through: number = Infinity) => {
      swept.push(through);
      return [
        { launch: 0, supersededAt: GRIP, published: RELEASE },
      ] as unknown as IAutoMovieMotionHumanPropFlight.IFlight[];
    },
  } as unknown as IAutoMovieMotionHumanPerformanceState.IPropState;
  return { self, state, swept };
}

/** A one-second action from `offset` publishing `launch` at its start. */
function segment(
  offset: number,
  launch: IAutoMovieMotionPropLaunch,
): IAutoMovieMotionHumanSegment {
  return {
    offset,
    entryTime: offset,
    end: offset + 1,
    motion: { launches: [launch] },
  } as unknown as IAutoMovieMotionHumanSegment;
}
