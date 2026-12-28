import type { IAutoMovieCompilerQueryContext, IAutoMovieProductionReader, IAutoMovieSequence, IAutoMovieSequenceShot } from "@automovie/interface";
import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import { test } from "vitest";

import type { ISourceRange } from "../edit-clock/ISourceRange";
import { exactSeconds } from "../edit-clock/exactSeconds";
import { layoutEdit } from "../edit-clock/layoutEdit";
import type { ProductionReader } from "../reader/ProductionReader";
import { comparePlayed } from "./comparePlayed";

test("a play whose motion a branch keeps is compared by one frame", (): void => {
  // Two plays of one second each, at 24 pictures a second. The take joins half a second into the second.
  const play = (id: string): IAutoMovieCompilerQueryContext.IData<IAutoMovieSequenceShot> =>
    ({ type: "play", id, shot: { type: "reference", target: "shot", id }, transition: null, trim: null, playbackRate: 1 });
  const sequence: IAutoMovieCompilerQueryContext.IData<IAutoMovieSequence> = {
    type: "sequence", name: null, id: "s", entries: [play("a"), play("b")], rate: { numerator: 24, denominator: 1 },
  };
  const source: ISourceRange = { start: exactSeconds(0), end: exactSeconds(1), events: [] };
  const edit: ReturnType<typeof layoutEdit> = layoutEdit(sequence, new Map([["a", source], ["b", source]]));
  assert.ok(edit.success);
  const drawn: number[] = [];
  /** A production whose plays have these motions, and of which one frame shows something else. */
  function production(motions: readonly [string, string], changed: number = -1, pushes: readonly number[] = [], prior?: string | number): ProductionReader {
    return {
      bound: { edit: edit.value },
      plays: new Map(motions.map((digest, i) => ["ab"[i], { staged: { motion: {
        digest,
        ...(typeof prior === "number" && i === 1 ? { carried: [prior] } : {}),
        ...(typeof prior === "string" && i === 1 ? { history: { bodies: [0], second: 1, motion: { digest: prior } } } : {}),
      } }, pushes }])),
      frame(index: number): ReturnType<ProductionReader["frame"]> {
        drawn.push(index);
        return { success: true, value: { productionSecond: index / 24, live: null, shown: null,
          picture: { type: "gap", entryId: "a", filler: { r: index === changed ? 1 : 0 } } } as unknown as IAutoMovieProductionReader.IFrame };
      },
    } as unknown as ProductionReader;
  }
  const join = { outputSeconds: 1.5, side: "before" } as const;
  function compare(parent: ProductionReader, child: ProductionReader): readonly [string | null, number] {
    drawn.length = 0;
    return [comparePlayed(parent, child, join, isDeepStrictEqual), drawn.length];
  }
  assert.deepEqual(compare(production(["one", "two"]), production(["one", "two"])), [null, 4]);
  assert.deepEqual(compare(production(["one", "two"], -1, [], "track"), production(["one", "two"], -1, [], "track")), [null, 4]);
  assert.equal(compare(production(["one", "two"], -1, [], "track"), production(["one", "two"], 30, [], "clean"))[0], "changed played frame before the join");
  // An archive can preserve the handoff index but lack the predecessor itself.
  assert.deepEqual(compare(production(["one", "two"], -1, [], 0),
    production(["one", "two"], -1, [], 0)), [null, 4]);
  assert.equal(compare(production(["one", "two"], -1, [], 0),
    production(["one", "two"], 30))[0], "changed played frame before the join");
  // The staging of the second play goes on in another way, so its twelve frames are read.
  assert.deepEqual(compare(production(["one", "two"]), production(["one", "other"])), [null, 26]);
  assert.deepEqual(compare(production(["one", "two"]), production(["one", "other"], 30))[0], "changed played frame before the join");
  assert.deepEqual(compare(production(["one", "two"]), production(["one", "other"], 36)), [null, 26]);
  // A camera that is held elsewhere may show itself in any frame.
  assert.deepEqual(compare(production(["one", "two"]), production(["one", "two"], -1, [1])), [null, 72]);
});
