import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { entryState } from "./entryState";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("entryState", () => {
  test("returns undefined for an absent entry and extracts comparable kinematics without closures", async () => {
    assert.equal(entryState(undefined), undefined);

    const body: IAutoMovieMotionHumanBody = await BODY;
    const context = motionActionContext(body, {}, { holds: { right: "cup" } });
    const snapshot = entryState(context.entry);
    assert.ok(Array.isArray(snapshot));
    assert.equal(snapshot.length, 15);
    assert.equal(snapshot[0], context.entry.time);
    assert.equal(snapshot[8], context.entry.holds);
    // Two entries with identical kinematics and metadata yield structurally equal snapshots.
    assert.deepEqual(
      entryState(context.entry),
      entryState({ ...context.entry }),
    );
    // Changing holds changes the snapshot.
    assert.notDeepEqual(
      entryState(context.entry),
      entryState({ ...context.entry, holds: { left: "cup" } }),
    );
  });
});
