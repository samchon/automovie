import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSegment,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { standingPerformanceState } from "../test/motions/standingPerformanceState";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import { prepareHumanPerformanceRest } from "./prepareHumanPerformanceRest";

const PLACE: IAutoMovieRigidTransform = {
  position: { x: 1, y: 0.4, z: -2 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

describe("prepareHumanPerformanceRest", () => {
  test("certifies rest strictly before the earliest grip, launch, or articulation writer, allows sharedCarry start instant, and denies tethered or callback props", async () => {
    const box: IAutoMovieMotionHumanProp = {
      subject: "box",
      frame: PLACE,
      points: {},
    };
    const { state: base } = await standingPerformanceState([box]);
    const boxState: IAutoMovieMotionHumanPerformanceState.IPropState =
      base.props[0]!;
    const person: IAutoMovieMotionHumanSegment.IPerson = base.people[0]!;

    const untouchedRest = prepareHumanPerformanceRest(base, "box");
    assert.equal(untouchedRest(0), true);
    assert.equal(untouchedRest(10), true);

    const grippedState: IHumanPerformanceState = {
      ...base,
      props: [
        {
          ...boxState,
          grips: [{ subject: "actor", side: "right", start: 1.2, end: 2.0 }],
        },
      ],
    };
    const grippedRest = prepareHumanPerformanceRest(grippedState, "box");
    assert.equal(grippedRest(1.19), true);
    assert.equal(grippedRest(1.2), false);

    const writerState: IHumanPerformanceState = {
      ...base,
      props: [
        {
          ...boxState,
          writers: () => [
            {
              articulation: "lid",
              leader: "lid",
              start: 0.8,
              end: 1.5,
              travel: (): number => 0,
            },
          ],
        },
      ],
    };
    const writerRest = prepareHumanPerformanceRest(writerState, "box");
    assert.equal(writerRest(0.79), true);
    assert.equal(writerRest(0.8), false);
    assert.equal(writerRest(3), false);
    assert.equal(writerRest(3, 0.7), false);
    assert.equal(writerRest(3, 1.49), false);
    assert.equal(writerRest(3, 1.5), true);
    assert.equal(writerRest(3, 2), true);
    assert.equal(writerRest(3, 4), false);
    assert.equal(grippedRest(3, 2), false);

    const sharedState: IHumanPerformanceState = {
      ...base,
      props: [
        {
          ...boxState,
          sharedCarry: [
            {
              prop: "box",
              start: 1.5,
              settled: 2.0,
              end: 2.5,
              frame: (): IAutoMovieRigidTransform => PLACE,
              roles: [
                {
                  subject: person.performer.subject,
                  hand: "right",
                  handle: "right",
                  anchor: "a",
                  start: 1.5,
                  end: 2.5,
                },
                {
                  subject: "partner",
                  hand: "left",
                  handle: "left",
                  anchor: "b",
                  start: 1.5,
                  end: 2.5,
                },
              ],
            },
          ],
        },
      ],
    };
    const sharedRest = prepareHumanPerformanceRest(sharedState, "box");
    assert.equal(sharedRest(1.5), true);
    assert.equal(sharedRest(1.51), false);

    const callbackState: IHumanPerformanceState = {
      ...base,
      props: [
        {
          ...boxState,
          prop: { ...box, motion: (): IAutoMovieRigidTransform => PLACE },
        },
      ],
    };
    assert.equal(prepareHumanPerformanceRest(callbackState, "box")(0), false);
  });
});
