import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBook } from "../../templates/props/AutoMovieArchetypeBook";
import { AutoMovieArchetypeCargoPod } from "../../templates/props/AutoMovieArchetypeCargoPod";
import { AutoMovieArchetypeChopsticks } from "../../templates/props/AutoMovieArchetypeChopsticks";
import { AutoMovieArchetypeComb } from "../../templates/props/AutoMovieArchetypeComb";
import { AutoMovieArchetypeHammock } from "../../templates/props/AutoMovieArchetypeHammock";
import { AutoMovieArchetypeLighter } from "../../templates/props/AutoMovieArchetypeLighter";
import { AutoMovieArchetypePlankCoffer } from "../../templates/props/AutoMovieArchetypePlankCoffer";
import { AutoMovieArchetypePotteryWheel } from "../../templates/props/AutoMovieArchetypePotteryWheel";
import { AutoMovieArchetypePourVessel } from "../../templates/props/AutoMovieArchetypePourVessel";
import { AutoMovieArchetypeScenicBasket } from "../../templates/props/AutoMovieArchetypeScenicBasket";
import { AutoMovieArchetypeSculptingStand } from "../../templates/props/AutoMovieArchetypeSculptingStand";
import { AutoMovieArchetypeSqueezeTube } from "../../templates/props/AutoMovieArchetypeSqueezeTube";
import { AutoMovieArchetypeTabletopSocialProps } from "../../templates/props/AutoMovieArchetypeTabletopSocialProps";
import { AutoMovieArchetypeZipperPouch } from "../../templates/props/AutoMovieArchetypeZipperPouch";
import { AutoMovieArchetypeUmbrella } from "../../templates/props/household/AutoMovieArchetypeUmbrella";
import { AutoMovieArchetypeWallClock } from "../../templates/props/household/AutoMovieArchetypeWallClock";
import { assertFitting } from "../test/archetypes/assertFitting";
import { openPartFixture } from "../test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../test/archetypes/requireArchetypeFixture";

test("CargoPod draws its hatch-grip through the public declaration", () => {
  const { mass: kg, ...ref } = AutoMovieArchetypeCargoPod.REFERENCE;
  assertFitting((options) => AutoMovieArchetypePart.use(
    AutoMovieArchetypeCargoPod.part({ ...ref, kg }),
    { ...options, seed: 7 },
  ), "hatch-grip");
});

test("PlankCoffer draws its lid through the public declaration", () => {
  const { mass: kg, ...ref } = AutoMovieArchetypePlankCoffer.REFERENCE;
  const { after } = assertFitting((options) => AutoMovieArchetypePart.use(
    AutoMovieArchetypePlankCoffer.part({ ...ref, kg }),
    { ...options, seed: 7 },
  ), "lid");
  const { height } = AutoMovieArchetypePlankCoffer.REFERENCE;
  assert.ok(height !== undefined);
  // Nine separate recesses on top, each with a near and a far edge, plus the two ends.
  const top = after("lid").filter(({ y }) => Math.abs(y - height) < 1e-12);
  assert.equal(new Set(top.map(({ z }) => z)).size, 20);
});

test("PourVessel pitcher draws its handle through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypePart.use(
    AutoMovieArchetypePourVessel.part({ kind: "pitcher" }),
    { ...options, seed: 7 },
  ), "handle");
});

test("ScenicBasket coilBasket draws its body through the public declaration", () => {
  const { mass: kg, ...ref } = AutoMovieArchetypeScenicBasket.REFERENCE;
  assertFitting((options) => AutoMovieArchetypePart.use(
    AutoMovieArchetypeScenicBasket.part({ kind: "coilBasket", ...ref, kg }),
    { ...options, seed: 7 },
  ), "body");
});

test("SqueezeTube draws its cap through the public declaration", () => {
  const { mass: kg, ...ref } = AutoMovieArchetypeSqueezeTube.REFERENCE;
  assertFitting((options) => AutoMovieArchetypePart.use(
    AutoMovieArchetypeSqueezeTube.part({ ...ref, kg }),
    { ...options, seed: 7 },
  ), "cap");
});

