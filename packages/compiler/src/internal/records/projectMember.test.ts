import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";
import type { IAutoMovieCompilerQueryContext, IAutoMovieEnvironmentDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { DECLARATION_KINDS } from "../test/DECLARATION_KINDS";
import { Frame } from "./Frame";
import type { IEdge } from "./IEdge";
import type { IForest } from "./inputs/IForest";
import { createStore } from "./createStore";
import { emptyForest } from "./inputs/emptyForest";
import { projectMember } from "./projectMember";

test("a part that was read is encoded only when it is asked what it was, and then once", (): void => {
  let reads: number = 0;
  const shape: { readonly width: number } = { get width(): number { ++reads; return 4; } };
  const forest: IForest = emptyForest(DECLARATION_KINDS, 1);
  const edges: IEdge[] = [];
  const part = { id: "shape", shape };
  const place = { entry: "", view: "0::", base: forest, forest, chain: [], owner: undefined };
  const member = projectMember(
    {
      store: createStore({}), number: 1, base: forest, bases: new Set([forest]), running: new Map(),
      aside: new Map(), units: new Set(), admitted: new Set(), loose: new Set(),
    },
    new Frame(place, place, [], `${String(forest.stamp).length}:${forest.stamp}`, edges, { used: false }),
    () => {},
    { collection: "5:model", root: "", node: {
      id: "box", data: { id: "box", parts: [part] }, fields: new Map([["parts", { digest: "parts" }]]), immutable: new Set([shape]),
    } as never },
  ) as IAutoMovieCompilerQueryContext.IMember<IAutoMovieEnvironmentDeclaration & { readonly parts: readonly (typeof part)[] }>;
  assert.equal(member.child("parts")!.named("shape")!.child("shape")!.value, shape);
  assert.equal(reads, 0);
  const seen: IEdge = edges.at(-1)!;
  assert.ok(seen.type === "input" && seen.mode === "value");
  assert.equal(seen.digest, AutoMovieGeometryPlainContentOperations.digestPlainContent({ width: 4 }));
  const once: number = reads;
  assert.equal(seen.digest?.length, 71);
  assert.equal(reads, once);
  // The whole field brings the digest that the declaration already has.
  assert.deepEqual(member.child("parts")!.value, [{ id: "shape", shape: { width: 4 } }]);
  assert.equal((edges.at(-1) as typeof seen).digest, "parts");
});
