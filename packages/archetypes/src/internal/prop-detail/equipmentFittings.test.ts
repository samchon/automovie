import assert from "node:assert/strict";
import { test } from "vitest";

import { JACKET_INPUTS } from "../../executable/cases/internal/JACKET_INPUTS";
import { WEARABLE_INPUTS } from "../../executable/cases/internal/WEARABLE_INPUTS";
import { AutoMovieArchetypeCyclingHelmet } from "../../models/props/equipment/AutoMovieArchetypeCyclingHelmet";
import { AutoMovieArchetypeDiveMask } from "../../models/props/equipment/AutoMovieArchetypeDiveMask";
import { AutoMovieArchetypeLaceUpShoe } from "../../models/props/equipment/AutoMovieArchetypeLaceUpShoe";
import { AutoMovieArchetypeScubaSet } from "../../models/props/equipment/AutoMovieArchetypeScubaSet";
import { AutoMovieArchetypeSledgehammer } from "../../models/props/equipment/AutoMovieArchetypeSledgehammer";
import { AutoMovieArchetypeStageBladeProp } from "../../models/props/equipment/AutoMovieArchetypeStageBladeProp";
import { AutoMovieArchetypeStageFittedCarrier } from "../../models/props/equipment/AutoMovieArchetypeStageFittedCarrier";
import { AutoMovieArchetypeStageFootwear } from "../../models/props/equipment/AutoMovieArchetypeStageFootwear";
import { AutoMovieArchetypeStageJacket } from "../../models/props/equipment/AutoMovieArchetypeStageJacket";
import { AutoMovieArchetypeStageWeaponProp } from "../../models/props/equipment/AutoMovieArchetypeStageWeaponProp";
import { AutoMovieArchetypeSwimFin } from "../../models/props/equipment/AutoMovieArchetypeSwimFin";
import { AutoMovieArchetypeCamera } from "../../models/props/instrument/AutoMovieArchetypeCamera";
import { AutoMovieArchetypePhone } from "../../models/props/instrument/AutoMovieArchetypePhone";
import { AutoMovieArchetypeRadio } from "../../models/props/instrument/AutoMovieArchetypeRadio";
import { AutoMovieArchetypeRemote } from "../../models/props/instrument/AutoMovieArchetypeRemote";
import { AutoMovieArchetypeTablet } from "../../models/props/instrument/AutoMovieArchetypeTablet";
import { assertFitting } from "../test/archetypes/assertFitting";

test("CyclingHelmet draws its shell-wall through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypeCyclingHelmet.create({
    ...AutoMovieArchetypeCyclingHelmet.REFERENCE, ...options,
  }, 7), "shell-wall");
});

test("DiveMask draws its lens through the public declaration", () => {
  const { drawn, extent } = assertFitting((options) => AutoMovieArchetypeDiveMask.create({
    ...AutoMovieArchetypeDiveMask.REFERENCE, ...options,
  }, 7), "lens");
  for (const name of ["skirt-left", "skirt-right", "skirt-top", "skirt-bottom"]) {
    assert.ok(drawn.has(name), name);
    const { base, detailed } = extent(name);
    for (const [i, end] of base.entries()) assert.ok(Math.abs(detailed[i]! - end) < 1e-12, name);
  }
});

test("LaceUpShoe draws its sole through the public declaration", () => {
  const { drawn, extent } = assertFitting((options) => AutoMovieArchetypeLaceUpShoe.create({
    ...AutoMovieArchetypeLaceUpShoe.REFERENCE, ...options,
  }, 7), "sole");
  assert.ok(drawn.has("tongue"));
  const { base, detailed } = extent("tongue");
  for (const [i, end] of base.entries()) assert.ok(Math.abs(detailed[i]! - end) < 1e-12);
});

test("ScubaSet draws its cylinder through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypeScubaSet.create({
    ...AutoMovieArchetypeScubaSet.REFERENCE, ...options,
  }, 7), "cylinder");
});

test("Sledgehammer sledgehammer draws its handle through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypeSledgehammer.create({
    kind: "sledgehammer", ...AutoMovieArchetypeSledgehammer.REFERENCE.sledgehammer, ...options,
  }, 7), "handle");
});

test("StageBladeProp foil draws its grip through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypeStageBladeProp.create({
    kind: "foil", ...AutoMovieArchetypeStageBladeProp.REFERENCE.foil, ...options,
  }, 7), "grip");
});

test("StageFittedCarrier draws its base through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypeStageFittedCarrier.create({
    display: 1.16, mass: 0.25, ...options,
  }), "base");
});

test("StageFootwear shoe draws its pull through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypeStageFootwear.create({
    kind: "shoe", ...WEARABLE_INPUTS.stageFootwear, ...options,
  }, 7), "pull");
});

test("StageJacket draws its zipPull through the public declaration", () => {
  const { after } = assertFitting((options) => AutoMovieArchetypeStageJacket.create({
    ...JACKET_INPUTS, ...options,
  }, 7), "zipPull");
  // The two broad faces each have a rim and a recessed field.
  assert.equal(new Set(after("zipPull").map(({ z }) => z)).size, 4);
});

test("StageWeaponProp mace draws its shaft through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypeStageWeaponProp.create({
    kind: "mace", ...AutoMovieArchetypeStageWeaponProp.REFERENCE.mace, ...options,
  }, 7), "shaft");
});

test("SwimFin draws its sole through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypeSwimFin.create({
    ...AutoMovieArchetypeSwimFin.REFERENCE, ...options,
  }, 7), "sole");
});

test("Camera draws its lens through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypeCamera.create({
    ...options,
  }, 7), "lens");
});

test("Phone draws its body through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypePhone.create({
    ...options,
  }, 7), "body");
});

test("Radio draws its body through the public declaration", () => {
  for (const params of [{}, { model: "liIon2250", build: { corner: 0.04 } }] as const) {
    const { after, dimensions } = assertFitting((options) => AutoMovieArchetypeRadio.create({
      ...params, ...options,
    }, 7), "body");
    const shell = after("body");
    const back = Math.min(...shell.map(({ z }) => z));
    const edge = Math.max(...shell.filter(({ z }) => Math.abs(z - back) < 1e-12).map(({ x }) => x));
    const inset = dimensions.width! / 2 - edge;
    const corner = "build" in params && params.build ? params.build.corner : AutoMovieArchetypeRadio.BUILD.corner;
    assert.ok(inset > 0 && inset < corner * dimensions.width!);
  }
});

test("Remote draws its body through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypeRemote.create({
    ...options,
  }, 7), "body");
});

test("Tablet draws its body through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypeTablet.create({
    ...options,
  }, 7), "body");
});
