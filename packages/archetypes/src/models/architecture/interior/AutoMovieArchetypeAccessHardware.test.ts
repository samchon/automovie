import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeAccessHardware } from "./AutoMovieArchetypeAccessHardware";

const { REFERENCE } = AutoMovieArchetypeAccessHardware;
const KINDS = ["key", "keycard", "accessKeypad", "doorbell"] as const;

describe("AutoMovieArchetypeAccessHardware", (): void => {
  test("builds each kind from its reference layout", (): void => {
    for (const kind of KINDS)
      readPart(
        AutoMovieArchetypeAccessHardware.part({ kind, ...REFERENCE[kind] }),
        (item) => {
          assert.ok(item.weigh().mass > 0, kind);
          assert.ok(item.sites().length > 0, kind);
        },
      );
  });

  test("refuses non-positive dimensions on each kind", (): void => {
    refusePart(
      AutoMovieArchetypeAccessHardware.part({
        kind: "keycard",
        ...REFERENCE.keycard,
        cardThickness: 0,
      }),
      /positive/i,
    );
    refusePart(
      AutoMovieArchetypeAccessHardware.part({
        kind: "accessKeypad",
        ...REFERENCE.accessKeypad,
        plateDepth: 0,
      }),
      /positive/i,
    );
  });
});