test("ZipperPouch draws its tab through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypePart.use(
    AutoMovieArchetypeZipperPouch.part({}),
    { ...options, seed: 7 },
  ), "tab");
  const { after } = assertFitting((options) => AutoMovieArchetypePart.use(
    AutoMovieArchetypeZipperPouch.part({}),
    { ...options },
  ), "tab");
  assert.equal(new Set(after("tab").map(({ y }) => y)).size, 4);
});

test("Book draws its frontCover through the public declaration", () => {
  const { mass: kg, ...ref } = AutoMovieArchetypeBook.REFERENCE;
  assertFitting((options) => AutoMovieArchetypePart.use(
    AutoMovieArchetypeBook.part({ ...ref, kg }),
    { ...options, seed: 7 },
  ), "frontCover");
});

test("Chopsticks retain the contact lines on their fluted shafts throughout a pinch", () => {
  for (const fixed of [{ length: 0.24, diameter: 0.006 }, { length: 0.27, diameter: 0.008 }]) {
    const states = [0, 6, 12].map((angle) => ({ pinch: [angle] }));
    const { drawn } = assertFitting((options) => AutoMovieArchetypePart.use(
      AutoMovieArchetypeChopsticks.part({ ...fixed }),
      { ...options },
    ), "lower", "lower", states);
    assert.ok(drawn.has("upper"));
    const fixture = openPartFixture({
      chopsticks: AutoMovieArchetypePart.use(
        AutoMovieArchetypeChopsticks.part({ ...fixed }),
        { detail: "high" },
      ),
    });
    try {
      const publication = requireArchetypeFixture(
        fixture.compiler.model.compile({ target: "part-model", id: "chopsticks" }),
      );
      const { model } = publication;
      const reader = requireArchetypeFixture(fixture.compiler.model.prepare(publication, {
        tables: ["mesh", "pose"], sites: [],
      }));
      // The longitudinal ribs pass through the pad. Intersect their mesh
      // edges with the transverse plane at the site, also between stations.
      for (const state of states) {
        function touches(part: string, name: "tips" | "grip" | "index"): void {
          const [px, py, pz] = fixture.port("chopsticks", `site:${name}`, { pinch: state.pinch[0]! }).at;
          const found = model.parts.find((item) => item.name === part || item.id === part || item.id.startsWith(`${part}:`));
          assert.ok(found, part);
          const { mesh } = requireArchetypeFixture(reader.read({ type: "mesh", state, part: found.id }));
          const { positions, indices } = mesh;
          let nearest: number = Infinity;
          for (let i = 0; i < (indices?.length ?? positions.length / 3); i++) {
            const j = i % 3 === 2 ? i - 2 : i + 1;
            const a = 3 * (indices?.[i] ?? i), b = 3 * (indices?.[j] ?? j);
            const dz = positions[b + 2]! - positions[a + 2]!;
            if (dz === 0) continue;
            const t = (pz - positions[a + 2]!) / dz;
            if (t < 0 || t > 1) continue;
            const at = (k: number): number => positions[a + k]! + t * (positions[b + k]! - positions[a + k]!);
            const dx = at(0) - px, dy = at(1) - py;
            nearest = Math.min(nearest, Math.sqrt(dx * dx + dy * dy));
          }
          assert.ok(nearest < 1e-7, `${part} to ${name}: ${nearest} m`);
        }
        touches("lower", "tips");
        touches("lower", "grip");
        touches("upper", "index");
        if (state.pinch[0] === 12) touches("upper", "tips");
      }
    } finally {
      fixture.close();
    }
  }
});

test("Comb draws its spine through the public declaration", () => {
  const { mass: kg, ...ref } = AutoMovieArchetypeComb.REFERENCE;
  assertFitting((options) => AutoMovieArchetypePart.use(
    AutoMovieArchetypeComb.part({ ...ref, kg }),
    { ...options, seed: 7 },
  ), "spine");
});

test("Hammock draws its leftPost through the public declaration", () => {
  const { mass: kg, ...ref } = AutoMovieArchetypeHammock.REFERENCE;
  assertFitting((options) => AutoMovieArchetypePart.use(
    AutoMovieArchetypeHammock.part({ ...ref, kg }),
    { ...options, seed: 7 },
  ), "leftPost");
});

