import {
  AutoMovieGeometryPicture,
  AutoMovieGeometryPlainContentOperations as Plain,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieSequence,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { DECLARATION_KINDS } from "../../session/DECLARATION_KINDS";
import { box } from "../../test/box";
import { query } from "../../test/query";
import { read } from "../../test/read";
import { createDatabase } from "../createDatabase";
import { emptyForest } from "./emptyForest";
import { matchesRoot } from "./matchesRoot";
import { samePlainValue } from "./samePlainValue";
import { stage } from "./stage";

const loc = (line: number): IAutoMovieCompilerLocation => ({
  file: "scene.ts",
  line,
  column: 1,
});

const seq = (id: string, name: string, line: number): IAutoMovieSequence => ({
  type: "sequence",
  id,
  name,
  location: loc(line),
  rate: { numerator: 24, denominator: 1 },
  entries: [],
});

describe("matchesRoot fast-path, lazy field digests, and inputHolds leaf isolation", (): void => {
  test("clean located clones bypass snapshotRoot, position encoding, and field hashing on both replace and update", (): void => {
    const initial: readonly IAutoMovieSequence[] = [
      seq("s1", "alpha", 1),
      seq("s2", "beta", 2),
      seq("s3", "gamma", 3),
    ];
    const first = stage(emptyForest(DECLARATION_KINDS, 1), initial, 2);
    assert.ok(first.success);
    const root1 = [...first.value.roots.values()][0]!;

    const digestPlainSpy = vi.spyOn(Plain, "digestPlainContent");
    const encodePlainSpy = vi.spyOn(Plain, "encodePlainContent");
    const digestBytesSpy = vi.spyOn(AutoMovieGeometryPicture, "digestAutoMovieBytes");
    try {
      const clones: readonly IAutoMovieSequence[] = initial.map((one) => ({
        ...one,
        location: { ...one.location! },
        rate: { ...one.rate },
        entries: [...one.entries],
      }));
      assert.equal(matchesRoot(root1, clones[0]!), true);

      const replaced = stage(first.value, clones, 3);
      assert.ok(replaced.success);
      assert.equal(replaced.value, first.value);
      assert.equal(replaced.value.stamp, first.value.stamp);

      const updated = stage(first.value, { update: clones }, 4);
      assert.ok(updated.success);
      assert.equal(updated.value, first.value);
      assert.equal(digestPlainSpy.mock.calls.length, 0);
      assert.equal(encodePlainSpy.mock.calls.length, 0);
      assert.equal(digestBytesSpy.mock.calls.length, 0);

      // Changing one field on one root snapshots only that root and preserves unrelated IField references.
      const beforeRateField = root1.node.fields.get("rate");
      const edited: readonly IAutoMovieSequence[] = [
        { ...clones[0]!, name: "alpha-2" },
        clones[1]!,
        clones[2]!,
      ];
      const next = stage(first.value, edited, 5);
      assert.ok(next.success);
      assert.notEqual(next.value, first.value);
      const nextRoots = [...next.value.roots.values()];
      assert.equal(nextRoots[0]!.node.fields.get("rate"), beforeRateField);
      assert.equal(nextRoots[1], [...first.value.roots.values()][1]);
      assert.equal(nextRoots[2], [...first.value.roots.values()][2]);
      // Exercise `samePlainValue` independently from `matchesRoot` (including -0 vs +0).
      assert.equal(samePlainValue(0, -0), false);
      assert.equal(samePlainValue(clones[0]!.rate, edited[0]!.rate), true);
    } finally {
      digestPlainSpy.mockRestore();
      encodePlainSpy.mockRestore();
      digestBytesSpy.mockRestore();
    }
  });

  test("unlocated inputs defer field hashing until field.digest or root.content is demanded, and cache once computed", (): void => {
    const digestPlainSpy = vi.spyOn(Plain, "digestPlainContent");
    const encodePlainSpy = vi.spyOn(Plain, "encodePlainContent");
    try {
      const unlocated: IAutoMovieSequence = {
        type: "sequence",
        id: "u1",
        name: "hello",
        rate: { numerator: 30, denominator: 1 },
        entries: [],
      };
      const staged = stage(emptyForest(DECLARATION_KINDS, 1), [unlocated], 2);
      assert.ok(staged.success);
      assert.equal(digestPlainSpy.mock.calls.length, 0);
      assert.equal(encodePlainSpy.mock.calls.length, 0);

      const root = [...staged.value.roots.values()][0]!;
      const nameField = root.node.fields.get("name")!;
      const d1: string = nameField.digest;
      assert.equal(digestPlainSpy.mock.calls.length, 1);
      // Repeat access to `field.digest` performs 0 additional hashes.
      assert.equal(nameField.digest, d1);
      assert.equal(digestPlainSpy.mock.calls.length, 1);

      // First `root.content` hashes only remaining fields + root once; repeat does 0 more.
      const beforeContent: number = digestPlainSpy.mock.calls.length;
      const c1: string = root.content;
      const afterFirstContent: number = digestPlainSpy.mock.calls.length;
      assert.ok(afterFirstContent > beforeContent);
      assert.equal(root.content, c1);
      assert.equal(digestPlainSpy.mock.calls.length, afterFirstContent);
    } finally {
      digestPlainSpy.mockRestore();
      encodePlainSpy.mockRestore();
    }
  });

  test("inputHolds avoids hashing whole fields on presence-only reads and nested leaf checks when a sibling changes", (): void => {
    const db = createDatabase();
    const digestPlainSpy = vi.spyOn(Plain, "digestPlainContent");
    try {
      const modelA: IAutoMovieModelDeclaration = {
        ...box(1),
        id: "shelf",
        parts: [
          { id: "left", mass: 2, shape: { type: "box", width: 1, height: 1, depth: 1 } },
          { id: "right", mass: 5, shape: { type: "box", width: 2, height: 2, depth: 2 } },
        ],
      };
      const hasParts = query(db, "hasParts", (context) =>
        context.member("model", "shelf")?.field("parts") !== undefined,
      );
      const leftWidth = query(db, "leftWidth", (context) => {
        const shape = context.member("model", "shelf")?.child("parts")?.child(0)?.child("shape")?.value;
        return shape?.type === "box" && typeof shape.width === "number" ? shape.width : 0;
      });
      assert.ok(db.submit("", [modelA]).success);
      assert.equal(read(db, (context) => hasParts(context, "")), true);
      assert.equal(read(db, (context) => leftWidth(context, "")), 1);

      // Edit sibling part[1] (leaving part[0] untouched).
      const modelB: IAutoMovieModelDeclaration = {
        ...modelA,
        parts: [
          modelA.parts[0]!,
          { id: "right", mass: 9, shape: { type: "box", width: 4, height: 4, depth: 4 } },
        ],
      };
      assert.ok(db.submit("", { update: [modelB] }).success);
      digestPlainSpy.mockClear();

      // Presence check and nested leaf check must NOT hash the whole `parts` array.
      assert.equal(read(db, (context) => hasParts(context, "")), true);
      assert.equal(read(db, (context) => leftWidth(context, "")), 1);
      const wholeArrayCalls = digestPlainSpy.mock.calls.filter(
        ([arg]) => Array.isArray(arg) && arg.length === 2,
      );
      assert.equal(wholeArrayCalls.length, 0);
    } finally {
      digestPlainSpy.mockRestore();
      db.close();
    }
  });
});
