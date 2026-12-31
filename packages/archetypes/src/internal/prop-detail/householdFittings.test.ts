import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeCargoPod } from "../../models/props/container/AutoMovieArchetypeCargoPod";
import { AutoMovieArchetypePlankCoffer } from "../../models/props/container/AutoMovieArchetypePlankCoffer";
import { AutoMovieArchetypePourVessel } from "../../models/props/container/AutoMovieArchetypePourVessel";
import { AutoMovieArchetypeScenicBasket } from "../../models/props/container/AutoMovieArchetypeScenicBasket";
import { AutoMovieArchetypeSqueezeTube } from "../../models/props/container/AutoMovieArchetypeSqueezeTube";
import { AutoMovieArchetypeZipperPouch } from "../../models/props/container/AutoMovieArchetypeZipperPouch";
import { AutoMovieArchetypeBook } from "../../models/props/household/AutoMovieArchetypeBook";
import { AutoMovieArchetypeChopsticks } from "../../models/props/household/AutoMovieArchetypeChopsticks";
import { AutoMovieArchetypeComb } from "../../models/props/household/AutoMovieArchetypeComb";
import { AutoMovieArchetypeHammock } from "../../models/props/household/AutoMovieArchetypeHammock";
import { AutoMovieArchetypeLighter } from "../../models/props/household/AutoMovieArchetypeLighter";
import { AutoMovieArchetypePotteryWheel } from "../../models/props/household/AutoMovieArchetypePotteryWheel";
import { AutoMovieArchetypeSculptingStand } from "../../models/props/household/AutoMovieArchetypeSculptingStand";
import { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import { AutoMovieArchetypeUmbrella } from "../../models/props/household/AutoMovieArchetypeUmbrella";
import { AutoMovieArchetypeWallClock } from "../../models/props/household/AutoMovieArchetypeWallClock";
import { assertFitting } from "../test/archetypes/assertFitting";
import { prepareArchetype } from "../test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../test/archetypes/requireArchetypeFixture";
import { separateModelDrawings } from "../test/archetypes/separateModelDrawings";

test("CargoPod draws its hatch-grip through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypeCargoPod.create({
    ...AutoMovieArchetypeCargoPod.REFERENCE, ...options,
  }, 7), "hatch-grip");
});

test("PlankCoffer draws its lid through the public declaration", () => {
  const { after } = assertFitting((options) => AutoMovieArchetypePlankCoffer.create({
    ...AutoMovieArchetypePlankCoffer.REFERENCE, ...options,
  }, 7), "lid");
  const { height } = AutoMovieArchetypePlankCoffer.REFERENCE;
  assert.ok(height !== undefined);
  // Nine separate recesses on top, each with a near and a far edge, plus the two ends.
  const top = after("lid").filter(({ y }) => Math.abs(y - height) < 1e-12);
  assert.equal(new Set(top.map(({ z }) => z)).size, 20);
});

test("PourVessel pitcher draws its handle through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypePourVessel.create({
    kind: "pitcher", ...options,
  }, 7), "handle");
});

test("ScenicBasket coilBasket draws its body through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypeScenicBasket.create({
    kind: "coilBasket", ...AutoMovieArchetypeScenicBasket.REFERENCE, ...options,
  }, 7), "body");
});

test("SqueezeTube draws its cap through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypeSqueezeTube.create({
    ...AutoMovieArchetypeSqueezeTube.REFERENCE, ...options,
  }, 7), "cap");
});

test("ZipperPouch draws its tab through the public declaration", () => {
  const { after } = assertFitting((options) => AutoMovieArchetypeZipperPouch.create({
    ...options,
  }), "tab");
  assert.equal(new Set(after("tab").map(({ y }) => y)).size, 4);
});

test("Book draws its frontCover through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypeBook.create({
    ...AutoMovieArchetypeBook.REFERENCE, ...options,
  }, 7), "frontCover");
});

