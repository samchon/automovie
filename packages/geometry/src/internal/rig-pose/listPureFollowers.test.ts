import type {
  IAutoMovieRig,
  IAutoMovieRigFreedom,
  IAutoMovieRigLink,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { openReport } from "../rig-reading/openReport";
import { readRigLaws } from "../rig-reading/readRigLaws";
import { listPureFollowers } from "./listPureFollowers";
import { numberRig } from "./numberRig";

const LEVEL = { position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
const EMPTY = { mass: 0, centre: { x: 0, y: 0, z: 0 }, moments: { x: 0, y: 0, z: 0 }, products: { x: 0, y: 0, z: 0 } };

/** Links that hang on each other by one turn each. A link and its joint have one id. */
function rigOf(
  links: readonly (Partial<IAutoMovieRigLink> & { readonly id: string; readonly on?: string; readonly axis?: Partial<IAutoMovieRigFreedom> })[],
  couplings: NonNullable<IAutoMovieRig["couplings"]>,
): IAutoMovieRig {
  return {
    type: "rig", id: "drive", couplings,
    links: links.map(({ on: _on, axis: _axis, ...link }) => ({ mass: EMPTY, solids: [], ...link })),
    joints: links.flatMap(({ id, on, axis }) => (on === undefined ? [] : [{
      id, parent: on, child: id, frame: LEVEL,
      motion: { type: "axes" as const, axes: [{ id: "turn", motion: "turn" as const, direction: { x: 1, y: 0, z: 0 }, range: null, rest: 0, ...axis }] },
    }])),
  };
}

function follows(id: string, leader: string, factor: number = 2): NonNullable<IAutoMovieRig["couplings"]>[number] {
  return {
    type: "table", id: `${id}#follows`, leader: { of: leader }, follower: { of: id },
    rows: [{ leader: 0, follower: 0 }, { leader: 360, follower: 360 * factor }], repeats: true,
  };
}

function leaves(rig: IAutoMovieRig, ...used: readonly string[]): readonly string[] {
  const numbered = numberRig(rig);
  return listPureFollowers(numbered, new Set(used)).links.map((link) => numbered.links[link]!.id);
}

describe("listPureFollowers", (): void => {
  const FRAME = [{ id: "frame" }, { id: "drum", on: "frame", mass: { ...EMPTY, mass: 4 } }] as const;

  test("finds any number of links that only follow, also one behind another", (): void => {
    for (const count of [1, 3, 200]) {
      const cable = Array.from({ length: count }, (_, i) => `cable-${i}`);
      const rig = rigOf(
        [...FRAME, ...cable.map((id, i) => ({ id, on: i % 2 ? cable[i - 1]! : "frame" }))],
        cable.map((id) => follows(id, "drum")),
      );
      assert.deepEqual([...leaves(rig)].sort(), [...cable].sort());
    }
  });

  test("orders each law behind those that it reads", (): void => {
    const rig = rigOf(
      [...FRAME, { id: "last", on: "frame" }, { id: "middle", on: "frame" }],
      [follows("last", "middle"), follows("middle", "drum")],
    );
    assert.deepEqual(listPureFollowers(numberRig(rig), new Set()), { links: [2, 3], couplings: [1, 0] });
  });

  test("follows a long chain of leaders in whatever order it is stated", (): void => {
    const count: number = 5000;
    const chain = Array.from({ length: count }, (_, i) => `link-${i}`);
    const rig = rigOf(
      [...FRAME, ...chain.map((id) => ({ id, on: "frame" }))],
      chain.map((id, i) => follows(id, chain[i - 1] ?? "drum", 1)).reverse(),
    );
    assert.equal(leaves(rig).length, count);
    assert.deepEqual(leaves(rig, chain[count - 1]!), []);
    assert.equal(leaves(rig, chain[1000]!).length, count - 1001);
  });

  test("reads the links of a ring of joints once", (): void => {
    const rig = rigOf([...FRAME, { id: "a", on: "frame" }, { id: "b", on: "a" }], []);
    const back = { ...rig.joints![2]!, id: "back", parent: "b", child: "a" };
    assert.deepEqual(numberRig({ ...rig, joints: [...rig.joints!, back] }).links, numberRig(rig).links);
  });

  test("keeps what something names, with its leaders and its carriers", (): void => {
    const rig = rigOf(
      [...FRAME, { id: "a", on: "frame" }, { id: "b", on: "a" }, { id: "c", on: "frame" }, { id: "d", on: "frame" }],
      [follows("a", "drum"), follows("b", "c"), follows("c", "drum"), follows("d", "drum")],
    );
    assert.deepEqual(leaves(rig), ["a", "b", "c", "d"]);
    assert.deepEqual(leaves(rig, "b"), ["d"]);
    assert.deepEqual(leaves(rig, "a"), ["b", "c", "d"]);
  });

  test("keeps a link that has a body, a will or a limit of its own", (): void => {
    const rig = (link: Partial<IAutoMovieRigLink>, axis: Partial<IAutoMovieRigFreedom> = {}): IAutoMovieRig =>
      rigOf([...FRAME, { id: "tag", on: "frame", ...link, axis }], [follows("tag", "drum")]);
    assert.deepEqual(leaves(rig({})), ["tag"]);
    for (const kept of [
      rig({ mass: null }),
      rig({ mass: { ...EMPTY, mass: 0.1 } }),
      rig({}, { stiffness: 1 }),
      rig({}, { speed: 90 }),
      // The leader goes round and round, and this range would stop it.
      rig({}, { range: { least: 0, most: 90 } }),
    ])
      assert.deepEqual(leaves(kept), []);
    assert.deepEqual(leaves(rigOf([...FRAME, { id: "tag", on: "frame" }], [])), []);
  });

  test("keeps a follower that a condition of others reads", (): void => {
    const rig = rigOf(
      [...FRAME, { id: "cam", on: "frame" }, { id: "bolt", on: "frame", mass: { ...EMPTY, mass: 1 } }],
      [follows("cam", "drum"), { type: "latch", id: "catch", locked: { of: "bolt" }, by: { of: "cam" }, free: { least: 10, most: 20 } }],
    );
    // A single pose omits latches. The staged rig retains their conditions.
    const staged = (source: IAutoMovieRig): readonly string[] => {
      const report = openReport();
      const { layout, coordinates, couplings } = readRigLaws(source, report);
      assert.deepEqual(report.errors, []);
      const { links } = layout;
      return listPureFollowers({ rig: source, links, coordinates, couplings }, new Set())
        .links.map((link) => links[link]!.id);
    };
    assert.deepEqual(staged(rig), []);
    assert.deepEqual(staged({ ...rig, couplings: rig.couplings!.slice(0, 1) }), ["cam"]);
  });
});
