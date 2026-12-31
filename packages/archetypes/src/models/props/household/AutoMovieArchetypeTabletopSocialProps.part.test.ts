import { AutoMovieGeometryModel } from "@automovie/geometry";
import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { assertPartColorChange } from "../../../internal/test/parts/assertPartColorChange";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertMatterMass } from "../../../internal/test/parts/assertMatterMass";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeTabletopSocialProps } from "./AutoMovieArchetypeTabletopSocialProps";

type Triple = readonly [number, number, number];

/** A level place turned about an upright line, degrees and right-handed. */
function turned([x, y, z]: Triple, [px, pz]: readonly [number, number], degrees: number): Triple {
  const [sine, cosine] = [
    Math.sin((degrees * Math.PI) / 180),
    Math.cos((degrees * Math.PI) / 180),
  ];
  const [dx, dz] = [x - px, z - pz];
  return [px + dx * cosine + dz * sine, y, pz - dx * sine + dz * cosine];
}

test("cuts a deck of cards and opens it into an even fan", () => {
  const part = AutoMovieArchetypeTabletopSocialProps.part();
  // The print on the top card stands out by a tenth of a card.
  assertObjectPart(part, { kg: 0.095, size: [0.063, 52.1 * 0.0003, 0.088] });
  readObjects({ deck: part }, ({ site, port }) => {
    const pivot = [0.0235, -0.036] as const;
    const top: Triple = [0, 0.0156, 0];
    assertTriple(
      site("deck", "topCard", { fanPivot: 110 }).at,
      turned(top, pivot, 110),
      "top card of the open fan",
    );
    // The cards are numbered from 0 to 51, so the 18th turns by a third.
    assertTriple(
      port("deck", "joint:card17", { fanPivot: 110 }).along,
      turned([1, 0, 0], [0, 0], 110 / 3),
      "lower card of the open fan",
    );
    const cut = port("deck", "joint:card34", { fanPivot: 90, cut: 0.075 });
    assertTriple(cut.along, turned([1, 0, 0], [0, 0], 60), "upper card of the open fan");
    assertTriple(cut.at, [pivot[0] - 0.075, 34 * 0.0003, pivot[1]], "line of the cut half");
    assertTriple(site("deck", "rightHalf", { cut: 0.075 }).at, [-0.075, 39 * 0.0003, 0], "upper half");
    assertTriple(site("deck", "leftHalf", { cut: 0.075 }).at, [0, 13 * 0.0003, 0], "lower half");
  });
});

test("opens a hand of cards evenly to both sides", () => {
  const part = AutoMovieArchetypeTabletopSocialProps.part({ kind: "cardHand" });
  assertObjectPart(part, { kg: 0.009, size: [0.063, 5.1 * 0.0003, 0.088] });
  readObjects({ five: part, two: AutoMovieArchetypeTabletopSocialProps.part({ kind: "cardHand", cards: 2 }) }, ({ compiler, site, port }) => {
    const joints = requireArchetypeFixture(compiler.model.product(
      { type: "reference", target: "part-model", id: "five" }, { type: "joints" },
    ));
    assert.deepEqual(joints.map(({ id }) => id).sort(), ["card0", "card1", "card3", "fan"]);
    for (const [card, degrees] of [[0, -30], [1, -15], [3, 15]] as const)
      assertTriple(
        port("five", `joint:card${card}`, { fan: 30 }).along,
        turned([1, 0, 0], [0, 0], degrees),
        `card ${card} of five`,
      );
    assertTriple(port("two", "joint:card0", { fan: 20 }).along, turned([1, 0, 0], [0, 0], -20), "lower of two");
    assertTriple(
      site("five", "mouth", { fan: 30 }).at,
      turned([0, 4.5 * 0.0003, 0.044], [0, -0.032], 30),
      "far edge of the top card",
    );
    assertTriple(site("five", "pinch", { fan: 30 }).at, [0, 2.5 * 0.0003, -0.032], "hold of the hand");
  });
});

