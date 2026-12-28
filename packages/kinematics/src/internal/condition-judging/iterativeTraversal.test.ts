import type {
  IAutoMovieResolvedFrame,
  IAutoMovieStagingMeasure,
  IAutoMovieStagingPredicate,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IEnclosed } from "../motion-measuring/IEnclosed";
import type { IMeasurePredicate } from "../motion-measuring/IMeasurePredicate";
import type { IMeasureReader } from "../motion-measuring/IMeasureReader";
import { anchorFrame } from "../motion-measuring/anchorFrame";
import { listLeaves } from "../motion-measuring/listLeaves";
import { measureUnit } from "../motion-measuring/measureUnit";
import { sameValue } from "../motion-measuring/sameValue";
import { walkMeasure } from "../motion-measuring/walkMeasure";
import { walkPredicate } from "../motion-measuring/walkPredicate";
import { frameBodies } from "../solve-order/frameBodies";
import { heldFrames } from "../solve-order/heldFrames";
import { readsForce } from "../target-solving/readsForce";
import { combineMisses } from "./combineMisses";
import { costMeasure } from "./costMeasure";
import { decideWindow } from "./decideWindow";
import { openLeaves } from "./openLeaves";

const DEPTH: number = 12_000;

describe("Iterative tree and chain traversals handle deep nesting without stack overflow", (): void => {
  test("predicate combinators (listLeaves, combineMisses, openLeaves, decideWindow) handle 12,000 nested groups", (): void => {
    const leaf: IMeasurePredicate = {
      type: "after",
      moment: 0,
      holds: true,
    };
    let node: IMeasurePredicate = leaf;
    for (let i = 0; i < DEPTH; ++i)
      node = { type: i % 2 === 0 ? "all" : "any", of: [node] };

    assert.deepEqual(listLeaves(node), [leaf]);

    const open: IEnclosed = { least: 0, most: 2, first: 2, last: 2 };
    const met: IEnclosed = { least: 0, most: 0, first: 0, last: 0 };
    assert.deepEqual(combineMisses(node, () => met), met);
    assert.deepEqual(openLeaves(node, () => open), [leaf]);
    assert.deepEqual(openLeaves(node, () => met), []);
    assert.deepEqual(decideWindow(node, () => met, () => 1), [leaf]);
  });

  test("nested rate measures (costMeasure, measureUnit, readsForce, walkMeasure) handle 12,000 layers", (): void => {
    let reader: IMeasureReader = { type: "load", relation: 0, part: "normal" };
    for (let i = 0; i < DEPTH; ++i) reader = { type: "rate", of: reader };
    assert.equal(costMeasure(reader), 1);
    assert.equal(measureUnit({ bodies: [] } as never, reader), null);

    let stagingMeasure: IAutoMovieStagingMeasure = {
      type: "load",
      relation: "r",
      part: "normal",
    };
    for (let i = 0; i < DEPTH; ++i)
      stagingMeasure = { type: "rate", of: stagingMeasure };
    assert.equal(readsForce(stagingMeasure), true);

    const readers: IMeasureReader[] = [];
    const built = walkMeasure(
      { named: () => 7 } as never,
      stagingMeasure as never,
      readers,
    );
    assert.equal(readers.length, DEPTH + 1);
    assert.equal(readers[0], built);
    assert.equal(readers[DEPTH]!.type, "load");
  });

  test("walkPredicate handles 12,000 nested negations and groups", (): void => {
    let pred: IAutoMovieStagingPredicate = { type: "after", moment: { type: "instant", id: "m" } };
    for (let i = 0; i < DEPTH; ++i)
      pred = i % 2 === 0 ? { type: "not", of: pred } : { type: "all", of: [pred] };
    const readers: IMeasureReader[] = [];
    const built = walkPredicate(
      { moment: () => 3 } as never,
      Float64Array.of(0, 1, 2, 3),
      pred as never,
      readers,
    );
    const leaves = listLeaves(built);
    assert.equal(leaves.length, 1);
    assert.equal(leaves[0]!.type, "after");
    // 6,000 negations => even parity => holds remains true.
    assert.equal(leaves[0]!.holds, true);
  });

  test("sameValue, anchorFrame, heldFrames, and frameBodies handle 12,000 nested structures", (): void => {
    let a: Record<string, unknown> = { leaf: 42 };
    let b: Record<string, unknown> = { leaf: 42 };
    let c: Record<string, unknown> = { leaf: 99 };
    for (let i = 0; i < DEPTH; ++i) {
      a = { next: a };
      b = { next: b };
      c = { next: c };
    }
    assert.equal(sameValue(a, b), true);
    assert.equal(sameValue(a, c), false);

    const base: IAutoMovieResolvedFrame = {
      type: "fixed",
      body: 2,
      link: 1,
      site: 0,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    };
    let frame: IAutoMovieResolvedFrame = base;
    for (let i = 0; i < DEPTH; ++i) {
      frame = {
        type: "derived",
        of: [frame],
        bodies: new Int32Array(0),
        statements: new Int32Array(0),
        moment: -1,
        rule: {
          type: "offset",
          from: { type: "world" },
          by: { position: { x: 0.001, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        },
      };
    }
    const anchored = anchorFrame(frame);
    assert.ok(anchored !== null);
    assert.equal(anchored.body, 2);
    assert.ok(Math.abs(anchored.transform.position.x - DEPTH * 0.001) < 1e-9);
    assert.deepEqual(frameBodies(frame), [2]);
    assert.deepEqual(heldFrames(frame, 5), []);
  });
});
