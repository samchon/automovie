import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { assertRoundMass } from "../../../internal/test/parts/assertRoundMass";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeBeverageSingleUse } from "./AutoMovieArchetypeBeverageSingleUse";

test("opens a can by its tab and leaves the flap down when the tab comes back", () => {
  assertObjectPart(AutoMovieArchetypeBeverageSingleUse.part(), {
    kg: 0.015,
    size: [0.066, 0.12, 0.066],
    tolerance: 5e-4,
    // Only the drawn flap goes with it.
    bare: ["mouthFlap"],
  });
  readObjects({ can: AutoMovieArchetypeBeverageSingleUse.part() }, ({ site }) => {
    // The tab lies 1.2 mm over the plate, which is 4 mm under the rim, and ends 22 mm behind.
    const foot: number = 0.116 + 1.5 * 0.0008;
    assertTriple(site("can", "tabEdge").at, [0, foot + 0.0004, -0.022], "tab down");
    const sine: number = Math.sin(Math.PI / 3);
    assertTriple(
      site("can", "tabEdge", { pullTab: 60 }).at,
      [0, foot + 0.0002 + 0.022 * sine, -0.011 + 0.0004 * sine],
      "tab up",
    );
    assertTriple(site("can", "tabEdge", { mouthFlap: 90 }).at, [0, foot + 0.0004, -0.022], "tab");
  });
});

test("lays a cup's lid on its rim and stands a straw in it", () => {
  const straw = { diameter: 0.006, length: 0.18 } as const;
  assertObjectPart(AutoMovieArchetypeBeverageSingleUse.part({ kind: "takeawayCup" }), { kg: 0.02 });
  assertObjectPart(AutoMovieArchetypeBeverageSingleUse.part({ kind: "takeawayLid" }), { kg: 0.003, foot: -0.4 * 0.012 });
  readObjects(
    {
      cup: AutoMovieArchetypeBeverageSingleUse.part({ kind: "takeawayCup" }),
      wider: AutoMovieArchetypeBeverageSingleUse.part({ kind: "takeawayCup", lowerDiameter: 0.076, lid: false }),
      open: AutoMovieArchetypeBeverageSingleUse.part({ kind: "takeawayCup", lid: false }),
      straw: AutoMovieArchetypeBeverageSingleUse.part({ kind: "takeawayCup", straw }),
      lid: AutoMovieArchetypeBeverageSingleUse.part({ kind: "takeawayLid" }),
      given: AutoMovieArchetypeBeverageSingleUse.part({
        kind: "takeawayCup",
        lid: AutoMovieArchetypeBeverageSingleUse.part({ kind: "takeawayLid", rimDiameter: 0.09 }),
      }),
    },
    ({ site, weigh }) => {
      // The cup is 11 cm high, and its lid's plate 0.6 of 12 mm over the rim.
      assertTriple(site("cup", "lidEdge").at, [0, 0.11 + 0.0072, 0], "lid on the cup");
      assertTriple(site("open", "lip").at, [0, 0.11, 0.045 - 0.0006], "rim without a lid");
      // Widening only the lower wall by 8 mm shifts each mid-sleeve contact 2 mm.
      for (const [id, radius] of [["open", 0.0375], ["wider", 0.0395]] as const) {
        assertTriple(site(id, "leftGrip").at, [radius, 0.06, 0], id);
        assertTriple(site(id, "rightGrip").at, [-radius, 0.06, 0], id);
        assertTriple(site(id, "lip").at, [0, 0.11, 0.0444], id);
      }
      const lip = site("lid", "lip").at;
      assertTriple(site("cup", "lip").at, [lip[0], lip[1] + 0.11, lip[2]], "spout");
      // Another lid comes to the rim by its base as the own one does.
      assertTriple(site("given", "lip").at, site("cup", "lip").at, "spout of another lid");
      assertTriple(site("straw", "strawTip").at, [0, 0.0012 + 0.18, 0], "end of the straw");
      // A straw of 6 mm has a wall of 0.45 mm of polypropylene.
      const wall: number = Math.PI * (0.003 ** 2 - 0.00255 ** 2) * 0.18;
      const { mass } = weigh("straw");
      const { mass: covered } = weigh("given");
      assertRoundMass(mass - covered, 925 * wall);
    },
  );
});
