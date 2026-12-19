import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieArchetypeEquine } from "../../models/animals/equine/AutoMovieArchetypeEquine";
import { AutoMovieArchetypeHorse } from "../../models/animals/equine/AutoMovieArchetypeHorse";
import { AutoMovieArchetypeFrame } from "../../models/core/AutoMovieArchetypeFrame";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";

const horse = (tack: AutoMovieArchetypeEquine.Tack, seed: number = 91) =>
  requireArchetypeFixture(AutoMovieArchetypeHorse.create({ tack }, seed));
type Horse = ReturnType<typeof horse>;

const ids = (model: Horse): string[] => model.affordances.map(({ id }) => id);
const parts = (model: Horse): string[] => model.parts.map(({ id }) => id);
const at = (model: Horse, id: string) =>
  model.affordance(id as AutoMovieArchetypeEquine.Affordance).frame
    .translation;
const placed = (model: Horse, id: string) => {
  const part = model.parts.find((each) => each.id === id);
  assert.ok(part?.transform, id);
  return part.transform.translation;
};
const near = (actual: number, expected: number, label: string): void =>
  assert.ok(
    Math.abs(actual - expected) <= 1e-9,
    `${label}: ${actual} is not ${expected}`,
  );
/** Mirrored across the spine: opposite in X, equal in Y and Z. */
const mirrored = (
  left: { x: number; y: number; z: number },
  right: { x: number; y: number; z: number },
  label: string,
): void => {
  assert.ok(left.x > 0, `${label}: left on +X`);
  near(left.x, -right.x, label);
  near(left.y, right.y, label);
  near(left.z, right.z, label);
};

const RIDING = ["saddle", "both", "double", "trick"] as const;

