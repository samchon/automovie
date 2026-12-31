import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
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

test("declares matchbox tray assembly, match stick and chess clock reading strokes", () => {
  const box = AutoMovieArchetypeTabletopSocialProps.part({ kind: "matchbox", matches: 5 });
  assert.equal(box.joins.tray?.type, "slide");
  assert.ok(box.sites?.sleeve && box.sites.trayPush && box.sites.trayInside && box.sites.strikeStrip);
  const trayAsm = box.uses.tray?.part;
  assert.ok(trayAsm && typeof trayAsm === "object" && "type" in trayAsm && trayAsm.type === "assembly");
  assert.equal(trayAsm.joins.matches?.type, "fixed");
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
