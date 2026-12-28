import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";

import { openPartFixture } from "./openPartFixture";
import { requireArchetypeFixture } from "./requireArchetypeFixture";

type State = Readonly<Record<string, number>>;

/**
 * The error that a play may leave in a control, in metres or degrees. A staging stops solving
 * once it is within its tolerance, so the request states the same number that judges its result.
 */
const ACCURACY: number = 1e-6;

/** Stage the same controls at one-second intervals and read their actual values back. */
export function assertPartPlay(
  part: IAutoMoviePartAssembly,
  keys: readonly State[],
  blocked?: string,
  rates: Readonly<Record<number, State>> = {},
): void {
  const fixture = openPartFixture({ thing: part });
  const controls = Object.keys(keys[0]!);
  try {
    const play = fixture.compiler.parts.scene({
      space: { type: "space", id: "room", places: [] },
      body: "thing",
      bodies: [{
        id: "thing",
        rig: { type: "reference", target: "part-model", id: "thing" },
        fixed: true,
        start: {
          in: { type: "world" },
          place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        },
      }],
      bindings: [],
      attachments: [],
      seconds: keys.length - 1,
      tolerance: { distance: ACCURACY, angle: ACCURACY, time: 0.001 },
      request: { ports: [], controls },
      statements: [{
        type: "group",
        id: "motion",
        statements: [
          ...keys.map((_, second) => ({
            type: "instant" as const, id: `key${second}`, at: { type: "second" as const, second },
          })),
          {
            type: "keys", id: "move", body: "thing", pace: { type: "keyed" },
            keys: keys.map((values, i) => ({
              at: { type: "instant", id: `key${i}` },
              values: Object.entries(values).map(([of, value]) => {
                const rate = rates[i]?.[of];
                return { of, value, ...(rate !== undefined ? { rate } : {}) };
              }),
            })),
          },
        ],
      }],
    });
    try {
      if (blocked !== undefined) {
        assert.ok(!play.success, `staged a move through ${blocked}`);
        assert.ok(
          play.errors.some(({ kind, reason }) => kind === "missed" && reason.includes(blocked)),
          JSON.stringify(play.errors),
        );
        return;
      }
      const reader = requireArchetypeFixture(play);
      keys.forEach((key, i) => {
        const { values } = requireArchetypeFixture(reader.sample(i));
        for (const control of controls)
          assert.ok(
            Math.abs(values[control]! - key[control]!) <= ACCURACY,
            `${control} at ${i}: ${values[control]} instead of ${key[control]}`,
          );
      });
    } finally {
      play.value?.close();
    }
  } finally {
    fixture.close();
  }
}

/** Pulling a shut door fails until the release has moved. */
export namespace assertPartPlay {
  export function catchAtRest(
    part: IAutoMoviePartAssembly,
    joint: string,
    travel: number,
    release: string,
    stroke = 1,
    fixed: State = {},
  ): void {
    const shut = { ...fixed, [joint]: 0, [release]: 0 };
    const open = { ...shut, [joint]: travel };
    assertPartPlay(part, [shut, { ...shut, [release]: stroke }, { ...open, [release]: stroke }]);
    assertPartPlay(part, [shut, open], `${joint}Catch`);
  }
}
