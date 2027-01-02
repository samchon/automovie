import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryModel } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeTabletopSocialProps } from "./AutoMovieArchetypeTabletopSocialProps";

test("declares card deck with cutFrame slide, counted per-card fan couplings and single card sites", () => {
  const deck = AutoMovieArchetypeTabletopSocialProps.part({ kind: "cardDeck", cards: 6 });
  assert.equal(deck.joins.cut?.type, "slide");
  assert.deepEqual(deck.joins.cut.to, { use: "cutFrame", name: "in" });
  assert.ok(deck.controls?.cut && deck.sites?.leftHalf && deck.sites.rightHalf);
  assert.equal(deck.groups?.length, 1);
  const stack = deck.groups[0]!;
  assert.equal(stack.index, "stack");
  assert.equal(stack.count.value, 6);
  assert.equal(stack.count.least, 2);
  assert.equal(stack.atLast?.joins?.fanPivot?.type, "hinge");
  assert.ok(stack.atLast?.controls?.fanPivot && stack.atLast.sites?.topCard);
  const inner = stack.atFirst?.groups?.[0];
  assert.ok(inner && inner.index === "card" && inner.extra === -2);
  assert.equal(inner.lastHalf?.joins?.["card{card}"]?.type, "hinge");
  assert.equal(inner.lastHalf?.rig?.couplings?.length, 1);

  const card = AutoMovieArchetypeTabletopSocialProps.part({ kind: "singleCard" });
  assert.ok(
    card.sites?.rest &&
      card.sites.top &&
      card.sites.pivot &&
      card.sites.pivotTop &&
      card.sites.sides &&
      card.sites.ends &&
      card.sites.mouth,
  );
});

test("declares card hand with symmetric fanned hinge couplings about the middle card", () => {
  const hand = AutoMovieArchetypeTabletopSocialProps.part({ kind: "cardHand", cards: 5, fanAngle: 60 });
  assert.equal(hand.groups?.length, 1);
  assert.ok(hand.sites?.pinch);
  const stack = hand.groups[0]!;
  assert.equal(stack.atFirst?.joins?.["card{stack.first}"]?.type, "hinge");
  assert.equal(stack.atFirst?.rig?.couplings?.length, 1);
  assert.equal(stack.atLast?.joins?.fan?.type, "hinge");
  assert.ok(stack.atLast?.controls?.fan && stack.atLast.sites?.mouth);
  const inner = stack.atFirst?.groups?.[0];
  assert.ok(inner && inner.index === "card");
  assert.equal(inner.atMiddle?.joins?.["card{card}"]?.type, "fixed");
  assert.equal(inner.firstHalf?.joins?.["card{card}"]?.type, "hinge");
  assert.equal(inner.lastHalf?.joins?.["card{card}"]?.type, "hinge");
  assert.equal(inner.firstHalf?.rig?.couplings?.length, 1);
  assert.equal(inner.lastHalf?.rig?.couplings?.length, 1);
});

test("every counted card carries its inset print when the fan moves", () => {
  for (const kind of ["cardDeck", "cardHand"] as const) {
    for (const cards of [2, 5, 10]) {
      const part = AutoMovieArchetypeTabletopSocialProps.part({
        kind, cards, margin: { dimension: "border" },
        colors: { face: "#efedcb", back: "#662244" },
      });
      const expanded = AutoMovieGeometryModel.expandPartGroups(part, (error) => assert.fail(JSON.stringify(error)));
      assert.equal(Object.keys(expanded.uses).filter((name) => name.startsWith("back")).length, cards);
      for (let index = 0; index < cards; index += 1) {
        const stock = expanded.uses[`card${index}`]?.part;
        const print = expanded.uses[`back${index}`]?.part;
        assert.ok(stock?.type === "leaf" && print?.type === "leaf");
        assert.equal(stock.element.color, "#efedcb");
        assert.equal(print.element.color, "#662244");
        assert.equal(print.element.weight.type, "drawing");
        assert.ok(print.element.shape.type === "box");
        const border = { operator: "*", left: 2, right: { dimension: "border" } };
        assert.deepEqual(print.element.shape.width, { operator: "-", left: 0.063, right: border });
        assert.deepEqual(print.element.shape.depth, { operator: "-", left: 0.088, right: border });
        const join = expanded.joins[`back${index}`];
        assert.equal(join?.type, "fixed");
        assert.deepEqual(join.from, { use: `card${index}`, name: "top" });
        assert.deepEqual(join.to, { use: `back${index}`, name: "base" });
      }
    }
  }
});

