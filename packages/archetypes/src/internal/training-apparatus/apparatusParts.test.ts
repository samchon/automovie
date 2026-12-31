import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { SPORT_INPUTS } from "../../executable/cases/internal/SPORT_INPUTS";
import { AutoMovieArchetypeStillRings } from "../../models/gym/AutoMovieArchetypeStillRings";
import { AutoMovieArchetypeUnevenBars } from "../../models/gym/AutoMovieArchetypeUnevenBars";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeJumpRope } from "../../templates/gym/AutoMovieArchetypeJumpRope";
import { AutoMovieArchetypeJumpRopeHandle } from "../../templates/gym/AutoMovieArchetypeJumpRopeHandle";
import { AutoMovieArchetypeLandmine } from "../../templates/gym/AutoMovieArchetypeLandmine";
import { AutoMovieArchetypeParallelBars } from "../../templates/gym/AutoMovieArchetypeParallelBars";
import { AutoMovieArchetypePlyoBox } from "../../templates/gym/AutoMovieArchetypePlyoBox";
import { AutoMovieArchetypeResistanceBand } from "../../templates/gym/AutoMovieArchetypeResistanceBand";
import { AutoMovieArchetypeStilt } from "../../templates/gym/AutoMovieArchetypeStilt";
import { AutoMovieArchetypeSuspensionTrainer } from "../../templates/gym/AutoMovieArchetypeSuspensionTrainer";
import { AutoMovieArchetypeTightrope } from "../../templates/gym/AutoMovieArchetypeTightrope";
import { AutoMovieArchetypeTrapBar } from "../../templates/gym/AutoMovieArchetypeTrapBar";
import { AutoMovieArchetypeWristRoller } from "../../templates/gym/AutoMovieArchetypeWristRoller";
import { AutoMovieArchetypeIceSkate } from "../../templates/sport/equipment/AutoMovieArchetypeIceSkate";
import { AutoMovieArchetypeHurdle } from "../../templates/sport/field/AutoMovieArchetypeHurdle";
import { AutoMovieArchetypeRaceRail } from "../../templates/sport/field/AutoMovieArchetypeRaceRail";
import { assertDetailSelection } from "../test/archetypes/assertDetailSelection";

