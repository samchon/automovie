import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieStagingCondition, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IPlaygroundStaging } from "../structures/IPlaygroundStaging";
import type { IStagedComposition } from "../structures/IStagedComposition";
import { stageComposition } from "./stageComposition";

describe("stageComposition", (): void => {
  test("a person stands with the lowest end on its point of the floor", (): void => {
    const compiler = new AutoMovieCompiler();
    try {
      const { staging, declarations, findings } = stageComposition(
        "stands", { ...EMPTY, performers: [{ subject: "ana", body: "f1", x: 2, y: 0.5, z: -1, yaw: 0 }] }, [], compiler,
      );
      assert.deepEqual(findings, []);
      const [person] = declarations;
      assert(person?.type === "human");
      const rig = compiler.model.product(person, { type: "rig" });
      assert(rig.success);
      const { position } = staging.bodies.find(({ id }) => id === "ana")!.start!.place;
      assert.deepEqual([position.x, position.z], [2, -1]);
      const lowest: number = Math.min(...rig.value.ends!.map(({ rest }) => rest.position.y));
      assert(Math.abs(position.y + lowest - 0.5) < 1e-12);
    } finally {
      compiler.close();
    }
  });

  test("an act without a begin follows the last act that shares a body with it", (): void => {
    const { staging, acts } = staged({
      ...EMPTY, acts: [look("first", ["ana"]), look("other", ["ben"]), look("second", ["ana", "ben"]), { ...look("stated", ["ana"]), from: { type: "instant", id: "cue" } }],
    });
    assert.deepEqual(staging.statements.slice(1).map(beginOf), ["opens", "opens", "other/end", "cue"]);
    assert.deepEqual(acts.map(({ path }) => path), [["first"], ["other"], ["second"], ["stated"]]);
  });

  test("what cannot be staged is left out with a finding, and the rest is staged", (): void => {
    const { staging, acts, findings, omitted } = staged({
      ...EMPTY,
      performers: [{ subject: "nobody", body: "no such person", x: 0, z: 0, yaw: 0 }],
      objects: [{ subject: "thing", producer: "createNothing", x: 0, z: 0, yaw: 0 }],
      acts: [
        look("before", ["ana"]),
        { ...look("unknown", ["ana"]), name: "AutoMovieMotionReach.fly" },
        { ...look("inherited", ["ana"]), name: "AutoMovieMotionReach.toString" },
        { ...look("refused", ["ana"]), props: { get axis(): never { throw new Error("There is no axis."); } } },
        look("after", ["ana"]),
      ],
    });
    assert.deepEqual(omitted, ["nobody", "thing", "unknown", "inherited", "refused"]);
    for (const subject of omitted) assert(findings.some(({ location }) => location?.subject === subject), subject);
    assert.deepEqual(staging.bodies.map(({ id }) => id), ["ground"]);
    assert.deepEqual(acts.map(({ path }) => path.join("/")), ["before", "after"]);
    assert.equal(beginOf(staging.statements.at(-1)!), "before/end");
  });

  test("its length and what the scene expects stand in the staging", (): void => {
    const expected: IAutoMovieStagingCondition = {
      type: "condition", id: "stays", location: { file: "stageComposition.test.ts", line: 1, column: 1 }, required: true,
      when: { type: "moment", at: { type: "instant", id: "closes" } },
      that: { type: "within", measure: { type: "distance", from: { type: "world" }, to: { type: "body", body: "ground" } }, within: { most: 0 } },
    };
    const long: IStagedComposition = staged({ ...EMPTY, seconds: 3 }, [expected]);
    assert.deepEqual(long.staging.end, { type: "instant", id: "closes" });
    assert.equal(long.staging.statements.at(-1), expected);
    const open: IStagedComposition = staged(EMPTY);
    assert(!("end" in open.staging));
    assert.deepEqual(open.staging.statements.map(({ id }) => id), ["opens"]);
  });
});

const EMPTY: IPlaygroundStaging = { performers: [], objects: [], acts: [] };

function look(id: string, bodies: IPlaygroundStaging.IAct["bodies"]): IPlaygroundStaging.IAct {
  return {
    id, bodies, name: "AutoMovieMotionReach.look",
    props: {
      frame: { type: "body", body: bodies[0], frame: "head" }, axis: { x: 0, y: 0, z: 1 }, toward: { type: "world" }, within: 5,
      arrives: 0.4, lasts: 1,
    },
  };
}

/** The moment outside an act at which it begins. */
function beginOf(statement: IAutoMovieStagingStatement): string | undefined {
  assert(statement.type === "group");
  const begin = statement.statements.find(({ id }) => id === "begin");
  assert(begin?.type === "instant");
  const after = begin.bounds?.[0]?.after;
  assert(after?.type === "instant");
  return after.id.replace(/^(\.\.\/)+/, "");
}

function staged(composition: IPlaygroundStaging, expects: readonly IAutoMovieStagingCondition[] = []): IStagedComposition {
  const compiler = new AutoMovieCompiler();
  try {
    return stageComposition("test", composition, expects, compiler);
  } finally {
    compiler.close();
  }
}