test("cuts the upper packet including the middle card of an odd deck", () => {
  const deck = AutoMovieArchetypeTabletopSocialProps.part({
    kind: "cardDeck", cards: 5, cardWidth: 0.08, cardLength: 0.12, cardThickness: 0.0005,
    corner: 0.004, margin: 0.005, cut: 0.06,
  });
  readObjects({ deck }, ({ site }) => {
    for (const cut of [0, 0.03, 0.06]) {
      assertTriple(site("deck", "leftHalf", { cut }).at, [0, 0.0005, 0], "lower two cards");
      assertTriple(site("deck", "rightHalf", { cut }).at, [-cut, 0.00175, 0], "upper three cards");
    }
  });
  readPartPieces(deck, (extent, points) => {
    assertNear(extent("card1", { cut: 0.06 }).x.low, -0.04, "last lower card");
    assertNear(extent("card2", { cut: 0.06 }).x.low, -0.1, "first upper card");
    const print = points("back2");
    assertTriple([
      Math.max(...print.map(([x]) => x)),
      Math.min(...print.map(([, y]) => y)),
      Math.max(...print.map(([, , z]) => z)),
    ], [0.035, 0.0015, 0.055], "inset on the middle card");
    assert.ok(points("card2").some(([x, , z]) =>
      Math.abs(x - 0.036) < 1e-7 && Math.abs(z - 0.06) < 1e-7));
  }, "high");
});

test("moves complete matches on the tray and leaves an empty box free of match declarations", () => {
  const loaded = AutoMovieArchetypeTabletopSocialProps.part({
    kind: "matchbox", matches: 3, width: 0.05, length: 0.065, height: 0.02, wall: 0.002,
    play: 0.001, trayTravel: 0.04, stickLength: 0.05, headLength: 0.008, headDiameter: 0.004,
    head: [{ along: 0, out: 0.8 }, { along: 0.5, out: 1 }, { along: 1, out: 0.5 }],
    colors: { head: "#301020", stick: "#cdaa88" },
  });
  const tray = loaded.uses.tray?.part;
  assert.ok(tray?.type === "assembly");
  const match = tray.uses.matches?.part;
  assert.ok(match?.type === "assembly");
  const head = match.uses.head?.part;
  const stick = match.uses.stick?.part;
  assert.ok(head?.type === "leaf" && head.element.shape.type === "tube");
  assert.equal(head.element.shape.stations.length, 3);
  assert.equal(head.element.color, "#301020");
  assert.ok(stick?.type === "leaf");
  assert.equal(stick.element.color, "#cdaa88");
  const empty = AutoMovieArchetypeTabletopSocialProps.part({ kind: "matchbox", matches: 0, head: [] });
  const emptyTray = empty.uses.tray?.part;
  assert.ok(emptyTray?.type === "assembly");
  assert.equal(emptyTray.uses.matches, undefined);
  assert.equal(emptyTray.joins.matches, undefined);
  readObjects({ loaded, empty }, ({ site }) => {
    assertTriple(site("loaded", "trayInside", { tray: 0.04 }).at, [0, 0.008, 0.04], "over the heads");
    assertTriple(site("empty", "trayInside", { tray: 0.0175 }).at, [0, 0.002, 0.0175], "empty floor");
  });
  readPartPieces(loaded, (extent) => {
    const heads = extent("head", { tray: 0.04 });
    assertTriple([heads.x.high, heads.y.high, heads.z.high], [0.04 / 3 + 0.002, 0.008, 0.065], "moved heads");
    assertNear(extent("stick", { tray: 0.04 }).z.high, 0.057, "splints meet the heads");
  });
});

