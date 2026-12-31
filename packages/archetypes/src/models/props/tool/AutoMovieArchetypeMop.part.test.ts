import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeMop } from "./AutoMovieArchetypeMop";

test("stands a mop on its pad", () =>
  assertObjectPart(AutoMovieArchetypeMop.part(), { kg: 0.7, size: [0.3, 1.39, 0.12] }));

test("turns the pad on its cross both ways while the shaft stays", () =>
  readObjects({ mop: AutoMovieArchetypeMop.part({ swivel: 60 }) }, ({ site }) => {
    // The cross lies a shaft's diameter over the pad of 30 mm.
    const pivot: number = 0.055;
    for (const angle of [-60, 60]) {
      const turn: number = (angle * Math.PI) / 180;
      const up: number = pivot - pivot * Math.cos(turn);
      const aside: number = pivot * Math.sin(turn);
      assertTriple(site("mop", "face", { tilt: angle }).at, [0, up, -aside], "tilted");
      assertTriple(site("mop", "face", { roll: angle }).at, [aside, up, 0], "rolled");
      const grip = site("mop", "grip", { tilt: angle, roll: angle });
      assertTriple(grip.at, [0, (0.065 + 1.39) / 2, 0], "shaft");
    }
    // The roll lies on the tilt, so the pad's normal takes both in turn.
    const { out } = site("mop", "face", { tilt: 60, roll: 60 });
    assertTriple(out, [Math.sqrt(3) / 2, -1 / 4, -Math.sqrt(3) / 4], "both");
  }));
