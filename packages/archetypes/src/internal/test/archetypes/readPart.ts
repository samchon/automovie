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
  type State = Readonly<Record<string, number>>;
  const check = (kind: "range" | "unsupported" | "conflict", states: readonly State[], from?: State) => {
    const controls = [...new Set([...Object.keys(from ?? {}), ...states.flatMap(Object.keys)])];
    const reader = requireArchetypeFixture(
      fixture.compiler.parts.prepare("thing", { ports: [], controls }),
    );
    try {
      requireArchetypeFixture(reader.pose(from ?? {}));
      for (const state of states) {
        if (from) requireArchetypeFixture(reader.pose(state));
        const result = reader.pose(state, from);
        assert.ok(!result.success, `${JSON.stringify(state)} is admitted`);
        const matches = result.errors.some((error) => {
          if (error.domain !== "compiler" || error.kind !== kind || error.producer !== "model.reader")
            return false;
          const [section, name] = error.segments;
          return section === "values" && error.segments.length === 2 &&
            typeof name === "string" && Object.hasOwn(state, name) &&
            error.value === (kind === "unsupported" ? name : state[name]) &&
            (kind !== "conflict" || error.reason.startsWith("Latch "));
        });
        assert.ok(matches, `Expected ${kind} for ${JSON.stringify(state)}: ${JSON.stringify(result.errors)}`);
      }
    } finally {
      reader.close();
    }
  };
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
      refuses: (...states) => check("range", states),
      rejectsDrive: (...states) => check("unsupported", states),
      locks: (from, ...states) => check("conflict", states, from),
      omits: (...controls) => {
        const result = fixture.compiler.parts.prepare("thing", { ports: [], controls });
        if (result.success) {
          result.value.close();
          assert.fail(`Unexpected controls: ${controls.join(", ")}`);
        }
        for (const [index, name] of controls.entries())
          assert.ok(result.errors.some((error) =>
            error.domain === "compiler" && error.kind === "reference" &&
            error.producer === "model.prepare" && error.value === name &&
            error.segments.at(-2) === "controls" && error.segments.at(-1) === index),
          `Expected missing control ${name}: ${JSON.stringify(result.errors)}`);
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