test("forwards invalid match counts and short head profiles without inventing stations", () => {
  for (const matches of [-1, 1.5, 0x1_0000_0000]) {
    const part = AutoMovieArchetypeTabletopSocialProps.part({ kind: "matchbox", matches });
    const tray = part.uses.tray?.part;
    assert.ok(tray?.type === "assembly");
    assert.equal(tray.uses.matches?.course?.count, matches);
    const result = AutoMovieGeometryModel.assemblePart({ id: "box", root: { part } });
    assert.equal(result.success, false);
    assert.ok(result.errors.some((error) => error.kind === "range" && error.value === matches));
  }
  for (const head of [[], [{ along: 0, out: 1 }]]) {
    const part = AutoMovieArchetypeTabletopSocialProps.part({ kind: "matchStick", head });
    const leaf = part.uses.head?.part;
    assert.ok(leaf?.type === "leaf" && leaf.element.shape.type === "tube");
    assert.equal(leaf.element.shape.stations.length, head.length);
    if (head.length === 0) assert.equal(part.sites?.head, undefined);
    assert.ok(part.sites?.grip);
    const result = AutoMovieGeometryModel.assemblePart({ id: "match", root: { part } });
    assert.equal(result.success, false);
    const expected = head.length === 0 ? /dimensions/i : /station/i;
    assert.ok(
      result.errors.some((error) => error.kind === "range" && expected.test(error.reason)),
      JSON.stringify(result.errors),
    );
  }
});

test("declares matchbox tray assembly, match stick and chess clock reading strokes", () => {
  const box = AutoMovieArchetypeTabletopSocialProps.part({ kind: "matchbox", matches: 5 });
  assert.equal(box.joins.tray?.type, "slide");
  assert.ok(box.sites?.sleeve && box.sites.trayPush && box.sites.trayInside && box.sites.strikeStrip);
  const trayAsm = box.uses.tray?.part;
  assert.ok(trayAsm && typeof trayAsm === "object" && "type" in trayAsm && trayAsm.type === "assembly");
  assert.equal(trayAsm.joins.matches, undefined);
  const matchCourse = trayAsm.uses.matches?.course;
  assert.equal(matchCourse?.count, 5);
  assert.ok(matchCourse?.shape && matchCourse.shape.type === "line" && matchCourse.shape.along === "x" && matchCourse.shape.align === "center");

  const stick = AutoMovieArchetypeTabletopSocialProps.part({ kind: "matchStick" });
  assert.ok(stick.uses.stick && stick.uses.head && stick.sites?.grip && stick.sites.head);

  const clock = AutoMovieArchetypeTabletopSocialProps.part({
    kind: "chessClock",
    reading: { left: "1:23", right: "8:8" },
  });
  assert.equal(clock.joins.leftButton?.type, "slide");
  assert.equal(clock.joins.rightButton?.type, "slide");
  assert.ok(clock.controls?.leftButton && clock.controls.rightButton);
  const leftStrokes = Object.keys(clock.uses).filter((key: string) => key.startsWith("leftStroke"));
  const rightStrokes = Object.keys(clock.uses).filter((key: string) => key.startsWith("rightStroke"));
  // "1:23" = 2 + 2 + 5 + 5 = 14 bars; "8:8" = 7 + 2 + 7 = 16 bars.
  assert.equal(leftStrokes.length, 14);
  assert.equal(rightStrokes.length, 16);
  const sample = clock.uses.leftStroke0?.part;
  assert.ok(sample && typeof sample === "object" && "type" in sample && sample.type === "leaf");
  assert.equal(sample.element.weight.type, "drawing");
});

