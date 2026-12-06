import type { IAutoMovieAffordance, IAutoMovieMotionHumanProp } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readHumanObjectArticulateSite } from "./readHumanObjectArticulateSite";

/** A site reader that resolves nothing. */
function reader(): (id: string, state: Readonly<Record<string, number>>) => IAutoMovieAffordance | undefined {
  return (): IAutoMovieAffordance | undefined => undefined;
}

/** An articulation posing no affordances, with a companion site reader. */
function articulate(
  site: IAutoMovieMotionHumanProp["articulateSite"],
): IAutoMovieMotionHumanProp.IArticulate {
  return Object.assign(
    (): IAutoMovieMotionHumanProp.IPosed => ({ affordances: [] }),
    { site },
  );
}

describe("readHumanObjectArticulateSite", () => {
  test("reads no site from a prop with neither reader", () => {
    assert.equal(readHumanObjectArticulateSite({}), undefined);
  });

  test("prefers the explicit site reader over the companion", () => {
    const explicit: ReturnType<typeof reader> = reader();
    assert.equal(
      readHumanObjectArticulateSite({ articulateSite: explicit, articulate: articulate(reader()) }),
      explicit,
    );
  });

  test("falls back to the articulation's companion reader", () => {
    const companion: ReturnType<typeof reader> = reader();
    assert.equal(
      readHumanObjectArticulateSite({ articulate: articulate(companion) }),
      companion,
    );
  });
});
