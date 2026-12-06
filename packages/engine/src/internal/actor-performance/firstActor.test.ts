import type { IAutoMovieLaunchAction } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { firstActor } from "./firstActor";

function launch(actor: IAutoMovieLaunchAction["actor"]): IAutoMovieLaunchAction {
  return { actor } as IAutoMovieLaunchAction;
}

describe("firstActor", (): void => {
  test("returns a single actor as itself", (): void => {
    assert.equal(firstActor(launch("ana")), "ana");
  });

  test("returns the first of a group and null for an empty group", (): void => {
    assert.equal(firstActor(launch(["bo", "ana"])), "bo");
    assert.equal(firstActor(launch([])), null);
  });
});
