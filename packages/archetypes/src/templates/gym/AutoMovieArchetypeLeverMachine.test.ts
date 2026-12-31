import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeLeverMachine } from "./AutoMovieArchetypeLeverMachine";

const { extension, proneCurl, seatedCurl, chestPress } = GYM_INPUTS.leverMachine;
const radians = (degrees: number): number => (degrees * Math.PI) / 180;

function toPartParams<T extends { readonly mass: number }>(
  params: T,
): Omit<T, "mass"> & { readonly massKg: number } {
  const { mass, ...rest } = params;
  return { ...rest, massKg: mass };
}

describe("AutoMovieArchetypeLeverMachine", (): void => {
  test("lifts the stack by a drawn length over a drawn angle", () => {
    const machine = AutoMovieArchetypeLeverMachine.part({
      ...toPartParams(extension),
      stack: { ...extension.stack, rise: { dimension: "rise" } },
      lever: { ...extension.lever, travel: { dimension: "travel" } },
    });
    readPart(AutoMovieArchetypePart.use(machine, {
      draw: { family: "lever", units: { rise: "m", travel: "degrees" }, fixed: { rise: 0.3, travel: 60 } },
    }), (part) => {
      assertNear(part.follows("stack", "lever", 30), 0.15, "half travel");
      assertNear(part.follows("stack", "lever", 60), 0.3, "full travel");
      part.refuses({ lever: 61 });
    });
  });

  test("swings its end round the axis and lifts the coupled weight stack across all variants", (): void => {
    const parts = {
      extension: AutoMovieArchetypeLeverMachine.part(toPartParams(extension)),
      proneCurl: AutoMovieArchetypeLeverMachine.part(toPartParams(proneCurl)),
      seatedCurl: AutoMovieArchetypeLeverMachine.part(toPartParams(seatedCurl)),
      chestPress: AutoMovieArchetypeLeverMachine.part(toPartParams(chestPress)),
    };
    const fixture = openPartFixture(parts);
    try {
      for (const [key, params, id] of [
        ["extension", extension, "roller"],
        ["proneCurl", proneCurl, "roller"],
        ["seatedCurl", seatedCurl, "roller"],
        ["chestPress", chestPress, "leftGrip"],
      ] as const) {
        assertNear(fixture.extent(key).min.y, 0, `${key} floor`);
        assertNear(fixture.weigh(key).mass, params.mass, `${key} mass`);
        for (const share of [0, 0.5, 1]) {
          const swing = params.lever.travel * share;
          const angle = radians(params.lever.start + (params.lever.way === "raise" ? swing : -swing));
          const place = fixture.port(key, id, { lever: swing }).at;
          assertNear(place[1], params.pivot.height - params.lever.arm * Math.cos(angle), `${key} ${share} y`);
          assertNear(place[2], params.pivot.ahead + params.lever.arm * Math.sin(angle), `${key} ${share} z`);
        }
        assert.deepEqual(
          fixture.port(key, "seat", { lever: params.lever.travel }).at,
          fixture.port(key, "seat").at,
        );
      }

      assertNear(fixture.port("seatedCurl", "lapRest").at[1], seatedCurl.seat.height + seatedCurl.lap.rise, "lap");
      assertNear(
        fixture.port("chestPress", "leftGrip").at[0] - fixture.port("chestPress", "rightGrip").at[0],
        chestPress.lever.spacing - chestPress.end.length,
        "chest press grips",
      );
      assert.ok(!fixture.sites("proneCurl").includes("backRest"), "prone curl has no backrest");
    } finally {
      fixture.close();
    }

    readPart(parts.extension, (part) => {
      assertNear(part.follows("stack", "lever", extension.lever.travel), extension.stack.rise, "full stack lift");
      assertNear(part.follows("stack", "lever", extension.lever.travel / 2), extension.stack.rise / 2, "half lift");
    });
    assertPartDualDetail(parts);
  });
});
