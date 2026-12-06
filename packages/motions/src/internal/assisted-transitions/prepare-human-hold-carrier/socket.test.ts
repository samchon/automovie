import type { IAutoMovieAffordance } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { socket } from "./socket";

describe("socket", () => {
  // `socket` reads only each affordance's id.
  function affordance(id: string): IAutoMovieAffordance {
    return { id } as IAutoMovieAffordance;
  }
  const affordances: readonly IAutoMovieAffordance[] = [
    affordance("handle"),
    affordance("seat"),
    affordance("handle"),
  ];

  test("finds the first affordance a point names", () => {
    assert.equal(socket(affordances, "seat"), affordances[1]);
    assert.equal(socket(affordances, "handle"), affordances[0]);
  });

  test("finds none for a point no affordance names", () => {
    assert.equal(socket(affordances, "rim"), undefined);
    assert.equal(socket([], "seat"), undefined);
  });
});