describe("working surfaces of gym and field equipment", (): void => {
  test("JumpRope rope publishes leftHandle, rightHandle", (): void => {
    const { drawn } = assertDetailSelection(
      (options) => AutoMovieArchetypePart.use(AutoMovieArchetypeJumpRope.part({ ...GYM_INPUTS.rope }), { ...options, seed: 1 }),
      "leftHandle", [],
    );
    for (const part of ["leftHandle", "rightHandle"]) assert.ok(drawn.has(part), part);
  });

  test("JumpRopeHandle rope publishes barrel", (): void => {
    const { drawn } = assertDetailSelection(
      (options) => AutoMovieArchetypePart.use(AutoMovieArchetypeJumpRopeHandle.part({ ...GYM_INPUTS.rope }), { ...options, seed: 1 }),
      "barrel", [],
    );
    assert.ok(drawn.has("barrel"));
  });

  test("PlyoBox plyo publishes lid, bottom", (): void => {
    const { drawn } = assertDetailSelection(
      (options) => AutoMovieArchetypePart.use(AutoMovieArchetypePlyoBox.part({ ...GYM_INPUTS.plyo }), { ...options, seed: 1 }),
      "lid", [],
    );
    for (const part of ["lid", "bottom"]) assert.ok(drawn.has(part), part);
  });

  test("ResistanceBand resistanceBand.tube publishes handle-left, handle-right", (): void => {
    const { mass: massKg, ...tube } = GYM_INPUTS.resistanceBand.tube;
    const { drawn } = assertDetailSelection(
      (options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypeResistanceBand.part({ kind: "tube", ...tube, massKg }),
        { ...options, seed: 1 },
      ),
      "handle-left", [],
    );
    for (const part of ["handle-left", "handle-right"]) assert.ok(drawn.has(part), part);
  });

  test("ResistanceBand resistanceBand.mini publishes bend-near, bend-far", (): void => {
    const { mass: massKg, ...mini } = GYM_INPUTS.resistanceBand.mini;
    const { drawn } = assertDetailSelection(
      (options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypeResistanceBand.part({ kind: "loop", ...mini, massKg }),
        { ...options, seed: 1 },
      ),
      "bend-near", [],
    );
    for (const part of ["bend-near", "bend-far"]) assert.ok(drawn.has(part), part);
  });

  test("ResistanceBand resistanceBand.loop publishes bend-near, bend-far", (): void => {
    const { mass: massKg, pull: _pull, ...loop } = GYM_INPUTS.resistanceBand.loop;
    const { drawn } = assertDetailSelection(
      (options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypeResistanceBand.part({ kind: "loop", ...loop, massKg }),
        { ...options, seed: 1 },
      ),
      "bend-near", [],
    );
    for (const part of ["bend-near", "bend-far"]) assert.ok(drawn.has(part), part);
  });

  test("SuspensionTrainer suspensionTrainer publishes handle-left, handle-right", (): void => {
    const { drawn } = assertDetailSelection(
      (options) => AutoMovieArchetypePart.use(AutoMovieArchetypeSuspensionTrainer.part({ ...GYM_INPUTS.suspensionTrainer }), { ...options, seed: 1 }),
      "handle-left", [],
    );
    for (const part of ["handle-left", "handle-right"]) assert.ok(drawn.has(part), part);
  });

  test("Tightrope tightrope publishes post-left, post-right", (): void => {
    const { drawn } = assertDetailSelection(
      (options) => AutoMovieArchetypePart.use(AutoMovieArchetypeTightrope.part({ ...GYM_INPUTS.tightrope }), { ...options, seed: 1 }),
      "post-left", [],
    );
    for (const part of ["post-left", "post-right"]) assert.ok(drawn.has(part), part);
  });

  test("TrapBar trapBar publishes handle-left, handle-right", (): void => {
    const { drawn } = assertDetailSelection(
      (options) => AutoMovieArchetypePart.use(AutoMovieArchetypeTrapBar.part({ ...GYM_INPUTS.trapBar }), { ...options, seed: 1 }),
      "handle-left", [],
    );
    for (const part of ["handle-left", "handle-right"]) assert.ok(drawn.has(part), part);
  });

  test("UnevenBars unevenBars publishes lowBar-post-left, highBar-post-right", (): void => {
    const { drawn } = assertDetailSelection(
      (options) => AutoMovieArchetypeUnevenBars.create({ ...GYM_INPUTS.unevenBars, ...options }, 1),
      "lowBar-post-left", [],
    );
    for (const part of ["lowBar-post-left", "highBar-post-right"]) assert.ok(drawn.has(part), part);
    assert.ok(!drawn.has("lowBar") && !drawn.has("highBar"));
  });

  test("WristRoller wristRoller publishes grip-left, grip-right", (): void => {
    const { drawn } = assertDetailSelection(
      (options) => AutoMovieArchetypePart.use(AutoMovieArchetypeWristRoller.part({ ...GYM_INPUTS.wristRoller }), { ...options, seed: 1 }),
      "grip-left", [],
    );
    for (const part of ["grip-left", "grip-right"]) assert.ok(drawn.has(part), part);
  });

  test("Stilt stilt publishes pole, strap, cuff", (): void => {
    const { drawn } = assertDetailSelection(
      (options) => AutoMovieArchetypePart.use(AutoMovieArchetypeStilt.part({ ...GYM_INPUTS.stilt }), { ...options, seed: 1 }),
      "pole", [],
    );
    for (const part of ["pole", "strap", "cuff"]) assert.ok(drawn.has(part), part);
  });

  test("StillRings rings publishes left-ring, right-ring", (): void => {
    const { drawn } = assertDetailSelection(
      (options) => AutoMovieArchetypeStillRings.create({ ...GYM_INPUTS.rings, ...options }, 1),
      "left-ring", [],
    );
    for (const part of ["left-ring", "right-ring"]) assert.ok(drawn.has(part), part);
  });

  test("Landmine landmine publishes post", (): void => {
    const { drawn } = assertDetailSelection(
      (options) => AutoMovieArchetypePart.use(AutoMovieArchetypeLandmine.part({ ...GYM_INPUTS.landmine }), { ...options, seed: 1 }),
      "post", [],
    );
    assert.ok(drawn.has("post"));
  });

  test("ParallelBars parallel.dipStation publishes bar-left, bar-right, upright-left-front", (): void => {
    const { drawn } = assertDetailSelection(
      (options) => AutoMovieArchetypePart.use(AutoMovieArchetypeParallelBars.part({ ...GYM_INPUTS.parallel.dipStation }), { ...options, seed: 1 }),
      "bar-left", [],
    );
    for (const part of ["bar-left", "bar-right", "upright-left-front"]) assert.ok(drawn.has(part), part);
  });

  test("ParallelBars parallel.parallelBars publishes upright-left-back, upright-right-front", (): void => {
    const { drawn } = assertDetailSelection(
      (options) => AutoMovieArchetypePart.use(AutoMovieArchetypeParallelBars.part({ ...GYM_INPUTS.parallel.parallelBars }), { ...options, seed: 1 }),
      "upright-left-back", [],
    );
    for (const part of ["upright-left-back", "upright-right-front"]) assert.ok(drawn.has(part), part);
  });

  test("Hurdle hurdle publishes bar", (): void => {
    const { drawn } = assertDetailSelection(
      (options) => AutoMovieArchetypePart.use(AutoMovieArchetypeHurdle.part({ ...SPORT_INPUTS.hurdle, kind: "men110" }), { ...options, seed: 1 }),
      "bar", [],
    );
    assert.ok(drawn.has("bar"));
  });

  test("IceSkate iceSkate publishes boot", (): void => {
    const { drawn } = assertDetailSelection(
      (options) => AutoMovieArchetypePart.use(AutoMovieArchetypeIceSkate.part({ ...SPORT_INPUTS.iceSkate }), { ...options, seed: 1 }),
      "boot", [],
    );
    assert.ok(drawn.has("boot"));
    assert.ok(!drawn.has("ankle-shell"));
  });

  test("RaceRail raceRail publishes post-0, post-1", (): void => {
    const { drawn } = assertDetailSelection(
      (options) => AutoMovieArchetypePart.use(AutoMovieArchetypeRaceRail.part({ ...SPORT_INPUTS.raceRail, lap: 80, radius: 8 }), { ...options, seed: 1 }),
      "post-0", [],
    );
    for (const part of ["post-0", "post-1"]) assert.ok(drawn.has(part), part);
  });
});
