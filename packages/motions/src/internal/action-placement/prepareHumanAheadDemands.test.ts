import type {
  IAutoMovieIntent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanPlaying,
} from "@automovie/interface";

import { standingPerformanceState } from "../../../../../tooling/test-runner/src/support/motions/standingPerformanceState";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanAheadDemands } from "./prepareHumanAheadDemands";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import { indexHumanPerformanceView } from "../../../../../tooling/test-runner/src/support/motions/indexHumanPerformanceView";

/** An intent carrying a playing, as a chain stores it. */
function intent(playing: IAutoMovieMotionHumanPlaying): IAutoMovieIntent {
  return { subject: "actor", capability: playing.name, parameters: { playing } };
}

/** A demand that fails the test when the lookahead prepares it. */
function forbidden(prop: string): IAutoMovieMotionHumanPlaying.IDemand {
  return {
    prop,
    side: "right",
    prepare: () => assert.fail(`the demand on ${prop} is not the first match`),
  };
}

describe("prepareHumanAheadDemands", () => {
  test("prepares the first later naming playing's demand once and reads every candidate", async () => {
    const { state, context } = await standingPerformanceState();
    const stand: IAutoMovieMotionHumanPlaying = state.people[0]!.intended[0]!
      .parameters!.playing as IAutoMovieMotionHumanPlaying;
    const prepared: Pick<IAutoMovieMotionHumanActionContext, "offset">[] = [];
    const read: IAutoMovieMotionHumanActionLaw.IGrip[] = [];
    const draw: IAutoMovieMotionHumanPlaying = {
      ...stand,
      name: "draw",
      params: { weapon: "sword" },
      demands: [
        {
          prop: "sword",
          side: "right",
          prepare: (earlier) => {
            prepared.push(earlier);
            return (grip) => {
              read.push(grip);
              return [];
            };
          },
        },
      ],
    };
    const sheathe: IAutoMovieMotionHumanPlaying = {
      ...stand,
      name: "sheathe",
      params: { weapon: "sword" },
      demands: [forbidden("sword")],
    };
    const self: IHumanPerformanceState = indexHumanPerformanceView({
      ...state,
      people: [
        {
          ...state.people[0]!,
          intended: [
            intent(stand),
            intent({ ...stand, name: "wave" }),
            intent(draw),
            intent(sheathe),
          ],
        },
      ],
    });
    function grip(x: number): IAutoMovieMotionHumanActionLaw.IGrip {
      return {
        prop: "sword",
        side: "right",
        posture: { ...context.entry.posture, root: { x, y: 0, z: 0 } },
        tool: () => assert.fail("the tool is not read ahead"),
      };
    }

    const demand = prepareHumanAheadDemands(self, context, 0)("sword", "right");
    assert.ok(demand !== undefined);
    const first = grip(0);
    const second = grip(2);
    assert.deepEqual(demand(first), []);
    assert.deepEqual(demand(second), []);
    assert.equal(prepared.length, 1);
    assert.equal(prepared[0], context);
    assert.equal(read.length, 2);
    assert.equal(read[0], first);
    assert.equal(read[1], second);
  });

  test("reads nothing for another hand, an unnamed prop or a first match without a demand", async () => {
    const { state, context } = await standingPerformanceState();
    const stand: IAutoMovieMotionHumanPlaying = state.people[0]!.intended[0]!
      .parameters!.playing as IAutoMovieMotionHumanPlaying;
    const left: IAutoMovieMotionHumanPlaying = {
      ...stand,
      name: "raise",
      params: {},
      demands: [{ ...forbidden("sword"), side: "left" }],
    };
    const carry: IAutoMovieMotionHumanPlaying = {
      ...stand,
      name: "carry",
      params: { carried: "shield" },
    };
    const self: IHumanPerformanceState = indexHumanPerformanceView({
      ...state,
      people: [
        {
          ...state.people[0]!,
          intended: [
            intent(stand),
            intent(left),
            intent(carry),
            intent({ ...stand, name: "brace", demands: [forbidden("shield")] }),
          ],
        },
      ],
    });

    const demands = prepareHumanAheadDemands(self, context, 0);
    assert.equal(demands("sword", "right"), undefined);
    assert.equal(demands("lamp", "right"), undefined);
    assert.equal(demands("shield", "right"), undefined);
  });

  test("looks only past the current ordinal", async () => {
    const { state, context } = await standingPerformanceState();
    const stand: IAutoMovieMotionHumanPlaying = state.people[0]!.intended[0]!
      .parameters!.playing as IAutoMovieMotionHumanPlaying;
    const self: IHumanPerformanceState = indexHumanPerformanceView({
      ...state,
      people: [
        {
          ...state.people[0]!,
          intended: [
            intent({ ...stand, demands: [forbidden("sword")] }),
            intent(stand),
          ],
        },
      ],
    });

    assert.equal(prepareHumanAheadDemands(self, context, 0)("sword", "right"), undefined);
  });
});
