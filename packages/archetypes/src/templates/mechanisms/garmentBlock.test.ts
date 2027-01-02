import assert from "node:assert/strict";
import { test } from "vitest";

import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { draftGarmentForTest } from "../../internal/test/archetypes/draftGarmentForTest";
import { AutoMovieArchetypeGarmentMeasure } from "../../primitives/garment/AutoMovieArchetypeGarmentMeasure";
import { AutoMovieArchetypeGarmentBlock } from "./AutoMovieArchetypeGarmentBlock";

const SOCK_ALLOWANCE = { seam: 0.005, cuff: 0.01 } as const;

function sockInput(overrides: Partial<AutoMovieArchetypeGarmentBlock.ISockInput> = {}): AutoMovieArchetypeGarmentBlock.ISockInput {
  return {
    foot: 0.22,
    ankle: 0.21,
    cuff: 0.24,
    length: 0.24,
    ankleHeight: 0.12,
    height: 0.22,
    allowance: SOCK_ALLOWANCE,
    segments: 8,
    ...overrides,
  };
}

test("garment block drafts symbolic bodice arcs, ease, side seams and figure limits", () => {
  const chest = AutoMovieArchetypeGarmentMeasure.section("chest");
  const ease = AutoMovieArchetypeGarmentMeasure.product([
    0.04,
    AutoMovieArchetypeGarmentMeasure.section("chest"),
  ]);
  const bodice = AutoMovieArchetypeGarmentBlock.bodice({
    id: "bodice",
    front: chest,
    back: chest,
    ease,
    hem: 0.8,
    length: 0.5,
    allowance: 0.01,
    grain: { x: 0, y: 1 },
  });
  assert.deepEqual(bodice.pieces?.map(({ id }) => id), ["bodice.front", "bodice.back"]);
  assert.deepEqual(bodice.seams?.map(({ id }) => id), ["bodice.left", "bodice.right"]);
  assert.deepEqual(bodice.figures?.map(({ id }) => id), ["bodice.front.waist", "bodice.front.hem", "bodice.front.easeFloor", "bodice.front.width", "bodice.back.waist", "bodice.back.hem", "bodice.back.easeFloor", "bodice.back.width"]);
  const waist = bodice.figures?.[0]?.value;
  assert.ok(typeof waist === "object" && waist !== null && "type" in waist && waist.type === "sum");
  assert.ok(bodice.limits?.some(({ path }) => path === "bodice.front.waist"));
});

test("garment block cuts all seven reusable block forms", () => {
  const grain = { x: 0, y: 1 };
  const parts = [
    AutoMovieArchetypeGarmentBlock.bodice({
      id: "bodice",
      front: 0.5,
      back: 0.5,
      ease: 0.04,
      hem: 0.8,
      length: 0.5,
      grain,
      allowance: 0,
    }),
    AutoMovieArchetypeGarmentBlock.sleeve({
      id: "sleeve",
      measure: 0.3,
      ease: 0.03,
      hem: 0.25,
      length: 0.4,
      grain,
      allowance: 0.01,
    }),
    AutoMovieArchetypeGarmentBlock.trouserLeg({
      id: "leg",
      measure: 0.4,
      ease: 0.04,
      hem: 0.3,
      length: 0.7,
      grain,
      allowance: 0.01,
    }),
    AutoMovieArchetypeGarmentBlock.skirtGore({
      id: "gore",
      measure: 0.3,
      ease: 0.02,
      hem: 0.5,
      length: 0.6,
      grain,
      allowance: 0.01,
    }),
    AutoMovieArchetypeGarmentBlock.collar({
      id: "collar",
      measure: 0.4,
      ease: 0.02,
      length: 0.08,
      grain,
      allowance: 0.005,
    }),
    AutoMovieArchetypeGarmentBlock.hood({
      id: "hood",
      measure: 0.5,
      ease: 0.05,
      hem: 0.4,
      length: 0.3,
      grain,
      allowance: 0.01,
    }),
    AutoMovieArchetypeGarmentBlock.digitStall({
      id: "digit",
      measure: 0.06,
      ease: 0.005,
      length: 0.08,
      grain,
      allowance: 0.003,
    }),
  ];
  const cut = cutGarment(draftGarmentForTest("blocks", 0.2, parts));
  assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
  assert.deepEqual(
    cut.value.pattern.panels.map(({ id }) => id),
    [
      "bodice.front",
      "bodice.back",
      "sleeve",
      "leg",
      "gore",
      "collar",
      "hood",
      "digit",
    ],
  );
});

