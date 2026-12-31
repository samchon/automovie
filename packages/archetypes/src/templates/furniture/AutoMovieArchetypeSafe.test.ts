import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartPlay } from "../../internal/test/archetypes/assertPartPlay";
import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeSafe } from "./AutoMovieArchetypeSafe";

const INCH = 0.0254;
const sine = (degrees: number): number => Math.sin((degrees * Math.PI) / 180);
const cosine = (degrees: number): number => Math.cos((degrees * Math.PI) / 180);

const STILE = 0.5 * 22.3125 * INCH;
const LINE = STILE - 0.16;
const FRONT = 26 * INCH;

test("opens a safe on either side by its dial, its lever and its door", (): void => {
  for (const [hinge, sign] of [
    [undefined, 1],
    ["left", 1],
    ["right", -1],
  ] as const)
    readPart(AutoMovieArchetypeSafe.part({ hinge }), (safe) => {
      safe.stands("dialFace", [sign * LINE, 1.1, FRONT + 0.03], [0, 0, 1]);
      safe.stands("handleGrip", [sign * (LINE - 0.08), 0.9, FRONT + 0.06], [0, 0, 1]);
      safe.shifts("handleGrip", { combination: 1, handle: 90 }, [sign * 0.08, -0.08, 0]);
      safe.shifts("handleGrip", { combination: 1, handle: 30 }, [
        sign * 0.08 * (1 - cosine(30)),
        -0.08 * sine(30),
        0,
      ]);
      const arm = STILE + LINE;
      safe.shifts("dialFace", { combination: 1, handle: 90, door: 110 }, [
        sign * (arm * cosine(110) - 0.03 * sine(110) - arm),
        0,
        arm * sine(110) + 0.03 * cosine(110) - 0.03,
      ]);
      safe.shifts("dialFace", { dial: 400 }, [0, 0, 0]);
      safe.refuses(
        { combination: 1, handle: 90, door: 111 },
        { combination: 1, handle: 91 },
        { combination: 1, handle: -1 },
      );
    });
});

test("stands a hollow safe with its shelves", (): void => {
  readPart(AutoMovieArchetypeSafe.part(), (safe) => {
    safe.stands("inside", [0, 0.05, 0.05 + 0.5 * (21.25 * INCH - 0.05)], [0, 1, 0]);
    safe.stands("top", [0, 59.25 * INCH, 0.05 + 0.5 * (21.25 * INCH - 0.05)], [0, 1, 0]);
    safe.spans([-15 * INCH, 0, 0], [15 * INCH, 59.25 * INCH, FRONT + 0.07]);
    assert.ok(Math.abs(safe.weigh().mass - 1081 * 0.45359237) <= 1e-6);
    assert.deepEqual(safe.sites(), ["dialFace", "handleGrip", "inside", "top"]);
  });
  readPart(AutoMovieArchetypeSafe.part({ shelves: 3 }), (safe) => {
    const clear = 59.25 * INCH - 0.1;
    for (const shelf of [1, 2, 3]) {
      const { at } = safe.port(`shelf${shelf}`);
      assert.ok(Math.abs(at[1] - (0.0575 + (shelf / 4) * clear)) <= 1e-9, `shelf ${shelf}`);
    }
  });
  refusePart(AutoMovieArchetypeSafe.part({ wall: 22 * INCH }), /positive/);
});

test("holds the shut door of a safe until its lever has drawn the bolts", () =>
  assertPartPlay.catchAtRest(AutoMovieArchetypeSafe.part(), "door", 30, "handle", 90, { combination: 1 }));

test("attaches SAFE_FITS constraints on assembly draw and rejects conflicting fit dimensions", () => {
  const safe = AutoMovieArchetypeSafe.part();
  assert.equal(safe.draw?.family, "safe");
  assert.equal(safe.draw?.constraints?.length, 4);
  refusePart(
    AutoMovieArchetypeSafe.part({ width: 0.6, clearWidth: 0.55, wall: 0.05 }),
    /walls on both sides/,
  );
  refusePart(
    AutoMovieArchetypeSafe.part({ depth: 0.15, door: 0.12, wall: 0.05 }),
    /hollow behind its door/,
  );
  refusePart(
    AutoMovieArchetypeSafe.part({ clearWidth: 0.25, handleInset: 0.16, handleLength: 0.16 }),
    /handle ends before the hinge/,
  );
});
