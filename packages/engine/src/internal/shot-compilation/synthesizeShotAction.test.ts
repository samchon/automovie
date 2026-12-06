import type { IAutoMovieActionCall, IAutoMovieMotion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IShotSynthesisTable } from "./IShotSynthesisTable";
import { synthesizeShotAction } from "./synthesizeShotAction";

describe("synthesizeShotAction", (): void => {
  test("enters one row of the action's actors and keeps other rows", (): void => {
    const motion = { duration: 1 } as unknown as IAutoMovieMotion;
    const kept: IAutoMovieActionCall = { verb: "nod", actor: "a" } as unknown as IAutoMovieActionCall;
    const react: IAutoMovieActionCall = { verb: "recoil", actor: ["b", "c"] } as unknown as IAutoMovieActionCall;
    const row: ReadonlyMap<string, IAutoMovieMotion | null> = new Map([["a", null]]);
    const table: IShotSynthesisTable = new Map([[kept, row]]);
    synthesizeShotAction(table, react, (_, actor) => (actor === "b" ? motion : null));
    assert.equal(table.get(kept), row);
    assert.deepEqual([...table.get(react)!], [["b", motion], ["c", null]]);
  });
});
