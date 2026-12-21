import type { IAutoMovieScene, IAutoMovieSuppliedModel } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { box } from "../test/box";
import { program } from "../test/program";
import { emptyForest } from "./emptyForest";
import type { IForest } from "./IForest";
import { indexForest } from "./indexForest";
import type { IRoot } from "./IRoot";
import { overlayForest } from "./overlayForest";
import { rootKey } from "./rootKey";
import { snapshotRoot } from "./snapshotRoot";
import { stage } from "./stage";

function supplied(id: string): IAutoMovieSuppliedModel {
  return {
    type: "supplied-model", id, location: { file: "rig.ts", line: 2, column: 1 },
    source: { type: "rig", entity: {
      profile: null, rig: { id, bones: [] }, bodies: [], sites: [], slots: [], effectors: [],
    } },
  };
}

function scene(id: string, actId: string): IAutoMovieScene {
  return {
    type: "scene", id, name: null, location: program("s").location,
    performance: { type: "performance", id: actId, performers: [], location: program("p").location },
  };
}

function expectEquivalent(base: IForest, additions: readonly IRoot[]): void {
  const roots: Map<string, IRoot> = new Map(base.roots);
  for (const root of additions) roots.set(rootKey(root.node), root);
  const reference: IForest = { ...indexForest(base, roots, base.revision), modified: base.modified };
  const actual: IForest = overlayForest(base, additions);
  assert.equal(actual.revision, reference.revision);
  assert.equal(actual.bytes, reference.bytes);
  assert.deepEqual(actual.modified, reference.modified);
  assert.deepEqual([...actual.roots.entries()], [...reference.roots.entries()]);
  assert.deepEqual([...actual.collections.keys()].sort(), [...reference.collections.keys()].sort());
  for (const [key, expected] of reference.collections) {
    const got = actual.collections.get(key);
    assert.ok(got, `missing collection ${key}`);
    assert.equal(got.revision, expected.revision);
    assert.deepEqual([...got.members.entries()], [...expected.members.entries()]);
  }
}

test("overlayForest matches indexForest across new, shadowed, cross-type and nested roots without touching unrelated base roots", (): void => {
  const staged = stage(emptyForest(), [
    box(1),
    supplied("other-rig"),
    scene("stage", "act-a"),
    program("unrelated", "keep"),
  ]);
  assert.ok(staged.success);
  const base: IForest = staged.value;
  const unrelated: IRoot = base.roots.get(rootKey(program("unrelated")))!;
  const unrelatedBytes: number = unrelated.bytes;
  let visits: number = 0;
  Object.defineProperty(unrelated, "bytes", {
    get(): number {
      ++visits;
      return unrelatedBytes;
    },
  });

  const snap = (node: Parameters<typeof snapshotRoot>[1]): IRoot =>
    snapshotRoot(emptyForest(), node, [], [], 0);

  // 1. New root does not inspect unrelated base roots.
  const added: IRoot = snap({ ...box(2), id: "extra" });
  const overlaid: IForest = overlayForest(base, [added]);
  assert.equal(visits, 0);
  assert.equal(overlaid.roots.size, base.roots.size + 1);
  expectEquivalent(base, [added]);

  // 2. Same-type shadow preserves root and collection order and replaces nested children.
  expectEquivalent(base, [snap(box(4))]);
  expectEquivalent(base, [snap(scene("stage", "act-b"))]);

  // 3. Cross-type shadow (model -> supplied-model) preserves collection order across existing supplied models.
  expectEquivalent(base, [snap(supplied("box"))]);
  expectEquivalent(base, [snap(supplied("box")), snap(supplied("z-rig"))]);

  // 4. Multiple additions shadowing each other resolve in last-wins order.
  expectEquivalent(base, [snap(box(2)), snap(box(5)), snap(program("extra-p"))]);
});