test("Lighter J26 draws its wheel through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypePart.use(
    AutoMovieArchetypeLighter.part({ model: "J26" }),
    { ...options, seed: 7 },
  ), "wheel");
});

test("PotteryWheel draws its head through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypePart.use(
    AutoMovieArchetypePotteryWheel.part({}),
    { ...options },
  ), "head");
});

test("SculptingStand draws its disc through the public declaration", () => {
  const { mass: kg, ...ref } = AutoMovieArchetypeSculptingStand.REFERENCE;
  assertFitting((options) => AutoMovieArchetypePart.use(
    AutoMovieArchetypeSculptingStand.part({ ...ref, kg }),
    { ...options, seed: 7 },
  ), "disc");
});

test("TabletopSocialProps chessClock draws its buttonLeft through the public declaration", () => {
  const { mass: kg, ...ref } = AutoMovieArchetypeTabletopSocialProps.REFERENCE.chessClock;
  assertFitting((options) => AutoMovieArchetypePart.use(
    AutoMovieArchetypeTabletopSocialProps.part({ kind: "chessClock", ...ref, kg }),
    { ...options, seed: 7 },
  ), "buttonLeft");
});

test("Umbrella draws its handle through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypePart.use(
    AutoMovieArchetypeUmbrella.part({ ...AutoMovieArchetypeUmbrella.REFERENCE }),
    { ...options, seed: 7 },
  ), "handle");
});

test("WallClock draws its case through the public declaration", () => {
  const { mass: kg, ...ref } = AutoMovieArchetypeWallClock.REFERENCE;
  assertFitting((options) => AutoMovieArchetypePart.use(
    AutoMovieArchetypeWallClock.part({ ...ref, kg }),
    { ...options, seed: 7 },
  ), "case");
});

test("ScenicBasket dresses every willow panel across the color cycle", () => {
  const { mass: kg, ...ref } = AutoMovieArchetypeScenicBasket.REFERENCE;
  const make = (options: { detail?: "low" | "high" }) => AutoMovieArchetypePart.use(
    AutoMovieArchetypeScenicBasket.part({ kind: "woodenFishBasket", ...ref, kg }),
    { ...options, seed: 7 },
  );
  const { drawn, names } = assertFitting(make, "willow-panel-", "willow-panel-0");
  const panels = Array.from(
    { length: AutoMovieArchetypeScenicBasket.BUILDS.woodenFishBasket.panels }, (_, i) => `willow-panel-${i}`,
  );
  assert.deepEqual(names, panels);
  assert.deepEqual(drawn, new Set(panels));
  const assembly = AutoMovieArchetypeScenicBasket.part({ kind: "woodenFishBasket", ...ref, kg });
  const palette = AutoMovieArchetypeScenicBasket.COLORS.woodenFishBasket.panels;
  for (const [index, name] of panels.entries()) {
    const piece = assembly.uses[name]?.part;
    assert.ok(piece && typeof piece === "object" && "type" in piece && piece.type === "leaf", name);
    assert.equal(piece.element.color, palette[index % palette.length], name);
    assert.ok(piece.drawing !== undefined, `${name} carries its own woven drawing`);
  }
  const high = make({ detail: "high" });
  const low = make({ detail: "low" });
  assert.deepEqual({ ...high, detail: "low" }, low);
  assert.deepEqual(high, make({ detail: "high" }));
});

test("TabletopSocialProps matchStick works the stick and retains the authored head", () => {
  const { mass: kg, ...matchStick } = AutoMovieArchetypeTabletopSocialProps.REFERENCE.matchStick;
  assertFitting((options) => AutoMovieArchetypePart.use(
    AutoMovieArchetypeTabletopSocialProps.part({ kind: "matchStick", ...matchStick, kg }),
    { ...options, seed: 7 },
  ), "stick");
  for (const out of [0.78, 1]) {
    const params = {
      kind: "matchStick" as const, ...matchStick, kg,
      head: [{ along: 0, out: 0.7 }, { along: 0.2, out: 1 }, { along: 0.6, out }, { along: 1, out: 0.3 }],
    };
    const { before, after, drawn } = assertFitting((options) => AutoMovieArchetypePart.use(
      AutoMovieArchetypeTabletopSocialProps.part(params),
      { ...options, seed: 7 },
    ), "stick");
    assert.equal(drawn.has("head"), false);
    assert.deepEqual(after("head"), before("head"));
  }
});

