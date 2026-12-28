import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";

import type { IPartFixture } from "./IPartFixture";
import type { IPartReading } from "./IPartReading";
import { assertTriple } from "./assertTriple";
import { openPartFixture } from "./openPartFixture";
import { requireArchetypeFixture } from "./requireArchetypeFixture";
import { shiftPartPort } from "./shiftPartPort";

/** Admit one part, let a test read it by its public names and close it. */
export function readPart(
  part: IAutoMoviePart | IAutoMoviePartUse,
  read: (thing: IPartReading) => void,
): void {
  const fixture: IPartFixture = openPartFixture({ thing: part });
  try {
    read({
      port: (port, state) => fixture.port("thing", port, state),
      stands: (port, at, out) => {
        const actual = fixture.port("thing", port);
        assertTriple(actual.at, at, port);
        if (out !== undefined) assertTriple(actual.out, out, `${port} faces`);
      },
      shifts: (port, state, by) =>
        assertTriple(
          shiftPartPort(fixture, "thing", port, state),
          by,
          `${port} at ${JSON.stringify(state)}`,
        ),
      follows: (follower, leader, value) => {
        const reader = requireArchetypeFixture(
          fixture.compiler.parts.prepare("thing", { ports: [], controls: [leader, follower] }),
        );
        try {
          return requireArchetypeFixture(reader.pose({ [leader]: value })).values[follower]!;
        } finally {
          reader.close();
        }
      },
      refuses: (...states) => {
        for (const state of states)
          assert.throws(
            () => fixture.port("thing", "base", state),
            `${JSON.stringify(state)} is admitted`,
          );
      },
      locks: (from, ...states) => {
        for (const state of states) {
          fixture.port("thing", "base", state);
          assert.throws(
            () => fixture.port("thing", "base", state, from),
            `${JSON.stringify(from)} lets it go to ${JSON.stringify(state)}`,
          );
        }
      },
      spans: (low, high) => {
        const { min, max } = fixture.extent("thing");
        assertTriple([min.x, min.y, min.z], low, "least corner");
        assertTriple([max.x, max.y, max.z], high, "greatest corner");
      },
      weigh: () => fixture.weigh("thing"),
      sites: () => [...fixture.sites("thing")].sort(),
    });
  } finally {
    fixture.close();
  }
}
