import assert from "node:assert/strict";
import { test } from "vitest";

import { lawful } from "./lawful";

type Name = "beam" | "inboard" | "oar" | "spare";

/** An oar is thrice its inboard, which is half the beam and a hand more. */
const LAWS = {
  oar: { operator: "*", left: 3, right: { dimension: "inboard" } },
  inboard: {
    operator: "+",
    left: { operator: "*", left: 0.5, right: { dimension: "beam" } },
    right: 0.25,
  },
} as const;

test("follows a size through the laws of the others", (): void => {
  assert.deepEqual(lawful<Name>({ beam: 1.5 }, LAWS), { beam: 1.5, inboard: 1, oar: 3 });
});

test("keeps a stated size over its law and lays the next law on it", (): void => {
  assert.deepEqual(lawful<Name>({ beam: 1.5, inboard: 2 }, LAWS), { beam: 1.5, inboard: 2, oar: 6 });
});

test("keeps the relation to a size that is not given", (): void => {
  assert.deepEqual(lawful<Name>({}, { spare: { operator: "*", left: 2, right: { dimension: "beam" } } }), {
    beam: { dimension: "beam" },
    spare: { operator: "*", left: 2, right: { dimension: "beam" } },
  });
});
