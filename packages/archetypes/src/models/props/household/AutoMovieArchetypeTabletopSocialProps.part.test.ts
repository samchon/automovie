import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertMatterMass } from "../../../internal/test/parts/assertMatterMass";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeTabletopSocialProps as Tabletop } from "./AutoMovieArchetypeTabletopSocialProps";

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
  const part = Tabletop.part();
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
  const part = Tabletop.part({ kind: "cardHand" });
  assertObjectPart(part, { kg: 0.009, size: [0.063, 5.1 * 0.0003, 0.088] });
  readObjects({ five: part, two: Tabletop.part({ kind: "cardHand", cards: 2 }) }, ({ site, port }) => {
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
  assert.equal("card2" in part.controls!, false, "the middle card keeps still");
});

test("gives each card of a deck its own name and the places to lie on another", () => {
  assert.deepEqual(
    Tabletop.deckOfCards({ cards: 3, id: "deal" }).map(({ id }) => id),
    ["deal0", "deal1", "deal2"],
  );
  const card = Tabletop.part({ kind: "singleCard" });
  assertObjectPart(card, { kg: 0.0018, size: [0.063, 1.1 * 0.0003, 0.088] });
  assertMatterMass(Tabletop.part({ kind: "singleCard", cardWidth: 0.063 }), 0.0018);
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
  const part = Tabletop.part({ kind: "matchbox" });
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

test("lays a match on its head", () => {
  const part = Tabletop.part({ kind: "matchStick" });
  assertObjectPart(part, { kg: 0.00013, size: [0.0034, 0.0034, 0.045] });
  readObjects({ match: part }, ({ site }) => {
    assertTriple(site("match", "grip").at, [0, 0.0017, -0.003], "bare stick");
    assertTriple(site("match", "head").at, [0, 0.0017, 0.0225], "tip of the head");
  });
});

test("presses each button of a chess clock by itself", () => {
  const part = Tabletop.part({ kind: "chessClock", reading: { left: "0:09.4" } });
  assertObjectPart(part, { kg: 0.35, size: [0.2, 0.085 + 0.012, 0.07 + 1.1 * 0.0018] });
  assertMatterMass(Tabletop.part({ kind: "chessClock", width: 0.2 }), 0.35);
  readObjects({ clock: part }, ({ site }) => {
    const pressed = { leftButton: 0.006 };
    assertTriple(site("clock", "leftButton", pressed).at, [0.05, 0.091, 0], "pressed button");
    assertTriple(site("clock", "rightButton", pressed).at, [-0.05, 0.097, 0], "other button");
  });
});