test("gives each card of a deck its own name and the places to lie on another", () => {
  assert.deepEqual(
    AutoMovieArchetypeTabletopSocialProps.deckOfCards(AutoMovieCompiler.collection, { cards: 3, id: "deal" }).value.map(({ id }) => id),
    ["deal0", "deal1", "deal2"],
  );
  const card = AutoMovieArchetypeTabletopSocialProps.part({ kind: "singleCard" });
  assertObjectPart(card, { kg: 0.0018, size: [0.063, 1.1 * 0.0003, 0.088] });
  assertMatterMass(AutoMovieArchetypeTabletopSocialProps.part({ kind: "singleCard", cardWidth: 0.063 }), 0.0018);
  readObjects({ card }, ({ site }) => {
    for (const [under, over] of [["rest", "top"], ["pivot", "pivotTop"]] as const) {
      const [low, high] = [site("card", under), site("card", over)];
      assertTriple([high.at[0] - low.at[0], high.at[1] - low.at[1], high.at[2] - low.at[2]], [0, 0.0003, 0], over);
      assertTriple(low.out, [0, -1, 0], under);
      assertTriple(high.out, [0, 1, 0], over);
    }
  });
});

test("draws the tray of a matchbox out with its matches", () => {
  const part = AutoMovieArchetypeTabletopSocialProps.part({ kind: "matchbox" });
  assertObjectPart(part, { kg: 0.007, size: [0.036 + 2 * 0.0002, 0.015, 0.053] });
  readObjects({ box: part }, ({ site }) => {
    // The heads lie on a floor of 1 mm over the sleeve's 1 mm.
    assertTriple(site("box", "trayInside", { tray: 0.035 }).at, [0, 0.0054, 0.035], "room over the matches");
    const push = site("box", "trayPush", { tray: 0.035 });
    assertTriple(push.at, [0, 0.001 + 0.01275 / 2, 0.035 - 0.0265], "end of the open tray");
    assertTriple(push.out, [0, 0, -1], "way of that end");
    assertTriple(site("box", "strikeStrip", { tray: 0.035 }).at, [0.0182, 0.0075, 0], "striking strip");
  });
});

test("an empty tray exposes the floor even when pulled halfway out", () =>
  readObjects({ box: AutoMovieArchetypeTabletopSocialProps.part({ kind: "matchbox", matches: 0 }) }, ({ site }) => {
    assertTriple(site("box", "trayInside", { tray: 0.0175 }).at, [0, 0.002, 0.0175], "empty tray");
  }));

test("lays a match on its head", () => {
  const part = AutoMovieArchetypeTabletopSocialProps.part({ kind: "matchStick" });
  assertObjectPart(part, { kg: 0.00013, size: [0.0034, 0.0034, 0.045] });
  readObjects({ match: part }, ({ site }) => {
    assertTriple(site("match", "grip").at, [0, 0.0017, -0.003], "bare stick");
    assertTriple(site("match", "head").at, [0, 0.0017, 0.0225], "tip of the head");
  });
});

test("presses each button of a chess clock by itself", () => {
  const part = AutoMovieArchetypeTabletopSocialProps.part({ kind: "chessClock", reading: { left: "0:09.4" } });
  assertObjectPart(part, { kg: 0.35, size: [0.2, 0.085 + 0.012, 0.07 + 1.1 * 0.0018] });
  assertMatterMass(AutoMovieArchetypeTabletopSocialProps.part({ kind: "chessClock", width: 0.2 }), 0.35);
  readObjects({ clock: part }, ({ site }) => {
    const pressed = { leftButton: 0.006 };
    assertTriple(site("clock", "leftButton", pressed).at, [0.05, 0.091, 0], "pressed button");
    assertTriple(site("clock", "rightButton", pressed).at, [-0.05, 0.097, 0], "other button");
  });
});

