import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { SPORT_INPUTS } from "../../executable/cases/internal/SPORT_INPUTS";
import { AutoMovieArchetypeHurdle } from "../../models/sport/field/AutoMovieArchetypeHurdle";
import { AutoMovieArchetypeIceSkate } from "../../models/sport/equipment/AutoMovieArchetypeIceSkate";
import { AutoMovieArchetypeJumpRope } from "../../models/gym/AutoMovieArchetypeJumpRope";
import { AutoMovieArchetypeJumpRopeHandle } from "../../models/gym/AutoMovieArchetypeJumpRopeHandle";
import { AutoMovieArchetypeLandmine } from "../../models/gym/AutoMovieArchetypeLandmine";
import { AutoMovieArchetypeParallelBars } from "../../models/gym/AutoMovieArchetypeParallelBars";
import { AutoMovieArchetypePlyoBox } from "../../models/gym/AutoMovieArchetypePlyoBox";
import { AutoMovieArchetypeRaceRail } from "../../models/sport/field/AutoMovieArchetypeRaceRail";
import { AutoMovieArchetypeResistanceBand } from "../../models/gym/AutoMovieArchetypeResistanceBand";
import { AutoMovieArchetypeStillRings } from "../../models/gym/AutoMovieArchetypeStillRings";
import { AutoMovieArchetypeStilt } from "../../models/gym/AutoMovieArchetypeStilt";
import { AutoMovieArchetypeSuspensionTrainer } from "../../models/gym/AutoMovieArchetypeSuspensionTrainer";
import { AutoMovieArchetypeTightrope } from "../../models/gym/AutoMovieArchetypeTightrope";
import { AutoMovieArchetypeTrapBar } from "../../models/gym/AutoMovieArchetypeTrapBar";
import { AutoMovieArchetypeUnevenBars } from "../../models/gym/AutoMovieArchetypeUnevenBars";
import { AutoMovieArchetypeWristRoller } from "../../models/gym/AutoMovieArchetypeWristRoller";
import { assertDetailSelection } from "../test/archetypes/assertDetailSelection";

