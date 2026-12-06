import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieSceneCollision } from "@automovie/interface";

import { prepareGroups } from "./prepareGroups";

const envelope = (x: number): IAutoMovieSceneCollision.IPart["geometry"] => ({
  kind: "envelope",
  bounds: { min: { x, y: 0, z: 0 }, max: { x: x + 0.5, y: 0.5, z: 0.5 } },
});

describe("prepareGroups", (): void => {
  test("groups parts by their managed group, records unbounded parts and sorts by min x", (): void => {
    const unbounded: string[] = [];
    const proxies: string[] = [];
    const internal = new Map<string, IAutoMovieSceneCollision.IGroup>();
    const group: IAutoMovieSceneCollision.IGroup = { id: "g", kind: "rigid-assembly" };
    const groups = prepareGroups(
      [
        { id: "z", group, geometry: envelope(2) },
        { id: "solo", geometry: envelope(0) },
        { id: "y", group, geometry: envelope(3) },
        { id: "void", geometry: null },
      ],
      true,
      unbounded,
      proxies,
      internal,
    );
    assert.deepEqual(groups.map(({ id }) => id), ["part\0solo", "rigid-assembly\0g"]);
    assert.deepEqual(groups[1]!.parts.map(({ source }) => source.id), ["y", "z"]);
    const margin: number = 2 ** -18 * 3.5;
    assert.equal(groups[1]!.bounds.min.x, 2 - 2 ** -18 * 2.5);
    assert.equal(groups[1]!.bounds.max.x, 3.5 + margin);
    assert.equal(groups[0]!.regions, undefined);
    assert.deepEqual(unbounded, ["void"]);
    assert.deepEqual(proxies, []);
    assert.deepEqual([...internal], [["rigid-assembly\0g", group]]);
  });

  test("leaves regions unrefined when refinement is off", (): void => {
    const groups = prepareGroups([{ id: "a", geometry: envelope(0) }], false, [], [], new Map());
    assert.equal(groups[0]!.regions, null);
  });

  test("rejects duplicate part ids and a region outside a group", (): void => {
    assert.throws(() => prepareGroups([{ id: "a", geometry: null }, { id: "a", geometry: null }], true, [], [], new Map()));
    assert.throws(() => prepareGroups([{ id: "a", region: "r", geometry: null }], true, [], [], new Map()));
  });
});
