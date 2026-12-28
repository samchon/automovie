import assert from "node:assert/strict";
import { test } from "vitest";

import { assertHighDetailKeeps } from "../../../internal/test/archetypes/assertHighDetailKeeps";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeFootballFlag as FootballFlag } from "./AutoMovieArchetypeFootballFlag";
import { AutoMovieArchetypeGlove as Glove } from "./AutoMovieArchetypeGlove";
import { AutoMovieArchetypeIceSkate as IceSkate } from "./AutoMovieArchetypeIceSkate";
import { AutoMovieArchetypeKendoDo as KendoDo } from "./AutoMovieArchetypeKendoDo";
import { AutoMovieArchetypeKendoKote as KendoKote } from "./AutoMovieArchetypeKendoKote";
import { AutoMovieArchetypeKendoMen as KendoMen } from "./AutoMovieArchetypeKendoMen";
import { AutoMovieArchetypeKendoTare as KendoTare } from "./AutoMovieArchetypeKendoTare";
import { AutoMovieArchetypeLandingMat as LandingMat } from "./AutoMovieArchetypeLandingMat";
import { AutoMovieArchetypeLariat as Lariat } from "./AutoMovieArchetypeLariat";
import { AutoMovieArchetypePogoStick as PogoStick } from "./AutoMovieArchetypePogoStick";
import { AutoMovieArchetypeTransitionRack as TransitionRack } from "./AutoMovieArchetypeTransitionRack";

