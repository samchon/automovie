import type {
  IAutoMovieHumanBonePlacement,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareTakeFigurePlacements } from "./prepareTakeFigurePlacements";
import { prepareTakeFigurePlacementViews } from "./prepareTakeFigurePlacementViews";

type ActorSample = Pick<IAutoMoviePerformanceReader.ISubject, "id" | "polygon">;

function placement(bone: string, x: number): IAutoMovieHumanBonePlacement {
  return {
    bone,
    position: { x, y: 1, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
}

function countedActor(
  id: string,
  polygon: readonly IAutoMovieHumanBonePlacement[] | null,
  counter: { reads: number },
): ActorSample {
  return {
    get id(): string {
      ++counter.reads;
      return id;
    },
    polygon,
  };
}

describe("prepareTakeFigurePlacements", () => {
  test("extracts ordered and reversed casts in linear id reads without mutating source frames", () => {
    const count: number = 64;
    const figures = Array.from({ length: count }, (_: unknown, i: number) => ({
      subject: `actor-${i}`,
    }));
    const resolve = prepareTakeFigurePlacements(figures);

    const orderedCounter = { reads: 0 };
    const orderedActors: ActorSample[] = figures.map(({ subject }, i) =>
      countedActor(subject, [placement("hips", i)], orderedCounter),
    );
    const ordered = resolve(orderedActors, 0.25);
    assert.equal(ordered.length, count);
    assert.equal(orderedCounter.reads, count, "ordered unique cast reads each actor id once");
    assert.deepEqual(
      ordered.map((bones) => bones[0]!.position.x),
      figures.map((_: unknown, i: number) => i),
    );
    ordered[0]![0]!.position.x = 999;
    assert.equal(orderedActors[0]!.polygon![0]!.position.x, 0, "returned placements are cloned");

    const reversedCounter = { reads: 0 };
    const reversedActors: ActorSample[] = [...figures]
      .reverse()
      .map(({ subject }, reversedIndex) =>
        countedActor(subject, [placement("hips", count - 1 - reversedIndex)], reversedCounter),
      );
    const reversed = resolve(reversedActors, 0.5);
    assert.equal(reversed.length, count);
    assert.equal(
      reversedCounter.reads,
      count + 1,
      "reversed cast detects mismatch on index 0 and builds one linear lookup table",
    );
    assert.deepEqual(
      reversed.map((bones) => bones[0]!.position.x),
      figures.map((_: unknown, i: number) => i),
    );
  });

  test("preserves last-wins duplicate semantics across matching, reversed and duplicate figure lists", () => {
    const firstA: ActorSample = { id: "a", polygon: [placement("hips", 1)] };
    const lastA: ActorSample = { id: "a", polygon: [placement("hips", 2)] };
    const onlyB: ActorSample = { id: "b", polygon: [placement("hips", 3)] };

    // Extra duplicate in actors.
    const single = prepareTakeFigurePlacements([{ subject: "a" }]);
    assert.equal(single([firstA, lastA], 0)[0]![0]!.position.x, 2);

    // Duplicate figure subjects with equal-length duplicate actors.
    const dupFigures = prepareTakeFigurePlacements([{ subject: "a" }, { subject: "a" }]);
    assert.deepEqual(
      dupFigures([firstA, lastA], 0).map((bones) => bones[0]!.position.x),
      [2, 2],
    );

    // Permuted cast with duplicate actor id.
    const pair = prepareTakeFigurePlacements([{ subject: "b" }, { subject: "a" }]);
    assert.deepEqual(
      pair([firstA, onlyB, lastA], 0).map((bones) => bones[0]!.position.x),
      [3, 2],
    );
  });

  test("preserves missing-polygon diagnostics in figure order on ordered, reversed and duplicate inputs", () => {
    const pair = prepareTakeFigurePlacements([{ subject: "a" }, { subject: "b" }]);

    // Ordered null polygon on second figure.
    assert.throws(
      () => pair([
        { id: "a", polygon: [placement("hips", 1)] },
        { id: "b", polygon: null },
      ], 1.25),
      /Missing polygon placements for b at 1\.25 s\./u,
    );

    // Reversed cast with missing first figure reports first figure in declared order.
    assert.throws(
      () => pair([
        { id: "b", polygon: [placement("hips", 2)] },
      ], 2.5),
      /Missing polygon placements for a at 2\.5 s\./u,
    );

    // Equal-length duplicate actor ("a", "a") still reports missing "b".
    assert.throws(
      () => pair([
        { id: "a", polygon: [placement("hips", 1)] },
        { id: "a", polygon: [placement("hips", 2)] },
      ], 3),
      /Missing polygon placements for b at 3 s\./u,
    );
  });

  test("views share actor polygons without per-bone cloning while preserving lookup and diagnostics", () => {
    const firstA: ActorSample = { id: "a", polygon: [placement("hips", 1)] };
    const lastA: ActorSample = { id: "a", polygon: [placement("hips", 2)] };
    const onlyB: ActorSample = { id: "b", polygon: [placement("hips", 3)] };

    const orderedViews = prepareTakeFigurePlacementViews([{ subject: "a" }, { subject: "b" }]);
    const ordered = orderedViews([firstA, onlyB], 0.5);
    assert.strictEqual(ordered[0], firstA.polygon);
    assert.strictEqual(ordered[1], onlyB.polygon);

    const reversedViews = prepareTakeFigurePlacementViews([{ subject: "b" }, { subject: "a" }]);
    const reversed = reversedViews([firstA, onlyB, lastA], 1.0);
    assert.strictEqual(reversed[0], onlyB.polygon);
    assert.strictEqual(reversed[1], lastA.polygon);

    assert.throws(
      () => orderedViews([{ id: "a", polygon: null }, onlyB], 1.5),
      /Missing polygon placements for a at 1\.5 s\./u,
    );
  });
});