test("shares the card definition while keeping each dealt model and root distinct", () => {
  const { deckOfCards } = AutoMovieArchetypeTabletopSocialProps;
  const { collection } = AutoMovieCompiler;
  assert.deepEqual(deckOfCards(collection, { cards: 0 }), { success: true, value: [] });
  for (const cards of [3, 6]) {
    const result = deckOfCards(collection, {
      cards,
      id: "c",
      kg: 0.002,
      margin: { dimension: "border" },
      colors: { face: "#ffcc00", back: "#001122" },
    });
    assert.ok(result.success);
    assert.equal(result.value.length, cards);
    assert.equal(new Set(result.value).size, cards);
    assert.equal(new Set(result.value.map(({ root }) => root)).size, cards);
    const definition = result.value[0]?.root.part;
    assert.ok(definition?.type === "assembly");
    for (const [index, model] of result.value.entries()) {
      assert.equal(model.id, `c${index}`);
      assert.equal(model.root.part, definition);
    }
    assert.equal(definition.totalKg, 0.002);
    const card = definition.uses.card?.part;
    const back = definition.uses.back?.part;
    assert.ok(card?.type === "leaf" && back?.type === "leaf");
    assert.equal(card.element.color, "#ffcc00");
    assert.equal(back.element.color, "#001122");
    assert.equal(back.element.weight.type, "drawing");
    assert.ok(back.element.shape.type === "box");
    const border = { operator: "*", left: 2, right: { dimension: "border" } };
    assert.deepEqual(back.element.shape.width, { operator: "-", left: 0.063, right: border });
    assert.deepEqual(back.element.shape.depth, { operator: "-", left: 0.088, right: border });
  }
});

test("insets the printed back without changing the stock or the seat", () => {
  for (const [margin, width, length] of [[0.003, 0.074, 0.114], [0.005, 0.07, 0.11]] as const) {
    const deck = AutoMovieArchetypeTabletopSocialProps.deckOfCards(AutoMovieCompiler.collection, {
      cards: 1, cardWidth: 0.08, cardLength: 0.12, cardThickness: 0.0005, margin,
    });
    assert.ok(deck.success);
    assert.equal(deck.value[0]?.id, "card0");
    const card = deck.value[0]?.root.part;
    assert.ok(card?.type === "assembly");
    readPartPieces(card, (extent, points) => {
      assertNear(extent("card").x.size, 0.08, "stock width");
      assertNear(extent("card").z.size, 0.12, "stock length");
      const print = points("back");
      const xs = print.map(([x]) => x);
      const zs = print.map(([, , z]) => z);
      assertNear(Math.max(...xs) - Math.min(...xs), width, "printed width");
      assertNear(Math.max(...zs) - Math.min(...zs), length, "printed length");
      assertNear(Math.min(...print.map(([, y]) => y)), 0.0005, "print rests on the stock");
    });
  }
});

test("rejects invalid deck counts before constructing a card", () => {
  for (const cards of [-1, 1.5, NaN, 0x1_0000_0000]) {
    const bad = AutoMovieArchetypeTabletopSocialProps.deckOfCards(AutoMovieCompiler.collection, { cards });
    assert.equal(bad.success, false);
    assert.deepEqual(bad.value, []);
    assert.equal(bad.errors.length, 1);
    assert.equal(bad.errors[0]?.value, cards);
    assert.equal(bad.errors[0]?.domain, "archetype");
    assert.equal(bad.errors[0]?.kind, "parameter");
    assert.equal(bad.errors[0]?.severity, "error");
    assert.equal(bad.errors[0]?.path, "cards");
    assert.equal(bad.errors[0]?.archetype, "tabletopSocialProps");
    assert.equal(bad.errors[0]?.axis, "cards");
    assert.deepEqual(bad.errors[0]?.feasible, { kind: "range", unit: "", minimum: 0, maximum: 0xffff_ffff, whole: true });
  }
});