describe("working surfaces of gym and field equipment", (): void => {
  test("JumpRope rope publishes leftHandle, rightHandle", (): void => {
    const { drawn } = assertDetailSelection(
      (options) => AutoMovieArchetypeJumpRope.create({ ...GYM_INPUTS.rope, ...options }, 1),
      "leftHandle", [],
    );
    for (const part of ["leftHandle", "rightHandle"]) assert.ok(drawn.has(part), part);
  });

  test("JumpRopeHandle rope publishes barrel", (): void => {
    const { drawn } = assertDetailSelection(
      (options) => AutoMovieArchetypeJumpRopeHandle.create({ ...GYM_INPUTS.rope, ...options }, 1),
      "barrel", [],
    );
    assert.ok(drawn.has("barrel"));
  });

  test("PlyoBox plyo publishes lid, bottom", (): void => {
    const { drawn } = assertDetailSelection(
      (options) => AutoMovieArchetypePlyoBox.create({ ...GYM_INPUTS.plyo, ...options }, 1),
      "lid", [],
    );
    for (const part of ["lid", "bottom"]) assert.ok(drawn.has(part), part);
  });

  test("ResistanceBand resistanceBand.tube publishes handle-left, handle-right", (): void => {
    const { drawn } = assertDetailSelection(
      (options) => AutoMovieArchetypeResistanceBand.create({ ...GYM_INPUTS.resistanceBand.tube, ...options }, 1),
      "handle-left", [],
    );
    for (const part of ["handle-left", "handle-right"]) assert.ok(drawn.has(part), part);
  });

  test("ResistanceBand resistanceBand.mini publishes bend-near, bend-far", (): void => {
    const { drawn } = assertDetailSelection(
      (options) => AutoMovieArchetypeResistanceBand.create({ ...GYM_INPUTS.resistanceBand.mini, ...options }, 1),
      "bend-near", [],
    );
    for (const part of ["bend-near", "bend-far"]) assert.ok(drawn.has(part), part);
  });

  test("ResistanceBand resistanceBand.loop publishes bend-near, bend-far", (): void => {
    const { drawn } = assertDetailSelection(
      (options) => AutoMovieArchetypeResistanceBand.create({ ...GYM_INPUTS.resistanceBand.loop, ...options }, 1),
      "bend-near", [],
    );
    for (const part of ["bend-near", "bend-far"]) assert.ok(drawn.has(part), part);
  });

  test("SuspensionTrainer suspensionTrainer publishes handle-left, handle-right", (): void => {
    const { drawn } = assertDetailSelection(
      (options) => AutoMovieArchetypeSuspensionTrainer.create({ ...GYM_INPUTS.suspensionTrainer, ...options }, 1),
      "handle-left", [],
    );
    for (const part of ["handle-left", "handle-right"]) assert.ok(drawn.has(part), part);
  });

  test("Tightrope tightrope publishes post-left, post-right", (): void => {
    const { drawn } = assertDetailSelection(
      (options) => AutoMovieArchetypeTightrope.create({ ...GYM_INPUTS.tightrope, ...options }, 1),
      "post-left", [],
    );
    for (const part of ["post-left", "post-right"]) assert.ok(drawn.has(part), part);
  });

  test("TrapBar trapBar publishes handle-left, handle-right", (): void => {
    const { drawn } = assertDetailSelection(
      (options) => AutoMovieArchetypeTrapBar.create({ ...GYM_INPUTS.trapBar, ...options }, 1),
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
      (options) => AutoMovieArchetypeWristRoller.create({ ...GYM_INPUTS.wristRoller, ...options }, 1),
      "grip-left", [],
    );
    for (const part of ["grip-left", "grip-right"]) assert.ok(drawn.has(part), part);
  });

  test("Stilt stilt publishes pole, strap, cuff", (): void => {
    const { drawn } = assertDetailSelection(
      (options) => AutoMovieArchetypeStilt.create({ ...GYM_INPUTS.stilt, ...options }, 1),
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
      (options) => AutoMovieArchetypeLandmine.create({ ...GYM_INPUTS.landmine, ...options }, 1),
      "post", [],
    );
    assert.ok(drawn.has("post"));
  });

  test("ParallelBars parallel.dipStation publishes bar-left, bar-right, upright-left-front", (): void => {
    const { drawn } = assertDetailSelection(
      (options) => AutoMovieArchetypeParallelBars.create({ ...GYM_INPUTS.parallel.dipStation, ...options }, 1),
      "bar-left", [],
    );
    for (const part of ["bar-left", "bar-right", "upright-left-front"]) assert.ok(drawn.has(part), part);
  });

  test("ParallelBars parallel.parallelBars publishes upright-left-back, upright-right-front", (): void => {
    const { drawn } = assertDetailSelection(
      (options) => AutoMovieArchetypeParallelBars.create({ ...GYM_INPUTS.parallel.parallelBars, ...options }, 1),
      "upright-left-back", [],
    );
    for (const part of ["upright-left-back", "upright-right-front"]) assert.ok(drawn.has(part), part);
  });

  test("Hurdle hurdle publishes bar", (): void => {
    const { drawn } = assertDetailSelection(
      (options) => AutoMovieArchetypeHurdle.create({ ...SPORT_INPUTS.hurdle, kind: "men110", ...options }, 1),
      "bar", [],
    );
    assert.ok(drawn.has("bar"));
  });

  test("IceSkate iceSkate publishes boot", (): void => {
    const { drawn } = assertDetailSelection(
      (options) => AutoMovieArchetypeIceSkate.create({ ...SPORT_INPUTS.iceSkate, ...options }, 1),
      "boot", [],
    );
    assert.ok(drawn.has("boot"));
    assert.ok(!drawn.has("ankle-shell"));
  });

  test("RaceRail raceRail publishes post-0, post-1", (): void => {
    const { drawn } = assertDetailSelection(
      (options) => AutoMovieArchetypeRaceRail.create({ ...SPORT_INPUTS.raceRail, lap: 80, radius: 8, ...options }, 1),
      "post-0", [],
    );
    for (const part of ["post-0", "post-1"]) assert.ok(drawn.has(part), part);
  });
});