test("Chopsticks retain the contact lines on their fluted shafts throughout a pinch", () => {
  for (const fixed of [{ length: 0.24, diameter: 0.006 }, { length: 0.27, diameter: 0.008 }]) {
    const states = [0, 6, 12].map((angle) => ({ pinch: [angle] }));
    const { drawn } = assertFitting((options) => AutoMovieArchetypeChopsticks.create({
      fixed, ...options,
    }), "lower", "lower", states);
    assert.ok(drawn.has("upper"));
    const { reader, site } = prepareArchetype(AutoMovieArchetypeChopsticks.create({ fixed, detail: "high" }),
      { tables: ["mesh", "pose"] });
    // The longitudinal ribs pass through the pad. Intersect their mesh
    // edges with the transverse plane at the site, also between stations.
    for (const state of states) {
      function touches(part: string, name: "tips" | "grip" | "index"): void {
        const point = site(name, state);
        const { mesh } = requireArchetypeFixture(reader.read({ type: "mesh", state, part }));
        const { positions, indices } = mesh;
        let nearest: number = Infinity;
        for (let i = 0; i < (indices?.length ?? positions.length / 3); i++) {
          const j = i % 3 === 2 ? i - 2 : i + 1;
          const a = 3 * (indices?.[i] ?? i), b = 3 * (indices?.[j] ?? j);
          const dz = positions[b + 2]! - positions[a + 2]!;
          if (dz === 0) continue;
          const t = (point.z - positions[a + 2]!) / dz;
          if (t < 0 || t > 1) continue;
          const at = (k: number): number => positions[a + k]! + t * (positions[b + k]! - positions[a + k]!);
          const dx = at(0) - point.x, dy = at(1) - point.y;
          nearest = Math.min(nearest, Math.sqrt(dx * dx + dy * dy));
        }
        assert.ok(nearest < 1e-7, `${part} to ${name}: ${nearest} m`);
      }
      touches("lower", "tips");
      touches("lower", "grip");
      touches("upper", "index");
      if (state.pinch[0] === 12) touches("upper", "tips");
    }
  }
});

test("Comb draws its spine through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypeComb.create({
    ...AutoMovieArchetypeComb.REFERENCE, ...options,
  }, 7), "spine");
});

test("Hammock draws its leftPost through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypeHammock.create({
    ...AutoMovieArchetypeHammock.REFERENCE, ...options,
  }, 7), "leftPost");
});

test("Lighter J26 draws its wheel through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypeLighter.create({
    model: "J26", ...options,
  }, 7), "wheel");
});

test("PotteryWheel draws its head through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypePotteryWheel.create({
    ...options,
  }), "head");
});

test("SculptingStand draws its disc through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypeSculptingStand.create({
    ...AutoMovieArchetypeSculptingStand.REFERENCE, ...options,
  }, 7), "disc");
});

test("TabletopSocialProps chessClock draws its buttonLeft through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypeTabletopSocialProps.create({
    kind: "chessClock", ...AutoMovieArchetypeTabletopSocialProps.REFERENCE.chessClock, ...options,
  }, 7), "buttonLeft");
});

test("Umbrella draws its handle through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypeUmbrella.create({
    ...AutoMovieArchetypeUmbrella.REFERENCE, ...options,
  }, 7), "handle");
});

test("WallClock draws its case through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypeWallClock.create({
    ...AutoMovieArchetypeWallClock.REFERENCE, ...options,
  }, 7), "case");
});

test("ScenicBasket dresses every willow panel across the color cycle", () => {
  const create = (options: AutoMovieArchetypeDetail.IOptions) => AutoMovieArchetypeScenicBasket.create({
    kind: "woodenFishBasket", ...AutoMovieArchetypeScenicBasket.REFERENCE, ...options,
  }, 7);
  const { drawn, names } = assertFitting(create, "willow-panel-{panel}", "willow-panel-0");
  const panels = Array.from(
    { length: AutoMovieArchetypeScenicBasket.BUILDS.woodenFishBasket.panels }, (_, i) => `willow-panel-${i}`,
  );
  assert.deepEqual(names, panels);
  assert.deepEqual(drawn, new Set(panels));
  const high = create({ detail: "high" });
  assert.deepEqual(separateModelDrawings(high).drawings.map(({ part }) => part),
    AutoMovieArchetypeScenicBasket.COLORS.woodenFishBasket.panels.map(() => "willow-panel-{panel}"));
  const low = create({ detail: "low" });
  assert.deepEqual(AutoMovieArchetypeDetail.apply(high, { detail: "low", drawings: [] }), low);
  assert.deepEqual(AutoMovieArchetypeDetail.apply(high, { detail: "high", drawings: [] }), low);
  assert.deepEqual(high, create({ detail: "high" }));
});

test("TabletopSocialProps matchStick works the stick and retains the authored head", () => {
  assertFitting((options) => AutoMovieArchetypeTabletopSocialProps.create({
    kind: "matchStick", ...AutoMovieArchetypeTabletopSocialProps.REFERENCE.matchStick, ...options,
  }, 7), "stick");
  for (const out of [0.78, 1]) {
    const params = {
      kind: "matchStick" as const, ...AutoMovieArchetypeTabletopSocialProps.REFERENCE.matchStick,
      head: [{ along: 0, out: 0.7 }, { along: 0.2, out: 1 }, { along: 0.6, out }, { along: 1, out: 0.3 }],
    };
    const { before, after, drawn } = assertFitting((options) =>
      AutoMovieArchetypeTabletopSocialProps.create({ ...params, ...options }, 7), "stick");
    assert.equal(drawn.has("head"), false);
    assert.deepEqual(after("head"), before("head"));
  }
});

