import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { tallyPartColors } from "../../internal/test/archetypes/tallyPartColors";
import { AutoMovieArchetypeUnits } from "../../primitives/physics/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeRowingMachine } from "./AutoMovieArchetypeRowingMachine";

const gym = { ...GYM_INPUTS.rower, legs: "standard" } as const satisfies AutoMovieArchetypeRowingMachine.IPartParams;
/** The maker's machine on its standard legs: a seat 14 in high, 57 lb in all. */
const STANDARD = { seatHeight: 14 * AutoMovieArchetypeUnits.INCH, mass: 57 * AutoMovieArchetypeUnits.POUND } as const;
/** An author's own short machine for a child, low and closed, on no maker's legs. */
const short = {
  legs: "specimen",
  length: 1.7,
  width: 0.5,
  seatHeight: 0.28,
  massKg: 18,
  chain: 0.004,
  handleWidth: 0.36,
  rail: 0.06,
  seatWidth: 0.24,
  seatDepth: 0.2,
  seatThickness: 0.04,
  reach: 0.7,
  plateWidth: 0.1,
  plateHeight: 0.22,
  plateThickness: 0.015,
  tilt: 50,
  grip: 0.025,
  footDepth: 0.05,
  caseWidth: 0.2,
  caseHeight: 0.3,
  caseDepth: 0.3,
  handleRise: 0.28,
  handleInset: 0.33,
  plateInset: 0.42,
  plateGap: 0.12,
  seatTravel: 0.55,
  handleTravel: 0.8,
} as const satisfies AutoMovieArchetypeRowingMachine.IPartParams;

describe("AutoMovieArchetypeRowingMachine", (): void => {
  test("stands at standard and authored sizes, slides seat and handle, and turns its fan", (): void => {
    const parts = {
      standard: AutoMovieArchetypeRowingMachine.part(gym),
      short: AutoMovieArchetypeRowingMachine.part({ ...short, colors: { housing: "#184e61" } }),
      raised: AutoMovieArchetypeRowingMachine.part({ ...gym, seatHeight: 0.45 }),
      closed: AutoMovieArchetypeRowingMachine.part({ ...gym, fan: undefined }),
    };
    const fixture = openPartFixture(parts);
    try {
      assert.equal(tallyPartColors(fixture, "short")["#184e61"], 1);
      for (const [key, params, length, width, seat, mass] of [
        ["standard", gym, 2.4384, 0.6096, STANDARD.seatHeight, STANDARD.mass],
        ["short", short, 1.7, 0.5, 0.28, 18],
      ] as const) {
        const extent = fixture.extent(key);
        assertNear(extent.min.y, 0, `${key} floor`);
        assertNear(extent.max.z - extent.min.z, length, `${key} length`);
        assertNear(extent.max.x - extent.min.x, width, `${key} width`);
        assertNear(fixture.port(key, "seat").at[1], seat, `${key} seat height`);
        assertNear(fixture.weigh(key).mass, mass, `${key} mass`);
        const front = length / 2;
        const pitch = (params.tilt * Math.PI) / 180;
        const halfHeight = params.plateHeight / 2;
        const halfDepth = params.plateThickness / 2;
        for (const [name, side] of [["leftFoot", 1], ["rightFoot", -1]] as const) {
          const sole = fixture.port(key, name);
          assertTriple(sole.at, [
            side * (params.plateGap + params.plateWidth) / 2,
            seat - params.seatThickness + halfHeight * Math.cos(pitch) + halfDepth * Math.sin(pitch),
            front - params.plateInset + halfHeight * Math.sin(pitch) - halfDepth * Math.cos(pitch),
          ], `${key} ${name} touches the tilted face`);
          assertTriple(sole.out, [0, Math.sin(pitch), -Math.cos(pitch)], `${key} ${name} normal`);
        }
        assertNear(fixture.port(key, "seat").at[2], front - params.reach, `${key} seat catch`);
        assertNear(fixture.port(key, "handle").at[2], front - params.handleInset, `${key} handle rest`);
        assertNear(fixture.port(key, "leftGrip").at[0], params.handleWidth / 4, `${key} leftGrip`);
        assertNear(fixture.port(key, "rightGrip").at[0], -params.handleWidth / 4, `${key} rightGrip`);

        const seatRest = fixture.port(key, "seat").at;
        const handleRest = fixture.port(key, "handle").at;
        const pulled = fixture.port(key, "handle", { handleTravel: params.handleTravel }).at;
        assertNear(handleRest[2] - pulled[2], params.handleTravel, `${key} handle pull`);
        assertTriple(fixture.port(key, "seat", { handleTravel: params.handleTravel }).at, seatRest, `${key} seat stays`);
        const slid = fixture.port(key, "seat", { seatTravel: params.seatTravel }).at;
        assertNear(seatRest[2] - slid[2], params.seatTravel, `${key} seat slide`);
        assertTriple(fixture.port(key, "handle", { seatTravel: params.seatTravel }).at, handleRest, `${key} handle stays`);
      }

      assertTriple(
        fixture.port("standard", "seat", { fan: 90 }).at,
        fixture.port("standard", "seat").at,
        "fan turns independently",
      );
      assert.throws(() => fixture.port("closed", "seat", { fan: 90 }), "closed housing has no fan");

      assertNear(fixture.port("raised", "seat").at[1], 0.45, "stated seat");
      assertNear(fixture.weigh("raised").mass, STANDARD.mass, "standard legs mass");
    } finally {
      fixture.close();
    }
    readPartPieces(parts.short, (extent) => {
      const box = extent("flywheel");
      assertTriple([box.x.size, box.y.size, box.z.size], [0.2, 0.3, 0.3], "closed housing");
      assertNear(box.z.high, 0.85, "front edge of the housing");
    });
    assertPartDualDetail({
      standard: parts.standard,
      short: parts.short,
      closed: parts.closed,
    });
  });
});
