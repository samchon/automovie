import type {
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanSharedCarry,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { testAffordance } from "../../../../../../tooling/test-runner/src/support/motions/testAffordance";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import { indexSharedCarry } from "./indexSharedCarry";

type IEpisode = IAutoMovieMotionHumanSharedCarry.IPreparedEpisode;
type IPropState = IAutoMovieMotionHumanPerformanceState.IPropState;

/** The props as placement indexes them, each subject at its slot. */
function placed(props: IPropState[]): Pick<IHumanPerformanceState, "props" | "index"> {
  return {
    props,
    index: {
      people: new Map(),
      props: new Map(props.map(({ prop }, slot: number): [string, number] => [prop.subject, slot])),
      anchors: new Map(),
      actions: new Map(),
    },
  };
}

describe("indexSharedCarry", () => {
  test("orders the episodes and retains an independently owned settled prop frame", () => {
    const reads: number[] = [];
    const later = carry(5);
    const earlier: IEpisode = { ...carry(0), frame: (time) => {
      reads.push(time);
      return frame(time);
    } };
    const state = propState();
    indexSharedCarry(input([later, earlier]), placed([state]));

    assert.deepEqual(reads, [2]);
    assert.deepEqual(state.sharedCarry.map(({ start }) => start), [0, 5]);
    const first = state.sharedCarry[0]!;
    assert.equal(first.frame(1.5).position.x, 1.5);
    const settled = first.frame(2);
    settled.position.x = 99;
    assert.equal(first.frame(2.5).position.x, 2);
    assert.equal(first.frame(1).position.x, 1);
    assert.deepEqual(reads, [2, 1.5, 1]);
  });

  test("rejects a fixed prop and a pair of roles that do not name distinct handles", () => {
    const episode = carry(0);
    assert.throws(() => indexSharedCarry(input([episode]), placed([propState(true)])), {
      axis: "sharedCarry.carton", kind: "parameter",
    });
    const [first, second] = episode.roles;
    assert.throws(() => indexSharedCarry(input([{
      ...episode, roles: [first, { ...second, handle: first.handle }],
    }]), placed([propState()])), {
      axis: "sharedCarry.carton", kind: "parameter",
    });
  });

  test("rejects a grip that releases before settling and consecutive episodes sharing an endpoint", () => {
    const episode = carry(0);
    const [first, second] = episode.roles;
    assert.throws(() => indexSharedCarry(input([{
      ...episode, roles: [first, { ...second, end: 1.5 }],
    }]), placed([propState()])), { axis: "sharedCarry.carton", kind: "parameter" });

    assert.throws(() => indexSharedCarry(input([episode, carry(3)]), placed([propState()])), {
      axis: "sharedCarry.carton", kind: "parameter",
    });
  });
});

function input(sharedCarry: readonly IEpisode[]): IAutoMovieMotionHumanPerformance.IInput {
  return {
    seed: "carry-test",
    performers: [performer("a"), performer("b")],
    composition: { type: "sequence", parts: [] },
    sharedCarry,
  };
}

function performer(subject: string): IAutoMovieMotionHumanPerformer {
  return {
    subject,
    get body(): never {
      throw new Error("Indexing shared carry requires role ids, not performer anatomy");
    },
    at: { x: 0, y: 0, z: 0 },
    yaw: 0,
    proficiency: { type: "level", level: "trained" },
  };
}

function frame(x: number): IAutoMovieRigidTransform {
  return { position: { x, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}

function carry(start: number): IEpisode {
  return {
    prop: "carton",
    start,
    settled: start + 2,
    end: start + 3,
    frame,
    roles: [
      { subject: "a", hand: "right", handle: "left", anchor: `a-${start}`, start, end: start + 3 },
      { subject: "b", hand: "left", handle: "right", anchor: `b-${start}`, start: start + 1, end: start + 3 },
    ],
  };
}

function propState(fixed = false): IPropState {
  return {
    prop: {
      subject: "carton",
      frame: frame(0),
      points: {},
      fixed,
      affordances: [
        testAffordance("left", "handle", { x: -0.5, y: 0, z: 0 }),
        testAffordance("right", "handle", { x: 0.5, y: 0, z: 0 }),
      ],
    },
    frame,
    sharedCarry: [],
    tethered: [],
    writers: () => [],
    travel: () => undefined,
    flights: () => [],
  };
}
