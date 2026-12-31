import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeMirror } from "./AutoMovieArchetypeMirror";

const RADIAN = Math.PI / 180;
const INCH = 0.0254;

test("hangs the glass of a wall mirror flush in its frame", (): void => {
  for (const [size, width, height] of [
    [undefined, 24, 36],
    ["18x30", 18, 30],
    ["24x72", 24, 72],
  ] as const)
    readPart(AutoMovieArchetypeMirror.part({ kind: "wall", size }), (mirror) => {
      // The foot of the glass is 1.016 m up, and the frame is 3/4 in wide and deep.
      const foot = 1.016 - 0.75 * INCH;
      mirror.spans(
        [-0.5 * width * INCH, foot, 0],
        [0.5 * width * INCH, foot + height * INCH, 0.75 * INCH],
      );
      mirror.stands("face", [0, foot + 0.5 * height * INCH, 0.75 * INCH], [0, 0, 1]);
      assert.ok(Math.abs(mirror.weigh().mass - 9) <= 1e-9);
    });
});

test("tilts a cheval mirror on its pins only where a tilt is stated", (): void => {
  readPart(AutoMovieArchetypeMirror.part({ kind: "cheval" }), (mirror) => {
    mirror.spans([-0.26, 0, -0.26], [0.26, 1.67, 0.26]);
    mirror.stands("face", [0, 0.855, 0.015], [0, 0, 1]);
    assert.ok(Math.abs(mirror.weigh().mass - 10) <= 1e-9);
    mirror.omits("tilt");
  });
  readPart(AutoMovieArchetypeMirror.part({ kind: "cheval", tilt: 20 }), (mirror) => {
    for (const tilt of [-20, 20])
      mirror.shifts("face", { tilt }, [
        0,
        -0.015 * Math.sin(tilt * RADIAN),
        0.015 * (Math.cos(tilt * RADIAN) - 1),
      ]);
    mirror.refuses({ tilt: 20.1 }, { tilt: -20.1 });
  });
});

test("refuses a mirror whose frame leaves no glass", (): void =>
  refusePart(AutoMovieArchetypeMirror.part({ kind: "wall", frame: 0.4 }), /positive/));
