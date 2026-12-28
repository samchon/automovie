import { describe, test } from "vitest";

import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeTurnstile } from "./AutoMovieArchetypeTurnstile";

const REFERENCE = AutoMovieArchetypeTurnstile.REFERENCE;

describe("AutoMovieArchetypeTurnstile", (): void => {
  test("gives a tripod one turning barrier and a flap gate two leaves", (): void => {
    readPart(
      AutoMovieArchetypeTurnstile.part({ kind: "tripod", ...REFERENCE.tripod }),
      (tripod) => {
        tripod.port("base", { barrierArm: 45 });
        tripod.refuses({ leftPaddleLeaf: 10 }, { rightPaddleLeaf: 10 });
      },
    );
    readPart(
      AutoMovieArchetypeTurnstile.part({ kind: "flap", ...REFERENCE.flap }),
      (flap) => {
        flap.port("base", { leftPaddleLeaf: 45, rightPaddleLeaf: 45 });
        flap.refuses({ barrierArm: 10 });
      },
    );
  });

  test("refuses a non-positive arm length", (): void => {
    refusePart(
      AutoMovieArchetypeTurnstile.part({
        kind: "tripod",
        ...REFERENCE.tripod,
        armLength: 0,
      }),
      /divisor is zero|heights must increase|positive|armLength/i,
    );
  });
});
