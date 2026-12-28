import type { IAutoMovieBodySet, IAutoMovieResolvedSet, IAutoMovieRig, IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { acceptStaged } from "../test/acceptStaged";
import { stageSixLegged } from "../test/stageSixLegged";
import { readStaging } from "./readStaging";

/** Read a meeting of two groups of the walker and its ground. */
function meet(a: IAutoMovieBodySet, b: IAutoMovieBodySet): ReturnType<typeof readStaging> {
  const start = { type: "instant", id: "start" } as const;
  const staging: IAutoMovieStaging = stageSixLegged([
    { ...start, at: { type: "second", second: 0 } },
    { type: "meeting", id: "apart", during: { type: "interval", from: start, to: null }, a, b, law: { type: "clear", margin: 0.01 } },
  ]);
  return readStaging({
    staging,
    rigs: Object.fromEntries(staging.bodies.map(({ id, rig }) => [id, acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: rig as IAutoMovieRig }))])),
  });
}

const setsOf = (a: IAutoMovieBodySet, b: IAutoMovieBodySet): readonly IAutoMovieResolvedSet[] => acceptStaged(meet(a, b)).statements[1]!.sets;
const part = (name: string): IAutoMovieBodySet.IPart => ({ body: "walker", part: name });
const GROUND: IAutoMovieBodySet = { bodies: ["ground"] };

describe("A group of solids", (): void => {
  test("counts a body and a part that are named again once", (): void => {
    const [whole] = setsOf({ bodies: ["walker", "ground", "walker"] }, { bodies: [] });
    assert.deepEqual(whole!.parts.map(({ body, links }) => [body, links.length]), [[1, 13], [0, 1]]);

    const [parts] = setsOf({ bodies: ["walker", "walker", "walker"], only: ["lower-0", "lower-3", "lower-0"].map(part) }, GROUND);
    assert.deepEqual(parts, setsOf({ bodies: ["walker"], only: ["lower-0", "lower-3"].map(part) }, GROUND)[0]);
    assert.equal(parts!.parts.length, 1);
    assert.equal(parts!.parts[0]!.links.length, 2);
  });

  test("tells once of a body that is named again, unknown or on both sides", (): void => {
    const unknown = meet({ bodies: ["walker", "nobody", "nobody"] }, GROUND);
    assert.ok(!unknown.success);
    assert.deepEqual(unknown.errors.map(({ kind, segments }) => [kind, segments]), [["reference", ["statements", 1, "a", "bodies", 1]]]);

    const shared = meet({ bodies: ["walker", "walker"] }, { bodies: ["walker", "walker"], only: [part("lower-0")] });
    assert.ok(!shared.success);
    assert.deepEqual(shared.errors.map(({ kind, segments }) => [kind, segments]), [["conflict", ["statements", 1, "b"]]]);
  });
});
