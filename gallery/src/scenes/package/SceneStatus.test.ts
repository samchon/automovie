import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import { SCENES } from "../SCENES";
import type { IScene } from "../structures/IScene";
import type { IScenePart } from "../structures/IScenePart";
import { SceneStatus } from "./SceneStatus";

/** The public standing action used by these scene records. */
const BOUND: string = "stand";
/** A one-performer composition calling the named actions. */
function composition(...names: string[]): IPlaygroundComposition {
  return {
    version: 3,
    seed: "status",
    performers: [
      {
        subject: "ada",
        body: "adult",
        x: 0,
        z: 0,
        yaw: 0,
        proficiency: "trained",
        actions: names.map(
          (name: string): IPlaygroundComposition.IAction => ({
            name,
            params: {},
          }),
        ),
      },
    ],
    mutuals: [],
  };
}

/** A composed scene record with the given composition. */
function scene(made: IPlaygroundComposition): IScene {
  const base: IScene | undefined = SCENES.find(({ composition }) => composition !== null);
  assert.ok(base, "the catalog contains a composed scene");
  return { ...base, composition: made };
}

describe("SceneStatus.flaws", () => {
  /**
   * Every scene record composes only what the packages ship.
   *
   * A take changes only a scene's seed, bodies and skill, so a record whose
   * composition resolves resolves in every take. A record that names a
   * removed template, mutual or archetype fails here, naming each record and
   * flaw, instead of leaving the bake to find it.
   */
  test("finds no flaw in any scene record", () => {
    assert.equal(new Set(SCENES.map(({ id }) => id)).size, SCENES.length, "every scene owns its route");
    const offenders: string[] = SCENES.flatMap((record: IScene): string[] => {
      const found: string[] = SceneStatus.flaws(record);
      return found.length === 0 ? [] : [`${record.id}: ${found.join("; ")}`];
    });
    assert.deepEqual(offenders, []);
  });

  test("a composed scene owns a take and a planned scene names a tracked limit", () => {
    const record: IScene = scene(composition(BOUND));
    assert.deepEqual(SceneStatus.flaws(record), []);
    assert.deepEqual(SceneStatus.flaws({ ...record, takes: [] }), [
      "a composed scene must publish at least one take",
    ]);
    assert.deepEqual(SceneStatus.flaws({ ...record, needs: [], composition: null }), [
      "a planned scene cannot publish a take",
      "a planned scene needs a tracked limit",
    ]);
    assert.deepEqual(SceneStatus.flaws({ ...record, composition: null, takes: [], needs: [9001] }), []);
  });

  test("a scene of parts plays, and names each case that nobody stages", () => {
    const part = (name: string): IScenePart => ({ id: name, plays: { type: "case", name, person: "f-average" } });
    const record: IScene = { ...scene(composition()), composition: null, parts: [part("exercise-wall-sit"), part("removed")] };
    assert.equal(SceneStatus.of(record).kind, "plays");
    assert.deepEqual(SceneStatus.flaws(record), ['no staged case has the name "removed"']);
  });

  test("names each unshipped command of a composed scene", () => {
    const found: string[] = SceneStatus.flaws(scene(composition(BOUND, "unshipped", "removed")));
    assert.equal(found.length, 2, found.join("; "));
    assert.ok(found[0]!.includes('"unshipped"'));
    assert.ok(found[1]!.includes('"removed"'));
  });
});

describe("SceneStatus.lacks", () => {
  /**
   * A template nested under another action's `over`, a mutual and an
   * archetype producer the packages do not export are each reported once,
   * beside an exported template that is not.
   */
  test("names each missing template, mutual and archetype once", () => {
    const made: IPlaygroundComposition = {
      ...composition(),
      performers: [
        {
          ...composition().performers[0]!,
          actions: [
            {
              name: BOUND,
              params: {},
              over: [{ name: "removedTemplate", params: {} }],
            },
            { name: "removedTemplate", params: {} },
          ],
        },
      ],
      mutuals: [{ name: "removedMutual", cast: {}, params: {} }],
      objects: [
        { subject: "thing", producer: "createRemovedThing", x: 1, z: 0, yaw: 0 },
      ],
    };
    const missing: string[] = SceneStatus.lacks(made);
    assert.equal(missing.length, 3, missing.join("; "));
    for (const name of ["removedTemplate", "removedMutual", "createRemovedThing"])
      assert.equal(
        missing.filter((line: string): boolean => line.includes(name)).length,
        1,
        `${name} in ${missing.join("; ")}`,
      );
    assert.ok(
      missing.every((line: string): boolean => !line.includes(`"${BOUND}"`)),
    );
  });
});

describe("SceneStatus.untracked", () => {
  /**
   * A planned scene waits only on an open issue: a closed issue tracks
   * nothing, and neither does a pull request, open or merged.
   */
  test("passes only an open issue", () => {
    assert.equal(SceneStatus.untracked(4900, { state: "open" }), null);
    assert.equal(
      SceneStatus.untracked(4900, { state: "closed" }),
      "#4900 is closed",
    );
    for (const state of ["open", "closed"])
      assert.equal(
        SceneStatus.untracked(3528, { state, pull_request: {} }),
        "#3528 is a pull request",
      );
  });
});
