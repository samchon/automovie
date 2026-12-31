import assert from "node:assert/strict";
import { test } from "vitest";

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

test("declares matchbox tray assembly, match stick, chess clock reading strokes and deckOfCards", () => {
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

  const fakeCollection = {} as Parameters<typeof AutoMovieArchetypeTabletopSocialProps.deckOfCards>[0];
  const ok = AutoMovieArchetypeTabletopSocialProps.deckOfCards(fakeCollection, { cards: 3, id: "c" });
  assert.equal(ok.success, true);
  if (ok.success) assert.equal(ok.value.length, 3);
  const bad = AutoMovieArchetypeTabletopSocialProps.deckOfCards(fakeCollection, { cards: -1 });
  assert.equal(bad.success, false);
  if (!bad.success) {
    assert.equal(bad.errors[0]?.domain, "archetype");
    assert.equal(bad.errors[0]?.kind, "parameter");
    assert.equal(bad.errors[0]?.severity, "error");
    assert.equal(bad.errors[0]?.path, "cards");
    assert.equal(bad.errors[0]?.archetype, "tabletopSocialProps");
    assert.equal(bad.errors[0]?.axis, "cards");
    assert.deepEqual(bad.errors[0]?.feasible, { kind: "range", unit: "", minimum: 0, maximum: null, whole: true });
  }
});