test("gives each loose card its stated stock, print and fan pivot", () => {
  const deck = AutoMovieArchetypeTabletopSocialProps.deckOfCards(AutoMovieCompiler.collection, {
    cards: 2,
    cardWidth: 0.08,
    cardLength: 0.11,
    cardThickness: 0.0005,
    fanInset: 0.009,
    kg: 0.003,
    colors: { face: "#626bad", back: "#db681e" },
  });
  assert.ok(deck.success);
  assert.equal(deck.value.length, 2);
  for (const card of deck.value) {
    const result = AutoMovieGeometryModel.assemblePart(card);
    assert.ok(result.success, JSON.stringify(result.success ? null : result.errors));
    const { model, sites } = result.value;
    const { x, y, z } = sites.pivotTop!.restFrame.translation;
    assertTriple([x, y, z], [0.031, 0.0005, -0.046], "pivot over the face");
    assert.ok(model.properties && Math.abs(model.properties.mass - 0.003) < 1e-9);
    assert.deepEqual(
      model.materials.map(({ baseColor }) => baseColor.hex).sort(),
      ["#626bad", "#db681e"],
    );
  }
});

test("cuts an odd deck below its middle card and fans a four-card hand", () => {
  const stock = {
    cardWidth: 0.08, cardLength: 0.12, cardThickness: 0.0005, corner: 0.004,
    margin: 0.003, fanInset: 0.014, fanAngle: 90,
  };
  const deck = AutoMovieArchetypeTabletopSocialProps.part({ ...stock, kind: "cardDeck", cards: 5, cut: 0.06 });
  const hand = AutoMovieArchetypeTabletopSocialProps.part({ ...stock, kind: "cardHand", cards: 4 });
  readObjects({ deck, hand }, ({ site, port }) => {
    const cut = { cut: 0.06 };
    assertTriple(site("deck", "leftHalf", cut).at, [0, 0.0005, 0], "two cards below the cut");
    assertTriple(site("deck", "rightHalf", cut).at, [-0.06, 0.00175, 0], "three above");
    assertTriple(port("deck", "joint:card2", cut).at, [-0.034, 0.001, -0.046], "cut pivot");
    assertTriple(port("deck", "joint:card2", { fanPivot: 90 }).along,
      turned([1, 0, 0], [0, 0], 45), "middle of the cut deck");
    assert.throws(() => site("deck", "topCard", { cut: 0.0601 }));
    assertTriple(site("hand", "pinch").at, [0, 0.001, -0.046], "four-card pivot");
    for (const [card, angle] of [[1, -15], [2, 15]] as const)
      assertTriple(port("hand", `joint:card${card}`, { fan: 45 }).along,
        turned([1, 0, 0], [0, 0], angle), "inside pair");
    assert.throws(() => site("hand", "mouth", { fan: 45.1 }));
  });
  readPartPieces(deck, (extent, points) => {
    const back = extent("back0");
    assertTriple([back.x.size, back.z.size, back.y.low], [0.074, 0.114, 0.0005], "printed margin");
    assert.ok(points("card0").some(([x, , z]) =>
      Math.abs(x - 0.036) < 1e-7 && Math.abs(z - 0.06) < 1e-7));
  });
});

