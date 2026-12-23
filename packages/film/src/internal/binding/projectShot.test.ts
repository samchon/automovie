import type {
  IAutoMovieCompilerOwner, IAutoMovieCompilerQueryContext, IAutoMovieMotionPerformance,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IBinding } from "./IBinding";
import { projectShot } from "./projectShot";

const frame = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
const shot = { type: "shot", id: "wide", name: null, scene: { type: "reference", target: "scene", id: "yard" }, subjects: [] };
const scene = { type: "scene", id: "yard", name: null, performance: { type: "reference", target: "performance", id: "work" } };

/** A context of three declarations and the named shared subjects. */
function bind(
  performance: Pick<IAutoMovieMotionPerformance, "performers" | "props">,
  shared: readonly { type: string; id: string }[] = [],
): Omit<IBinding, "range"> {
  const members: readonly { type: string; id: string }[] = [
    shot, scene, { type: "performance", id: "work", ...performance }, ...shared,
  ];
  const context = {
    index: () => [],
    member(target: string, id: string, scope: readonly IAutoMovieCompilerOwner[] = []) {
      const found = scope.length ? undefined : members.find((item) => item.type === target && item.id === id);
      return found && { field: (name: string) => ({ value: (found as unknown as Record<string, unknown>)[name] }) };
    },
  } as unknown as IAutoMovieCompilerQueryContext;
  const result = projectShot(context, { target: "shot", id: "wide" });
  assert.ok(!("domain" in result));
  return result;
}

type Spawned = Extract<IAutoMovieMotionPerformance.IPerformer["source"], { type: "spawn" }>["subject"];
const FAMILIES: readonly IBinding.Subject[] = ["human", "skin", "model", "supplied-model", "dressing"];

test("a performer and a prop of every family lead to their subject", (): void => {
  for (const target of FAMILIES) {
    const reference = { type: "reference", target, id: "shared" } as Spawned;
    // The binding reads the family and the id of an inline declaration.
    const inline = { type: target, id: "own" } as Spawned;
    const { performers, props, models } = bind({
      performers: [
        { id: "first", source: { type: "spawn", frame, subject: reference } },
        { id: "second", source: { type: "spawn", frame, subject: inline } },
      ] as unknown as IAutoMovieMotionPerformance["performers"],
      props: [{ id: "third", subject: reference }] as unknown as NonNullable<IAutoMovieMotionPerformance["props"]>,
    }, [{ type: target, id: "shared" }]);
    assert.deepEqual([performers, props], [["first", "second"], ["third"]]);
    assert.deepEqual(models, [
      { id: "first", selection: { target, id: "shared", scope: [] } },
      { id: "second", selection: { target, id: "own",
        scope: [{ type: "performance", id: "work" }, { type: "performer", id: "second" }] } },
      { id: "third", selection: { target, id: "shared", scope: [] } },
    ]);
  }
});

test("a placed performer and a prop without a subject name no model of their own", (): void => {
  const { performers, props, models } = bind({
    performers: [{ id: "door", source: { type: "placement", path: ["door"], iterations: [] } }] as unknown as
      IAutoMovieMotionPerformance["performers"],
    props: [{ id: "mark" }] as unknown as NonNullable<IAutoMovieMotionPerformance["props"]>,
  });
  assert.deepEqual([performers, props, models], [["door"], ["mark"], []]);
});