test("TabletopSocialProps matchbox draws its sleeve through the public declaration", () => {
  const box = AutoMovieArchetypeTabletopSocialProps.REFERENCE.matchbox;
  for (const wall of [box.wall, box.wall / 2]) {
    const { before, after, drawn } = assertFitting((options) => AutoMovieArchetypeTabletopSocialProps.create({
      kind: "matchbox", ...box, wall, ...options,
    }, 7), "sleeve", "sleeve", [{ tray: [box.trayTravel / 2] }, { tray: [box.trayTravel] }]);
    for (let index = 0; index < box.matches; ++index) {
      assert.ok(drawn.has(`match${index}`));
      const head = `matchHead${index}`;
      assert.ok(before(head).length > 0);
      assert.deepEqual(after(head), before(head));
    }
    const front = after("sleeve").filter(({ z }) => Math.abs(z - box.length / 2) < 1e-12);
    const sides = front.map(({ x }) => Math.abs(x));
    const opening = box.width / 2 - wall;
    assert.ok(Math.abs(Math.min(...sides) - opening) < 1e-12);
    assert.ok(Math.max(...sides) > opening && Math.max(...sides) < box.width / 2);
  }
});

test("a deck of separate cards takes the same finish and pivots as a single card", () => {
  const card = AutoMovieArchetypeTabletopSocialProps.REFERENCE.singleCard;
  for (const detail of [undefined, "low", "high"] as const) {
    const { value: deck } = AutoMovieArchetypeTabletopSocialProps.createDeckOfCards(AutoMovieCompiler.collection, { ...card, cards: 3, detail, id: "loose" }, 7);
    assert.equal(deck.length, 3);
    for (const [i, item] of deck.entries()) {
      assert.deepEqual(item, AutoMovieArchetypeTabletopSocialProps.create({
        ...card, kind: "singleCard", id: "loose" + i, detail,
      }, 7));
      assert.equal(Object.hasOwn(item.draw.fixed ?? {}, "detail"), false);
    }
  }
  assertFitting((options) => AutoMovieArchetypeTabletopSocialProps.createDeckOfCards(AutoMovieCompiler.collection, {
    ...card, cards: 3, ...options,
  }, 7).value[2]!, "card0");
});

test("a hand and a cut deck carry every worked edge through their fan", () => {
  const { cardHand, cardDeck } = AutoMovieArchetypeTabletopSocialProps.REFERENCE;
  const hand = assertFitting((options) => AutoMovieArchetypeTabletopSocialProps.create({
    kind: "cardHand", ...cardHand, cards: 4, ...options,
  }, 7), "topCard", "topCard", [{ fan: [cardHand.fanAngle / 4] }, { fan: [cardHand.fanAngle / 2] }]);
  assert.deepEqual([...hand.drawn].sort(), ["card0", "card1", "card2", "topCard"]);
  assert.deepEqual([...hand.drawn].filter((id) => hand.shows("card", id)).sort(), ["card0", "card1", "card2"]);
  const deck = assertFitting((options) => AutoMovieArchetypeTabletopSocialProps.create({
    kind: "cardDeck", ...cardDeck, cards: 4, ...options,
  }, 7), "topCard", "topCard", [
    { cut: [cardDeck.cut / 2], fanPivot: [cardDeck.fanAngle / 2] },
    { cut: [cardDeck.cut], fanPivot: [cardDeck.fanAngle] },
  ]);
  assert.deepEqual([...deck.drawn].sort(), ["card0", "card1", "topCard", "upperCard2"]);
  assert.deepEqual([...deck.drawn].filter((id) => deck.shows("card", id)).sort(), ["card0", "card1"]);
  assert.deepEqual([...deck.drawn].filter((id) => deck.shows("upperCard", id)), ["upperCard2"]);
  assert.deepEqual(deck.after("upperCard"), deck.after("upperCard2"));
});

test("TabletopSocialProps singleCard draws its card0 through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypeTabletopSocialProps.create({
    kind: "singleCard", ...AutoMovieArchetypeTabletopSocialProps.REFERENCE.singleCard, ...options,
  }, 7), "card0");
});