const near = (
  actual: number,
  expected: number,
  what: string,
  tolerance: number = 1e-5,
): void =>
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${what}: ${actual} instead of ${expected}`,
  );

test("declares all four kendo armour pieces with struck targets and articulated hinges", () => {
  readPart(KendoDo.part(), (kdo) => {
    near(kdo.weigh().mass, 1.2, "do mass");
    assert.deepEqual(kdo.sites(), ["hidariDo", "migiDo", "wear"]);
  });

  readPart(KendoKote.part({ hand: "left" }), (kote) => {
    near(kote.weigh().mass, 0.25, "kote mass");
    assert.deepEqual(kote.sites(), ["kote", "wear"]);
    kote.refuses({ wrist: -5 });
  });

  readPart(KendoMen.part({ bars: 6 }), (men) => {
    near(men.weigh().mass, 1.2, "men mass");
    assert.deepEqual(men.sites(), ["men", "tsuki", "wear"]);
    men.refuses({ throat: -5 });
  });

  readPart(KendoTare.part(), (tare) => {
    near(tare.weigh().mass, 0.5, "tare mass");
    assert.deepEqual(tare.sites(), ["wear"]);
    tare.refuses({ hangMiddle: -5 });
  });
});

for (const [kind, hand] of [["fielder", "left"], ["catcher", "right"]] as const) {
  const size = Glove.REFERENCE[kind];
  test(`keeps the stalls flat between the two faces of the open ${kind} glove`, () => {
    const fixture = openPartFixture({ glove: Glove.part({ kind, hand }) });
    try {
      const { min, max } = fixture.extent("glove");
      near(min.y, 0, "back");
      near(max.y, size.thickness! / 2, "palm");
    } finally {
      fixture.close();
    }
  });

  test(`the ${kind} glove leans its thumb along the widening web`, () => {
    const fixture = openPartFixture({ glove: Glove.part({ kind, hand }) });
    try {
      const { min, max } = fixture.extent("glove");
      const angle = Math.atan2(size.webTop! - size.webBottom!, size.webDepth!);
      const run = size.thumbLength! - size.heelLength! - size.tipLength!;
      const root = size.width! / 2 + size.webBottom!;
      const edge = root + size.thumbWidth! * Math.cos(angle) + run * Math.sin(angle);
      near(hand === "left" ? max.x : -min.x, edge, "outside of thumb before the tip");
    } finally {
      fixture.close();
    }
  });
}

test("declares baseball glove, ice skate, flag, landing mat, lariat, pogo stick and transition rack", () => {
  readPart(Glove.part({ kind: "fielder" }), (fielder) => {
    near(fielder.weigh().mass, 0.6, "fielder mass");
    assert.deepEqual(fielder.sites(), ["hand", "pocket"]);
    fielder.refuses({ fold: -10 });
  });
  readPart(Glove.part({ kind: "catcher", hand: "right" }), (mitt) => {
    near(mitt.weigh().mass, 0.8, "catcher mass");
    assert.deepEqual(mitt.sites(), ["hand", "pocket"]);
  });

  readPart(IceSkate.part(), (skate) => {
    near(skate.weigh().mass, 0.7, "skate mass");
    assert.deepEqual(skate.sites(), ["blade", "boot", "leftEdge", "rightEdge"]);
    skate.refuses({ ankle: -5 });
  });

  readPart(FootballFlag.part(), (flag) => {
    near(flag.weigh().mass, 0.02, "flag mass");
    assert.deepEqual(flag.sites(), ["grip", "mount", "tip"]);
    flag.refuses({ fold1: 90 });
  });

  readPart(LandingMat.part({ kind: "poleVault", frontPads: true }), (mat) => {
    near(mat.weigh().mass, 450, "mat mass");
    assert.deepEqual(mat.sites(), ["top"]);
  });

  const foamMat = LandingMat.part({
    kind: "highJump",
    foam: {
      area: 0.25,
      readings: [{ load: 700, depth: 0.22 }],
      greatest: 0.45,
      source: "high-jump mat compression test",
    },
  });
  readPart(foamMat, (mat) => {
    near(mat.weigh().mass, 450, "foam mat mass");
    assert.deepEqual(mat.sites(), ["top"]);
  });
  const bedUse = foamMat.uses["mat/bed"];
  assert.ok(bedUse !== undefined && "type" in bedUse.part && bedUse.part.type === "leaf");
  assert.equal(bedUse.part.yields?.type, "squeeze");
  assert.equal(bedUse.part.drawing, undefined);

  readPart(Lariat.part({ turns: 3 }), (rope) => {
    near(rope.weigh().mass, 0.6, "lariat mass");
    assert.deepEqual(rope.sites(), ["coils", "eye", "hondo", "loop", "spoke", "tail"]);
    rope.refuses({ close: -0.05 });
  });

  readPart(PogoStick.part(), (pogo) => {
    near(pogo.weigh().mass, 3.5, "pogo mass");
    assert.deepEqual(pogo.sites(), ["foot", "leftGrip", "leftPedal", "rightGrip", "rightPedal"]);
    const rest = pogo.port("foot").at;
    const pushed = pogo.port("foot", { tip: 0.1 }).at;
    near(pushed[1] - rest[1], 0.1, "tip slides up");
    pogo.refuses({ tip: -0.01 });
  });

  readPart(TransitionRack.part(), (rack) => {
    near(rack.weigh().mass, 15, "rack mass");
    assert.deepEqual(rack.sites(), ["bar"]);
    rack.stands("bar", [0, 0.8, 0], [0, 1, 0]);
  });
});

test("keeps mass, places and size of kendo and sport equipment parts in high detail", () =>
  assertHighDetailKeeps({
    kendoDo: KendoDo.part(),
    kendoKote: KendoKote.part(),
    kendoMen: KendoMen.part({ bars: 6 }),
    kendoTare: KendoTare.part(),
    fielderGlove: Glove.part({ kind: "fielder" }),
    catcherGlove: Glove.part({ kind: "catcher" }),
    iceSkate: IceSkate.part(),
    footballFlag: FootballFlag.part(),
    landingMat: LandingMat.part({ kind: "poleVault", frontPads: true }),
    lariat: Lariat.part({ turns: 2 }),
    pogoStick: PogoStick.part(),
    transitionRack: TransitionRack.part(),
  }));