test("carries the stated match stock on a taller tray past the striking strips", () => {
  const stock = {
    stickLength: 0.05, stickWidth: 0.0025, headLength: 0.008, headDiameter: 0.004,
    head: [{ along: 0, out: 0.8 }, { along: 0.5, out: 1 }, { along: 1, out: 0.5 }],
  };
  const match = AutoMovieArchetypeTabletopSocialProps.part({ kind: "matchStick", ...stock });
  const box = AutoMovieArchetypeTabletopSocialProps.part({
    kind: "matchbox", ...stock, matches: 3, width: 0.05, height: 0.02, length: 0.065,
    wall: 0.002, play: 0.001, strikeLength: 0.055, strikeThickness: 0.0004, trayTravel: 0.04,
  });
  readObjects({ match, box }, ({ site }) => {
    assertTriple(site("match", "grip").at, [0, 0.002, -0.004], "splint");
    assertTriple(site("match", "head").at, [0, 0.002, 0.025], "tip");
    assertTriple(site("box", "trayInside", { tray: 0.04 }).at, [0, 0.008, 0.04], "loaded tray");
    assertTriple(site("box", "strikeStrip").at, [0.0254, 0.01, 0], "strip");
    assert.throws(() => site("box", "trayInside", { tray: 0.0401 }));
  });
  readPartPieces(box, (extent) => {
    const end = extent("trayFront");
    assertTriple([end.x.size, end.y.size, end.z.size], [0.044, 0.015, 0.002], "tray end");
    const strip = extent("strikeStrip");
    assertTriple([strip.x.high, strip.y.size, strip.z.size], [0.0254, 0.016, 0.055], "striking area");
    const splint = extent("match1");
    assertTriple([splint.x.size, splint.y.size, splint.z.size], [0.0025, 0.0025, 0.042], "one stick");
    const head = extent("matchHead2", { tray: 0.04 });
    assertTriple([head.x.high, head.y.high, head.z.high], [0.002 + 0.04 / 3, 0.008, 0.065], "third head");
  });
  readPartPieces(match, (_, points) => {
    const tip = points("head").filter(([, , z]) => Math.abs(z - 0.025) < 1e-7);
    assert.ok(Math.abs(Math.max(...tip.map(([x, y]) => Math.hypot(x, y - 0.002))) - 0.001) < 1e-7);
  });
});

test("lays out two different readings on wider displays and changes the buttons' stroke", () => {
  const clock = AutoMovieArchetypeTabletopSocialProps.part({
    kind: "chessClock", width: 0.24, height: 0.1, depth: 0.08, caseCorner: 0.009,
    displayRise: 0.002, displayWidth: 0.095, displayHeight: 0.04,
    buttonDiameter: 0.04, buttonRise: 0.015, buttonTravel: 0.009,
    reading: { left: "8:8", right: "1:1" },
    sign: { width: 0.4, height: 0.75, bar: 0.1, gap: 0.15, dots: 0.3 },
  });
  readObjects({ clock }, ({ site }) => {
    assertTriple(site("clock", "leftButton", { leftButton: 0.009 }).at, [0.06, 0.106, 0], "pressed");
    assertTriple(site("clock", "rightButton").at, [-0.06, 0.115, 0], "rest");
    assert.throws(() => site("clock", "rightButton", { rightButton: 0.0091 }));
  });
  readPartPieces(clock, (extent, points) => {
    const glass = extent("leftDisplay");
    assertTriple([glass.x.size, glass.y.size, glass.z.high], [0.095, 0.04, 0.042], "glass");
    const time = extent("leftStroke");
    assertTriple([time.x.size, time.y.size, time.z.high], [0.048, 0.03, 0.0422], "two eights");
    assert.ok(Math.abs(extent("rightStroke").x.size - 0.036) < 1e-7);
    assert.ok(Math.abs(extent("leftKey").x.size - 0.04) < 1e-7);
    const upper = extent("leftStroke7");
    const lower = extent("leftStroke8");
    assertTriple([upper.x.size, upper.y.high, lower.y.low], [0.004, 0.058, 0.042], "colon dots");
    assert.ok(points("body").some(([x, y]) => Math.abs(x - 0.111) < 1e-7 && Math.abs(y - 0.1) < 1e-7));
  });
});

test("the stock, print, matches, box and clock take separate finishes", () => {
  for (const key of ["face", "back"] as const)
    assertPartColorChange((color) => AutoMovieArchetypeTabletopSocialProps.part({ kind: "singleCard", colors: { [key]: color } }));
  for (const key of ["head", "stick", "strike", "tray", "sleeve"] as const)
    assertPartColorChange((color) => AutoMovieArchetypeTabletopSocialProps.part({ kind: "matchbox", matches: 2, colors: { [key]: color } }));
  for (const key of ["button", "case", "digits", "display"] as const)
    assertPartColorChange((color) => AutoMovieArchetypeTabletopSocialProps.part({ kind: "chessClock", colors: { [key]: color } }));
});
