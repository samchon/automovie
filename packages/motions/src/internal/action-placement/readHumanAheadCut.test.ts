import type {
  IAutoMovieIntent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPlaying,
} from "@automovie/interface";

import { standingPerformanceState } from "../../../../../tooling/test-runner/src/support/motions/standingPerformanceState";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readHumanAheadCut } from "./readHumanAheadCut";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import { indexHumanPerformanceView } from "../../../../../tooling/test-runner/src/support/motions/indexHumanPerformanceView";

describe("readHumanAheadCut", () => {
  test("cuts at the action's own event or share with the next action's plant", async () => {
    const { state } = await standingPerformanceState();
    const stand: IAutoMovieMotionHumanPlaying = state.people[0]!.intended[0]!
      .parameters!.playing as IAutoMovieMotionHumanPlaying;
    const plant: IAutoMovieMotionHumanActionContext.IPlant = {
      prop: "sword",
      end: "tip",
      lean: 0.2,
    };
    function intent(playing: IAutoMovieMotionHumanPlaying): IAutoMovieIntent {
      return { subject: "actor", capability: playing.name, parameters: { playing } };
    }
    const wave: IAutoMovieIntent = intent({ ...stand, name: "wave" });
    const self: IHumanPerformanceState = indexHumanPerformanceView({
      ...state,
      people: [
        {
          ...state.people[0]!,
          intended: [wave, intent({ ...stand, name: "draw", plant }), wave],
        },
      ],
    });
    function cut(until: IAutoMovieIntent.IUntil | undefined, ordinal: number) {
      return readHumanAheadCut(
        self,
        { ...wave, ...(until === undefined ? {} : { until }) },
        ordinal,
      );
    }

    assert.deepEqual(cut({ type: "event", event: "peak" }, 0), {
      event: "peak",
      plant,
    });
    assert.deepEqual(cut({ type: "share", ratio: 0.5 }, 1), { ratio: 0.5 });
    assert.deepEqual(cut({ type: "share", ratio: 0.25 }, 2), { ratio: 0.25 });
    assert.equal(cut(undefined, 0), undefined);
    assert.equal(
      cut({ type: "anchor-event", of: "bell", event: "ring" }, 0),
      undefined,
    );
    assert.equal(
      cut(
        {
          type: "proximity",
          proximity: {
            effector: "palmRight",
            target: { kind: "point", frame: "world", at: { x: 0, y: 0, z: 0 } },
            distance: 0,
          },
        },
        0,
      ),
      undefined,
    );
  });
});