test("garment block keeps a symbolic section without wearer for the compiler finding", () => {
  const block = AutoMovieArchetypeGarmentBlock.sleeve({
    id: "sleeve",
    measure: AutoMovieArchetypeGarmentMeasure.section("arm"),
    ease: 0.02,
    hem: 0.25,
    length: 0.4,
    grain: { x: 0, y: 1 },
    allowance: 0.01,
  });
  const cut = cutGarment(draftGarmentForTest("missing", 0.2, [block]));
  assert.equal(cut.success, false);
  if (!cut.success) assert.ok(cut.errors.length > 0);
});

test("garment strip blocks default all four free-edge names and allow caller overrides", () => {
  const collar = AutoMovieArchetypeGarmentBlock.collar({
    id: "neck",
    measure: 0.4,
    ease: 0.02,
    length: 0.08,
    allowance: 0.005,
    free: { top: "neckEdge" },
  });
  const piece = collar.pieces?.[0];
  assert.ok(piece);
  const openings = Object.fromEntries(
    piece.runs.map((run) => [run.id, run.opening]),
  );
  assert.deepEqual(openings, {
    bottom: "neck.bottom",
    right: "neck.right",
    top: "neckEdge",
    left: "neck.left",
  });
});

test("garment block sock cuts closed, openToe and footless styles with optional pouch, profile and band", () => {
  const withBand = AutoMovieArchetypeGarmentBlock.sock(sockInput({
    id: "crew",
    pouch: 0.02,
    band: 0.03,
    profile: [{ height: 0.14, girth: 0.28 }],
  }));
  assert.ok(withBand.figures?.some(({ id }) => id === "crew.bandLevel"));

  const closed = AutoMovieArchetypeGarmentBlock.sock(sockInput({
    id: "crew",
    pouch: 0.02,
    profile: [{ height: 0.14, girth: 0.28 }],
  }));
  assert.deepEqual(closed.pieces?.map(({ id }) => id), ["crew.left", "crew.right"]);
  assert.deepEqual(closed.seams?.map(({ id }) => id), ["crew.profile"]);
  assert.ok(closed.figures?.some(({ id }) => id === "crew.pouch"));
  assert.ok(closed.figures?.some(({ id }) => id === "crew.profile.0"));
  assert.ok(closed.limits?.some(({ path }) => path === "crew.length"));
  const closedCut = cutGarment(draftGarmentForTest("sock-closed", 0.2, [closed]));
  assert.ok(closedCut.success, closedCut.success ? "" : JSON.stringify(closedCut.errors));

  const openToe = AutoMovieArchetypeGarmentBlock.sock(sockInput({ style: "openToe" }));
  assert.deepEqual(openToe.seams?.map(({ id }) => id), ["profile", "front"]);
  const openToeCut = cutGarment(draftGarmentForTest("sock-open", 0.2, [openToe]));
  assert.ok(openToeCut.success, openToeCut.success ? "" : JSON.stringify(openToeCut.errors));

  const footless = AutoMovieArchetypeGarmentBlock.sock(sockInput({ style: "footless" }));
  assert.deepEqual(footless.seams?.map(({ id }) => id), ["profile", "front"]);
  assert.equal(footless.figures?.some(({ id }) => id === "foot"), false);
  const footlessCut = cutGarment(draftGarmentForTest("sock-footless", 0.2, [footless]));
  assert.ok(footlessCut.success, footlessCut.success ? "" : JSON.stringify(footlessCut.errors));
});

test("garment block sock keeps symbolic wearer measures, ease and invalid inputs for compiler findings", () => {
  const symbolic = AutoMovieArchetypeGarmentBlock.sock(sockInput({
    id: "fit",
    foot: AutoMovieArchetypeGarmentMeasure.section("foot"),
    ankle: AutoMovieArchetypeGarmentMeasure.section("ankle"),
    cuff: AutoMovieArchetypeGarmentMeasure.section("calf"),
    ease: -0.02,
    length: AutoMovieArchetypeGarmentMeasure.wearerDistance("heel", "toe"),
  }));
  const footFigure = symbolic.figures?.find(({ id }) => id === "fit.foot")?.value;
  assert.ok(typeof footFigure === "object" && footFigure !== null && "type" in footFigure && footFigure.type === "sum");
  const missingWearer = cutGarment(draftGarmentForTest("sock-missing", 0.2, [symbolic]));
  assert.equal(missingWearer.success, false);
  if (!missingWearer.success) assert.ok(missingWearer.errors.length > 0);

  const tooShort = AutoMovieArchetypeGarmentBlock.sock(sockInput({ length: 0.05 }));
  const shortCut = cutGarment(draftGarmentForTest("sock-short", 0.2, [tooShort]));
  assert.equal(shortCut.success, false);
  if (!shortCut.success) assert.ok(shortCut.errors.length > 0);
});
