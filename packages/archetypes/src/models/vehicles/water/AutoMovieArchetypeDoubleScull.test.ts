import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeDoubleScull } from "./AutoMovieArchetypeDoubleScull";

describe("AutoMovieArchetypeDoubleScull vehicle", (): void => {
  test("has two sculling stations, each with a slide, two oars and its places", (): void => {
    const part = AutoMovieArchetypeDoubleScull.part();
    readPart(part, (scull) => {
      const siteIds = new Set(scull.sites());
      for (const station of ["bow", "stroke"]) {
        scull.port(`${station}Seat`, { [`${station}Slide`]: 0.1 });
        for (const site of ["Seat", "LeftFoot", "RightFoot"])
          assert.ok(siteIds.has(`${station}${site}`), `${station}${site}`);
        for (const side of ["Left", "Right"]) {
          for (const move of ["Sweep", "Dip", "Feather"])
            scull.port(`${station}${side}Tip`, { [`${station}${side}${move}`]: 5 });
          for (const site of ["Grip", "Tip"])
            assert.ok(siteIds.has(`${station}${side}${site}`), `${station}${side}${site}`);
        }
      }
    });
    assertPartDetail(part, {
      ports: ["bowSeat", "strokeSeat", "bowLeftGrip", "strokeRightTip"],
      state: { bowSlide: 0.1, bowLeftSweep: 20, bowLeftDip: 10 },
      label: "double-scull",
    });
  });

  test("honors oar raise and sweep limits and refuses out-of-range travel", (): void => {
    readPart(AutoMovieArchetypeDoubleScull.part({ oarRaise: 15, oarSweep: 60 }), (scull) => {
      scull.port("bowLeftTip", { bowLeftDip: 15, bowLeftSweep: 60 });
      scull.refuses({ bowLeftDip: 16 }, { bowLeftSweep: 61 });
    });
    refusePart(AutoMovieArchetypeDoubleScull.part({ beam: 0 }), /no volume|divisor is zero|positive/i);
  });
});