describe("a horse's tack", (): void => {
  test("weighs a saddle on every riding tack and nothing on tack with no stated weight", (): void => {
    const added = (tack: AutoMovieArchetypeEquine.Tack): number => {
      const model = horse(tack);
      return model.properties.mass - model.dimensions.mass!;
    };
    const saddle: number = added("saddle");
    assert.ok(saddle > 0);
    for (const tack of RIDING) near(added(tack), saddle, tack);
    assert.ok(added("sidesaddle") > 0 && added("sidesaddle") !== saddle);
    assert.ok(added("pack") > 0);
    for (const tack of ["harness", "bareback", "surcingle", "bare"] as const)
      near(added(tack), 0, tack);
  });

  test("lays the lead on mounted and packed tack and the hitch only in harness", (): void => {
    for (const tack of [...RIDING, "pack", "bareback", "sidesaddle"] as const)
      assert.ok(ids(horse(tack)).includes("lead"), tack);
    for (const tack of ["bare", "harness", "surcingle"] as const)
      assert.ok(!ids(horse(tack)).includes("lead"), tack);
    for (const tack of ["harness", "both"] as const)
      assert.ok(ids(horse(tack)).includes("hitch"), tack);
    for (const tack of [
      "saddle",
      "double",
      "trick",
      "pack",
      "bareback",
      "sidesaddle",
      "surcingle",
      "bare",
    ] as const)
      assert.ok(!ids(horse(tack)).includes("hitch"), tack);
    const both: Set<string> = new Set(parts(horse("both")));
    for (const id of parts(horse("harness"))) assert.ok(both.has(id), id);
    for (const id of ["seat", "lead", "leftRein", "rightRein", "pillion"])
      assert.ok(!ids(horse("bare")).includes(id), id);
  });

  test("centres a saddle's tree a seat long, mirrored stirrups below it and both reins", (): void => {
    const model = horse("saddle", 95);
    const [pommel, cantle] = [at(model, "pommel"), at(model, "cantle")];
    near(pommel.x, 0, "pommel");
    near(cantle.x, 0, "cantle");
    near(pommel.y, cantle.y, "level tree");
    near(pommel.z - cantle.z, model.dimensions.seatSize!, "tree length");
    mirrored(
      at(model, "leftStirrup"),
      at(model, "rightStirrup"),
      "stirrups",
    );
    assert.ok(at(model, "leftStirrup").y < at(model, "seat").y);
    assert.deepEqual(model.affordance("seat").footrests, {
      left: "leftStirrup",
      right: "rightStirrup",
    });
    assert.ok(["leftRein", "rightRein"].every((id) => ids(model).includes(id)));
    const trick = horse("trick", 95);
    assert.deepEqual(
      trick.affordance("seat").frame,
      model.affordance("seat").frame,
    );
    assert.deepEqual(
      trick.affordance("pommel").frame,
      model.affordance("pommel").frame,
    );
  });

  test("seats a side-saddle rider facing sideways with one near-side stirrup", (): void => {
    const model = horse("sidesaddle", 97);
    const seat = model.affordance("seat");
    assert.ok(seat.frame.translation.x > 0, "near side");
    near(AutoMovieArchetypeFrame.axis(seat.frame, "x").z, -1, "tailward line");
    near(AutoMovieArchetypeFrame.axis(seat.frame, "y").y, 1, "upright");
    assert.deepEqual(seat.footrests, { left: "leftStirrup" });
    assert.equal(seat.astride, undefined);
    assert.ok(!ids(model).includes("rightStirrup"));
    assert.ok(at(model, "leftStirrup").x > 0);
    assert.equal(model.affordance("fixedHead").kind, "bar");
    assert.ok(at(model, "fixedHead").x > 0);
    const leaping = model.affordance("leapingHead");
    assert.ok(leaping.length! > 0);
    assert.ok(leaping.frame.translation.y < at(model, "fixedHead").y);
    assert.ok(["leftRein", "rightRein"].every((id) => ids(model).includes(id)));
  });

  test("gives a surcingle two handles over a pad with the seat at its front", (): void => {
    const model = horse("surcingle", 93);
    mirrored(at(model, "leftHandle"), at(model, "rightHandle"), "handles");
    assert.equal(model.affordance("leftHandle").kind, "handle");
    const pad = model.affordance("pad");
    near(pad.frame.translation.x, 0, "pad");
    const seat = at(model, "seat");
    near(seat.y, pad.frame.translation.y, "seat on the pad");
    assert.ok(seat.z <= pad.frame.translation.z + pad.depth! / 2);
    assert.ok(at(model, "leftHandle").y > pad.frame.translation.y);
    const segments = parts(model).filter((id) =>
      id.startsWith("surcingle-left-"),
    );
    assert.ok(segments.length > 0);
    for (const id of segments)
      mirrored(
        placed(model, id),
        placed(model, id.replace("left", "right")),
        id,
      );
  });

  test("seats the pillion behind the saddle's seat, only under a double", (): void => {
    const model = horse("double", 19);
    const pillion = at(model, "pillion");
    near(pillion.x, 0, "pillion");
    assert.ok(pillion.z < at(model, "cantle").z);
    assert.ok(placed(model, "pillionPad").z < pillion.z);
    assert.ok(!parts(horse("saddle", 19)).includes("pillionPad"));
  });

  test("fits the trick holds on a trick saddle only", (): void => {
    const model = horse("trick", 103);
    const holds = [
      "horn",
      "leftHandhold",
      "rightHandhold",
      "leftStrap",
      "rightStrap",
      "hippodrome",
    ];
    for (const id of holds) assert.ok(ids(model).includes(id), id);
    for (const id of holds)
      assert.ok(!ids(horse("saddle", 103)).includes(id), id);
    mirrored(
      at(model, "leftHandhold"),
      at(model, "rightHandhold"),
      "handholds",
    );
    mirrored(at(model, "leftStrap"), at(model, "rightStrap"), "straps");
    assert.ok(at(model, "horn").y > at(model, "pommel").y);
    assert.ok(at(model, "leftStrap").y < at(model, "seat").y);
  });

  test("lays a harness level and mirrored with its hitch at the pad's station", (): void => {
    const model = horse("harness", 101);
    const hitch = model.affordance("hitch");
    assert.equal(hitch.kind, "hook");
    near(placed(model, "pad").z, hitch.frame.translation.z, "pad station");
    mirrored(placed(model, "tug-left"), placed(model, "tug-right"), "tugs");
    mirrored(
      placed(model, "collar-left"),
      placed(model, "collar-right"),
      "collar",
    );
    const breeching = parts(model).filter((id) =>
      /^breeching-\d+$/.test(id),
    );
    assert.ok(breeching.length > 0);
    for (const id of breeching)
      near(placed(model, id).y, placed(model, breeching[0]!).y, id);
    for (const id of parts(model).filter((each) => /^girth-\d+$/.test(each)))
      near(placed(model, id).z, hitch.frame.translation.z, id);
  });

  test("rests a pack's loads on mirrored pads and ties the follower on the spine", (): void => {
    const model = horse("pack", 99);
    mirrored(at(model, "leftLoad"), at(model, "rightLoad"), "loads");
    for (const [id, sign] of [
      ["leftLoad", 1],
      ["rightLoad", -1],
    ] as const) {
      const out = AutoMovieArchetypeFrame.axis(
        model.affordance(id).frame,
        "y",
      );
      assert.ok(sign * out.x > 0 && Math.abs(out.z) <= 1e-9, id);
    }
    const tie = at(model, "tie");
    near(tie.x, 0, "tie");
    assert.ok(tie.z < at(model, "leftLoad").z);
    const pads = parts(model).filter((id) => id.startsWith("pad-left-"));
    assert.ok(pads.length > 0);
    for (const id of pads)
      mirrored(
        placed(model, id),
        placed(model, id.replace("left", "right")),
        id,
      );
    for (const id of ["cinch-1", "breast-1", "breeching-1", "hip-left"])
      assert.ok(parts(model).includes(id), id);
  });
});
