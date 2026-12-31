import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeFryingPan } from "./AutoMovieArchetypeFryingPan";

const HELPER = { length: 0.04, width: 0.08, thickness: 0.01 } as const;

test("stands a skillet on its base with its reference or authored mass", () => {
  assertObjectPart(AutoMovieArchetypeFryingPan.part(), { kg: 1.1 });
  assertObjectPart(AutoMovieArchetypeFryingPan.part({ helperHandle: HELPER, kg: 1.2 }), { kg: 1.2 });
});

test("exposes the grip, rim edge and optional helper grip", () =>
  readObjects(
    {
      pan: AutoMovieArchetypeFryingPan.part(),
      held: AutoMovieArchetypeFryingPan.part({ helperHandle: HELPER }),
    },
    ({ site }) => {
      assertTriple(site("pan", "edge").at, [0, 0.05, 0], "rim");
      assertTriple(site("pan", "grip").out, [0, 1, 0], "handle grip");
      assertTriple(site("held", "helperGrip").out, [0, 1, 0], "helper grip");
    },
  ));

test("honours an authored level handle", () =>
  readObjects(
    { pan: AutoMovieArchetypeFryingPan.part({ diameter: 0.32, handleLength: 0.2, handleRise: 0 }) },
    ({ site }) => {
      assertTriple(site("pan", "edge").at, [0, 0.05, 0], "rim");
      assertTriple(site("pan", "grip").along, [0, 0, 1], "level handle");
    },
  ));