test("TabletopSocialProps matchbox draws its sleeve through the public declaration", () => {
  const { mass: kg, ...box } = AutoMovieArchetypeTabletopSocialProps.REFERENCE.matchbox;
  for (const wall of [box.wall, box.wall / 2]) {
    const { before, after, drawn } = assertFitting((options) => AutoMovieArchetypePart.use(
      AutoMovieArchetypeTabletopSocialProps.part({ kind: "matchbox", ...box, wall, kg }),
      { ...options, seed: 7 },
    ), "sleeve", "sleeve", [{ tray: [box.trayTravel / 2] }, { tray: [box.trayTravel] }]);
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
  const { mass: kg, ...card } = AutoMovieArchetypeTabletopSocialProps.REFERENCE.singleCard;
  const result = AutoMovieArchetypeTabletopSocialProps.deckOfCards(AutoMovieCompiler.collection, {
    ...card, kg, cards: 3, id: "loose",
  });
  assert.equal(result.success, true);
  assert.equal(result.value.length, 3);
  for (const [i, item] of result.value.entries()) {
    assert.deepEqual(item, AutoMovieArchetypePart.model(
      `loose${i}`,
      AutoMovieArchetypePart.use(
        AutoMovieArchetypeTabletopSocialProps.part({ ...card, kg, kind: "singleCard" }),
      ),
    ));
    assert.equal(Object.hasOwn(item.root.draw?.fixed ?? {}, "detail"), false);
  }
  assertFitting((options) => ({ ...result.value[2]!.root, ...options }), "card0");
});

test("a hand and a cut deck carry every worked edge through their fan", () => {
  const { cardHand: { mass: handKg, ...cardHand }, cardDeck: { mass: deckKg, ...cardDeck } } =
    AutoMovieArchetypeTabletopSocialProps.REFERENCE;
  const hand = assertFitting((options) => AutoMovieArchetypePart.use(
    AutoMovieArchetypeTabletopSocialProps.part({ kind: "cardHand", ...cardHand, kg: handKg, cards: 4 }),
    { ...options, seed: 7 },
  ), "topCard", "topCard", [{ fan: [cardHand.fanAngle / 4] }, { fan: [cardHand.fanAngle / 2] }]);
  assert.deepEqual([...hand.drawn].sort(), ["card0", "card1", "card2", "topCard"]);
  assert.deepEqual([...hand.drawn].filter((id) => hand.shows("card", id)).sort(), ["card0", "card1", "card2"]);
  const deck = assertFitting((options) => AutoMovieArchetypePart.use(
    AutoMovieArchetypeTabletopSocialProps.part({ kind: "cardDeck", ...cardDeck, kg: deckKg, cards: 4 }),
    { ...options, seed: 7 },
  ), "topCard", "topCard", [
    { cut: [cardDeck.cut / 2], fanPivot: [cardDeck.fanAngle / 2] },
    { cut: [cardDeck.cut], fanPivot: [cardDeck.fanAngle] },
  ]);
  assert.deepEqual([...deck.drawn].sort(), ["card0", "card1", "topCard", "upperCard2"]);
  assert.deepEqual([...deck.drawn].filter((id) => deck.shows("card", id)).sort(), ["card0", "card1"]);
  assert.deepEqual([...deck.drawn].filter((id) => deck.shows("upperCard", id)), ["upperCard2"]);
  assert.deepEqual(deck.after("upperCard"), deck.after("upperCard2"));
});

test("TabletopSocialProps singleCard draws its card0 through the public declaration", () => {
  const { mass: kg, ...card } = AutoMovieArchetypeTabletopSocialProps.REFERENCE.singleCard;
  assertFitting((options) => AutoMovieArchetypePart.use(
    AutoMovieArchetypeTabletopSocialProps.part({ kind: "singleCard", ...card, kg }),
    { ...options, seed: 7 },
  ), "card0");
});
