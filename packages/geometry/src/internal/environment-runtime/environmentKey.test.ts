import type { IAutoMovieModelReader } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IPathTree } from "../path-tree/IPathTree";
import { digestTestContent } from "../test/model/digestTestContent";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import { environmentKey } from "./environmentKey";

/** Build a traced Map that records how many entries its iterator has yielded so far. */
function tracedMap<K, V>(entries: readonly (readonly [K, V])[], onYield: () => void): Map<K, V> {
  const map = new Map<K, V>(entries);
  const original = map[Symbol.iterator].bind(map);
  Object.defineProperty(map, Symbol.iterator, {
    value: function* () {
      for (const pair of original()) {
        onYield();
        yield pair;
      }
    },
  });
  return map;
}

describe("environmentKey", (): void => {
  test("populates name-tree edges and poses directly without staging arrays and tracks pose changes", (): void => {
    let poseYields: number = 0;
    let yieldsAtFirstStateRead: number = -1;
    const poseEntries = [
      ["a", { get state(): IAutoMovieModelReader.IState { if (yieldsAtFirstStateRead < 0) yieldsAtFirstStateRead = poseYields; return { j: [1] }; } }],
      ["b", { state: { j: [2] } }],
      ["c", { state: { j: [3] } }],
    ] as const;
    const makeModel = (
      id: string,
      poses: ReadonlyMap<string, { readonly state?: IAutoMovieModelReader.IState }>,
      onRead?: () => void,
    ): IEnvironmentInput.IModel => ({
      get publication() {
        onRead?.();
        return { key: id + "-key", model: { id, name: id + "-name" } };
      },
      joints: [],
      laws: [],
      poses,
    }) as unknown as IEnvironmentInput.IModel;

    let edgeYields: number = 0;
    let yieldsAtFirstChildRead: number = -1;
    const poses = tracedMap(poseEntries, () => { ++poseYields; });
    const leaf0: IPathTree<string, IEnvironmentInput.IModel> = {
      value: makeModel("m0", poses, () => { if (yieldsAtFirstChildRead < 0) yieldsAtFirstChildRead = edgeYields; }),
      next: new Map(),
    };
    const leaf1: IPathTree<string, IEnvironmentInput.IModel> = {
      value: makeModel("m1", new Map([["p", { state: { k: [0] } }]])),
      next: new Map(),
    };
    const leaf2: IPathTree<string, IEnvironmentInput.IModel> = {
      value: makeModel("m2", new Map()),
      next: new Map(),
    };
    const branch: IPathTree<string, IEnvironmentInput.IModel> = {
      next: tracedMap([["e0", leaf0], ["e1", leaf1], ["e2", leaf2]], () => { ++edgeYields; }),
    };
    const models: IPathTree<string, IEnvironmentInput.IModel> = {
      next: new Map([["entry", branch]]),
    };
    const input = {
      source: { type: "environment", id: "yard", entries: [] },
      scope: [],
      models,
    } as unknown as IEnvironmentInput;

    const keyed = environmentKey(input) as {
      readonly models: IPathTree<string, { readonly id: string; readonly poses: ReadonlyMap<string, IAutoMovieModelReader.IState | undefined> }>;
    };
    // Streaming directly into Map reads each entry before advancing past all siblings.
    assert.equal(yieldsAtFirstChildRead, 1);
    assert.equal(yieldsAtFirstStateRead, 1);
    const outBranch = keyed.models.next.get("entry")!;
    assert.deepEqual([...outBranch.next.keys()], ["e0", "e1", "e2"]);
    assert.deepEqual([...outBranch.next.get("e0")!.value!.poses.keys()], ["a", "b", "c"]);

    // Control: changing a pose value changes the resulting digest.
    const d1: string = digestTestContent(keyed);
    const changedPoses = new Map([["a", { state: { j: [9] } }], ["b", { state: { j: [2] } }], ["c", { state: { j: [3] } }]]);
    const d2: string = digestTestContent(environmentKey({
      ...input,
      models: {
        next: new Map([["entry", {
          next: new Map([["e0", { value: makeModel("m0", changedPoses), next: new Map() }], ["e1", leaf1], ["e2", leaf2]]),
        }]]),
      },
    }));
    assert.notEqual(d1, d2);
    const keyedControl = (name: string): string => digestTestContent(environmentKey({
      ...input,
      models: {
        next: new Map([["entry", {
          value: { ...makeModel("cab", new Map()), controls: { open: name } },
          next: new Map(),
        }]]),
      },
    }));
    assert.notEqual(keyedControl("left"), keyedControl("right"));
  });
});
