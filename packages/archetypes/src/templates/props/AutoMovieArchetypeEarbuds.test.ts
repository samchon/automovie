import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPart } from "../../internal/test/archetypes/readPart";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeEarbuds } from "./AutoMovieArchetypeEarbuds";

// The head of 17 mm and the tip that stands 5 mm out of it. The flat sectors of the rounds leave
// at most 0.13 mm of them.
test.each(["left", "right"] as const)("stands the %s earbud on its stem", (side) =>
  assertObjectPart(AutoMovieArchetypeEarbuds.part({ kind: "earbud", side }), {
    kg: 0.005,
    size: [0.022, 0.0373, 0.017],
    tolerance: 3e-4,
  }));

test("stands the earbud case shut and opens its lid to both limits", () =>
  assertObjectPart(AutoMovieArchetypeEarbuds.part({ kind: "chargingCase" }), {
    kg: 0.045,
    size: [0.068, 0.045, 0.025],
  }));

test("turns the tip of each earbud inward and its touch face outward", () =>
  readObjects(
    {
      left: AutoMovieArchetypeEarbuds.part({ kind: "earbud" }),
      right: AutoMovieArchetypeEarbuds.part({ kind: "earbud", side: "right" }),
    },
    ({ site }) => {
      for (const [id, medial] of [["left", -1], ["right", 1]] as const) {
        const [wear, touch] = [site(id, "wear"), site(id, "touchPush")];
        assertTriple(wear.at, [medial * 0.0135, 0.0288, 0], `${id} tip`);
        assertTriple(wear.out, [medial, 0, 0], `${id} tip looks inward`);
        assertTriple(touch.at, [-medial * 0.0085, 0.0288, 0], `${id} touch face`);
        assertTriple(touch.out, [-medial, 0, 0], `${id} touch face looks outward`);
        assertTriple(site(id, "stemGrip").at, [0, 0.011, 0], `${id} stem`);
      }
    },
  ));

test("a deeper case lifts the thumb rest through the chosen angle without lifting the pockets", () => {
  const box = AutoMovieArchetypeEarbuds.part({
    kind: "chargingCase", caseHeight: 0.05, caseDepth: 0.03, lidHeight: 0.016, lidAngle: 90,
    build: { wall: 0.125 },
  });
  readObjects({ box }, ({ site }) => {
    const open = { lid: 90 };
    assertTriple(site("box", "lidPush").at, [0, 0.041, 0.015], "shut");
    assertTriple(site("box", "lidPush", open).at, [0, 0.064, -0.022], "open");
    assertTriple(site("box", "leftMouth", open).at, [0.017, 0.034, 0], "pocket");
  });
  readPart(box, (part) => part.refuses({ lid: 91 }));
  readPart(AutoMovieArchetypeEarbuds.part({ kind: "earbud" }), (bud) => bud.omits("lid"));
});

test("holds both earbuds in the pockets of the case under its lid", () => {
  const loaded = AutoMovieArchetypePart.assemble({
    base: "case",
    uses: {
      case: AutoMovieArchetypePart.use(AutoMovieArchetypeEarbuds.part({ kind: "chargingCase" })),
      left: AutoMovieArchetypePart.use(AutoMovieArchetypeEarbuds.part({ kind: "earbud", side: "left" })),
      right: AutoMovieArchetypePart.use(AutoMovieArchetypeEarbuds.part({ kind: "earbud", side: "right" })),
    },
    joins: {
      left: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("case", "leftPocket"), AutoMovieArchetypePart.ref("left", "base")),
      right: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("case", "rightPocket"), AutoMovieArchetypePart.ref("right", "base")),
    },
    controls: { lid: AutoMovieArchetypePart.ref("case", "lid") },
    ports: { base: AutoMovieArchetypePart.ref("case", "base") },
    sites: {
      lidPush: AutoMovieArchetypePart.ref("case", "lidPush"),
      leftMouth: AutoMovieArchetypePart.ref("case", "leftMouth"),
      rightMouth: AutoMovieArchetypePart.ref("case", "rightMouth"),
      leftTouch: AutoMovieArchetypePart.ref("left", "touchPush"),
      rightTouch: AutoMovieArchetypePart.ref("right", "touchPush"),
    },
  });
  readObjects({ loaded }, ({ site, weigh, extent }) => {
    const { mass } = weigh("loaded");
    assert.ok(Math.abs(mass - 0.055) <= 1e-9, `${mass} kg`);
    const { min, max } = extent("loaded");
    assertTriple([min.x, min.y, min.z], [-0.034, 0, -0.0125], "nothing stands out below");
    assertTriple([max.x, max.y, max.z], [0.034, 0.045, 0.0125], "nothing stands out above");
    // The lid of 14 mm turns about the rear edge of the seam at 31 mm.
    const open = { lid: 90 };
    assertTriple(site("loaded", "lidPush").at, [0, 0.037125, 0.0125], "lid shut");
    const lifted = site("loaded", "lidPush", open);
    assertTriple(lifted.at, [0, 0.056, -0.018625], "lid open");
    assertTriple(lifted.out, [0, 1, 0], "the lid's front looks up");
    for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
      const mouth = site("loaded", `${side}Mouth`, open);
      assertTriple(mouth.at, [sign * 0.017, 0.031, 0], `${side} mouth stays`);
      assertTriple(mouth.out, [0, 1, 0], `${side} mouth looks up`);
      // The pocket's floor is 1.75 mm high.
      assertTriple(
        site("loaded", `${side}Touch`, open).at,
        [sign * 0.0255, 0.03055, 0],
        `${side} bud stays`,
      );
    }
  });
});
