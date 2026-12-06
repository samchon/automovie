import type {
  IAutoMovieCopyDriver,
  IAutoMovieDrivenDriver,
  IAutoMovieValueDriver,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { orderValueDrivers } from "./orderValueDrivers";

describe("orderValueDrivers", () => {
  test("puts every producer before its readers and keeps independent input order", () => {
    const xy = driven("y", "x");
    const yp = driven("p", "y");
    const yq = driven("q", "y");
    const free = driven("b", "a");
    const input = [yp, free, yq, xy];
    const ordered = orderValueDrivers(input);
    assert.deepEqual(ordered.map((d) => input.indexOf(d as IAutoMovieDrivenDriver)), [3, 0, 1, 2]);
    assert.notStrictEqual(ordered, input);
    assert.deepEqual(input, [yp, free, yq, xy]);
  });

  test("runs every producer of a shared channel, in input order, before its reader", () => {
    const first = driven("y", "a");
    const second = driven("y", "b");
    const reader = driven("z", "y");
    assert.deepEqual(orderValueDrivers([reader, second, first]), [second, first, reader]);
  });

  test("links copy drivers only through the TRS channels they flag", () => {
    const move = copy("o", "s", { translation: true });
    const turn = copy("s", "r", { rotation: true });
    const scale = copy("s", "q", { scale: true });
    // The owner copies translation from s, so only a producer of s translation precedes it.
    assert.deepEqual(orderValueDrivers([move, turn, scale]), [move, turn, scale]);
    const place = copy("s", "r", { translation: true });
    assert.deepEqual(orderValueDrivers([move, place]), [place, move]);
  });

  test("ignores a driver reading its own output and refuses a cycle", () => {
    const self = driven("x", "x");
    assert.deepEqual(orderValueDrivers([self]), [self]);
    for (const cycle of [
      [driven("a", "b"), driven("b", "a")],
      [copy("o", "s", { rotation: true }), copy("s", "o", { rotation: true })],
    ] as IAutoMovieValueDriver[][])
      assert.throws(() => orderValueDrivers(cycle), /driver dependency cycle/);
  });
});

function driven(output: string, source: string): IAutoMovieDrivenDriver {
  return {
    type: "driven",
    output: { kind: "pointer", pointer: `/${output}`, valueType: "scalar" },
    source: { kind: "pointer", pointer: `/${source}`, valueType: "scalar" },
  };
}

function copy(
  owner: string,
  source: string,
  flags: Partial<Pick<IAutoMovieCopyDriver, "translation" | "rotation" | "scale">>,
): IAutoMovieCopyDriver {
  return {
    type: "copy",
    owner,
    source,
    translation: false,
    rotation: false,
    scale: false,
    influence: 1,
    ...flags,
  };
}
