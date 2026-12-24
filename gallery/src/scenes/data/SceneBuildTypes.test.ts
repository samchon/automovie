import type {
  IAutoMovieMotionHumanPartKeepClear,
  IAutoMovieMotionHumanSeated,
} from "@automovie/interface";
import { AutoMovieMotionHumanObject } from "@automovie/motions";
import assert from "node:assert/strict";
import { test } from "vitest";

import { PlaygroundObjects } from "../../playground/package/PlaygroundObjects";
import { SceneBuild } from "./SceneBuild";
import type { SceneBuildTypes } from "./SceneBuildTypes";

/** The inputs of a law that no package has: it goes from seat to seat through openings. */
interface IMove {
  from: IAutoMovieMotionHumanSeated.ISeat;
  legs: readonly {
    to: IAutoMovieMotionHumanSeated.ISeat | "floor";
    openings?: readonly IAutoMovieMotionHumanPartKeepClear.IAperture[];
  }[];
  pause: Partial<Record<"before" | "after", number>>;
}

test("a placed object stands for a seat or an opening at any depth and under any name", () => {
  const move: SceneBuildTypes.ObjectReferences<IMove> = {
    from: SceneBuild.seat("car", "driverSeat"),
    legs: [{ to: { $seat: "car", id: "passengerSeat" }, openings: [{ $aperture: "washer", id: "drumAperture" }] }],
    pause: { before: 0.5 },
  };
  // @ts-expect-error Everything in the record is optional as in a seat, but it is no seat.
  const wrong: SceneBuildTypes.ObjectReferences<IMove>["pause"] = { $seat: "car" };
  // @ts-expect-error An opening does not stand for a seat.
  const crossed: SceneBuildTypes.ObjectReferences<IMove>["from"] = { $aperture: "car" };
  assert.ok(wrong && crossed);

  const resolved = PlaygroundObjects.resolve({ ...move }, [
    SceneBuild.stock("car", "sedan", 0, 0),
    SceneBuild.object("washer", "createAppliance", "washingMachine", 3, 0),
  ]);
  assert.deepEqual(resolved.value, {
    from: AutoMovieMotionHumanObject.prepareSeat("car", "driverSeat"),
    legs: [{
      to: AutoMovieMotionHumanObject.prepareSeat("car", "passengerSeat"),
      openings: [AutoMovieMotionHumanObject.aperture("washer", "drumAperture")],
    }],
    pause: { before: 0.5 },
  });
});
