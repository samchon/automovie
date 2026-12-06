import type {
  IAutoMovieCollisionActor,
  IAutoMovieSkeletonTopology,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareValidationPose } from "./prepareValidationPose";

describe("prepareValidationPose", (): void => {
  test("a motion that cannot be prepared refuses at the first pose read, not before", (): void => {
    const actor = {
      motion: { id: "broken", duration: Number.NaN, channels: null },
      skeleton: { bones: [] },
      jointAxes: undefined,
      restFrames: undefined,
    } as unknown as Pick<IAutoMovieCollisionActor, "motion" | "skeleton" | "jointAxes" | "restFrames">;
    const topology = { reachableBones: [] } as unknown as IAutoMovieSkeletonTopology;
    let read: ((t: number) => unknown) | undefined;
    assert.doesNotThrow((): void => {
      read = prepareValidationPose(actor, topology);
    });
    assert.throws((): unknown => read!(0));
    assert.throws((): unknown => read!(1));
  });
});
