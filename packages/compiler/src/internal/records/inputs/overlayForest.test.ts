import type { IAutoMovieDeclaration, IAutoMovieScene, IAutoMovieSuppliedModel } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { DECLARATION_KINDS } from "../../session/DECLARATION_KINDS";
import { box } from "../../test/box";
import { sequence } from "../../test/sequence";
import { stillBall } from "../../test/stillBall";
import type { ICollection } from "./ICollection";
import type { IForest } from "./IForest";
import type { IRoot } from "./IRoot";
import { emptyForest } from "./emptyForest";
import { indexForest } from "./indexForest";
import { overlayForest } from "./overlayForest";
import { snapshotRoot } from "./snapshotRoot";
import { stage } from "./stage";

function supplied(id: string): IAutoMovieSuppliedModel {
  return {
    type: "supplied-model", id,
    source: { type: "rig", entity: {
      root: { id: "root", frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      joints: [], bodies: [], sites: [],
    } },
  };
}

function scene(id: string, act: string): IAutoMovieScene {
  return {
    type: "scene", id, name: null, environment: null, staging: stillBall(act),
  };
}

/** Laying roots over a forest gives what an index of all roots gives. */
function expectEquivalent(base: IForest, nodes: readonly IAutoMovieDeclaration[]): void {
  const additions: readonly IRoot[] = nodes.map((node) => snapshotRoot(DECLARATION_KINDS, new Map(), node, [], []));
  const roots: Map<string, IRoot> = new Map(base.roots);
  for (const root of additions) roots.set(root.key, root);
  const reference: IForest = indexForest(base, roots, 100);
  const actual: IForest = additions.reduce((forest, root, i) => overlayForest(forest, root, 10 + i), base);
  assert.equal(actual.revision, base.revision);
  assert.equal(actual.stamp, 9 + additions.length);
  assert.equal(actual.bytes, reference.bytes);
  assert.deepEqual([...actual.roots.entries()], [...reference.roots.entries()]);
  assert.deepEqual([...actual.collections.keys()].sort(), [...reference.collections.keys()].sort());
  for (const [key, expected] of reference.collections) {
    const got: ICollection | undefined = actual.collections.get(key);
    assert.ok(got, `missing collection ${key}`);
    assert.deepEqual([...got.members.entries()], [...expected.members.entries()]);
  }
}

test.each([16, 32])("an overlay or single edit does not copy or regroup %i unrelated roots", (count) => {
  const base = stage(emptyForest(DECLARATION_KINDS, 1), [
    box(), ...Array.from({ length: count }, (_, i) => sequence(String(i))),
  ], 2).value;
  let walks = 0;
  let visits = 0;
  for (const root of base.roots.values()) {
    if (root.node.type !== "sequence") continue;
    const children = root.children;
    Object.defineProperty(root, "children", { get() { ++visits; return children; } });
  }
  const iterate = base.roots.entries.bind(base.roots);
  Object.defineProperty(base.roots, Symbol.iterator, {
    value() { ++walks; return iterate(); },
  });
  const changed = snapshotRoot(DECLARATION_KINDS, base.collections, box(2), [], []);
  const laid = overlayForest(base, changed, 3);
  assert.equal(laid.roots.get(changed.key), changed);
  assert.equal(laid.roots.size, count + 1);
  const copied = walks;
  const edited = stage(base, { update: [box(2)] }, 4);
  assert.ok(edited.success);
  assert.deepEqual({ copied, visits }, { copied: 0, visits: 0 });
  assert.deepEqual([...laid.roots.keys()], [...edited.value.roots.keys()]);
});

test("a root that is new, equal in name, of another kind or with children is laid over without a visit to the others", (): void => {
  const staged: ReturnType<typeof stage> =
    stage(emptyForest(DECLARATION_KINDS, 1), [box(1), supplied("other-rig"), scene("stage", "act-a"), sequence("unrelated", "keep")], 2);
  assert.ok(staged.success);
  const base: IForest = staged.value;
  const unrelated: IRoot = [...base.roots.values()].find(({ node }) => node.id === "unrelated")!;
  const { bytes }: IRoot = unrelated;
  let visits: number = 0;
  Object.defineProperty(unrelated, "bytes", {
    get(): number {
      ++visits;
      return bytes;
    },
  });
  const overlaid: IForest = overlayForest(base, snapshotRoot(DECLARATION_KINDS, new Map(), { ...box(2), id: "extra" }, [], []), 3);
  assert.equal(visits, 0);
  assert.equal(overlaid.roots.size, base.roots.size + 1);

  expectEquivalent(base, [{ ...box(2), id: "extra" }]);
  expectEquivalent(base, [box(4)]);
  expectEquivalent(base, [scene("stage", "act-b")]);
  expectEquivalent(base, [supplied("box")]);
  expectEquivalent(base, [supplied("box"), supplied("z-rig")]);
  // The last one of a name stays.
  expectEquivalent(base, [box(2), box(5), sequence("extra-p")]);
});
