import assert from "node:assert/strict";
import { test } from "vitest";

import { JACKET_INPUTS } from "../../executable/cases/internal/JACKET_INPUTS";
import { WEARABLE_INPUTS } from "../../executable/cases/internal/WEARABLE_INPUTS";
import { AutoMovieArchetypeCyclingHelmet as CyclingHelmet } from "../../models/props/equipment/AutoMovieArchetypeCyclingHelmet";
import { AutoMovieArchetypeDiveMask as DiveMask } from "../../models/props/equipment/AutoMovieArchetypeDiveMask";
import { AutoMovieArchetypeLaceUpShoe as LaceUpShoe } from "../../models/props/equipment/AutoMovieArchetypeLaceUpShoe";
import { AutoMovieArchetypeScubaSet as ScubaSet } from "../../models/props/equipment/AutoMovieArchetypeScubaSet";
import { AutoMovieArchetypeSledgehammer as Sledgehammer } from "../../models/props/equipment/AutoMovieArchetypeSledgehammer";
import { AutoMovieArchetypeStageBladeProp as StageBladeProp } from "../../models/props/equipment/AutoMovieArchetypeStageBladeProp";
import { AutoMovieArchetypeStageFittedCarrier as StageFittedCarrier } from "../../models/props/equipment/AutoMovieArchetypeStageFittedCarrier";
import { AutoMovieArchetypeStageFootwear as StageFootwear } from "../../models/props/equipment/AutoMovieArchetypeStageFootwear";
import { AutoMovieArchetypeStageJacket as StageJacket } from "../../models/props/equipment/AutoMovieArchetypeStageJacket";
import { AutoMovieArchetypeStageWeaponProp as StageWeaponProp } from "../../models/props/equipment/AutoMovieArchetypeStageWeaponProp";
import { AutoMovieArchetypeSwimFin as SwimFin } from "../../models/props/equipment/AutoMovieArchetypeSwimFin";
import { AutoMovieArchetypeCamera as Camera } from "../../models/props/instrument/AutoMovieArchetypeCamera";
import { AutoMovieArchetypePhone as Phone } from "../../models/props/instrument/AutoMovieArchetypePhone";
import { AutoMovieArchetypeRadio as Radio } from "../../models/props/instrument/AutoMovieArchetypeRadio";
import { AutoMovieArchetypeRemote as Remote } from "../../models/props/instrument/AutoMovieArchetypeRemote";
import { AutoMovieArchetypeTablet as Tablet } from "../../models/props/instrument/AutoMovieArchetypeTablet";
import { assertFitting } from "../test/archetypes/assertFitting";

test("CyclingHelmet draws its shell-wall through the public declaration", () => {
  assertFitting((options) => CyclingHelmet.create({
    ...CyclingHelmet.REFERENCE, ...options,
  }, 7), "shell-wall");
});

test("DiveMask draws its lens through the public declaration", () => {
  const { drawn, extent } = assertFitting((options) => DiveMask.create({
    ...DiveMask.REFERENCE, ...options,
  }, 7), "lens");
  for (const name of ["skirt-left", "skirt-right", "skirt-top", "skirt-bottom"]) {
    assert.ok(drawn.has(name), name);
    const { base, detailed } = extent(name);
    for (const [i, end] of base.entries()) assert.ok(Math.abs(detailed[i]! - end) < 1e-12, name);
  }
});

test("LaceUpShoe draws its sole through the public declaration", () => {
  const { drawn, extent } = assertFitting((options) => LaceUpShoe.create({
    ...LaceUpShoe.REFERENCE, ...options,
  }, 7), "sole");
  assert.ok(drawn.has("tongue"));
  const { base, detailed } = extent("tongue");
  for (const [i, end] of base.entries()) assert.ok(Math.abs(detailed[i]! - end) < 1e-12);
});

test("ScubaSet draws its cylinder through the public declaration", () => {
  assertFitting((options) => ScubaSet.create({
    ...ScubaSet.REFERENCE, ...options,
  }, 7), "cylinder");
});

test("Sledgehammer sledgehammer draws its handle through the public declaration", () => {
  assertFitting((options) => Sledgehammer.create({
    kind: "sledgehammer", ...Sledgehammer.REFERENCE.sledgehammer, ...options,
  }, 7), "handle");
});

test("StageBladeProp foil draws its grip through the public declaration", () => {
  assertFitting((options) => StageBladeProp.create({
    kind: "foil", ...StageBladeProp.REFERENCE.foil, ...options,
  }, 7), "grip");
});

test("StageFittedCarrier draws its base through the public declaration", () => {
  assertFitting((options) => StageFittedCarrier.create({
    display: 1.16, mass: 0.25, ...options,
  }), "base");
});

test("StageFootwear shoe draws its pull through the public declaration", () => {
  assertFitting((options) => StageFootwear.create({
    kind: "shoe", ...WEARABLE_INPUTS.stageFootwear, ...options,
  }, 7), "pull");
});

test("StageJacket draws its zipPull through the public declaration", () => {
  const { after } = assertFitting((options) => StageJacket.create({
    ...JACKET_INPUTS, ...options,
  }, 7), "zipPull");
  // The two broad faces each have a rim and a recessed field.
  assert.equal(new Set(after("zipPull").map(({ z }) => z)).size, 4);
});

test("StageWeaponProp mace draws its shaft through the public declaration", () => {
  assertFitting((options) => StageWeaponProp.create({
    kind: "mace", ...StageWeaponProp.REFERENCE.mace, ...options,
  }, 7), "shaft");
});

test("SwimFin draws its sole through the public declaration", () => {
  assertFitting((options) => SwimFin.create({
    ...SwimFin.REFERENCE, ...options,
  }, 7), "sole");
});

test("Camera draws its lens through the public declaration", () => {
  assertFitting((options) => Camera.create({
    ...options,
  }, 7), "lens");
});

test("Phone draws its body through the public declaration", () => {
  assertFitting((options) => Phone.create({
    ...options,
  }, 7), "body");
});

test("Radio draws its body through the public declaration", () => {
  for (const params of [{}, { model: "liIon2250", build: { corner: 0.04 } }] as const) {
    const { after, dimensions } = assertFitting((options) => Radio.create({
      ...params, ...options,
    }, 7), "body");
    const shell = after("body");
    const back = Math.min(...shell.map(({ z }) => z));
    const edge = Math.max(...shell.filter(({ z }) => Math.abs(z - back) < 1e-12).map(({ x }) => x));
    const inset = dimensions.width! / 2 - edge;
    const corner = "build" in params && params.build ? params.build.corner : Radio.BUILD.corner;
    assert.ok(inset > 0 && inset < corner * dimensions.width!);
  }
});

test("Remote draws its body through the public declaration", () => {
  assertFitting((options) => Remote.create({
    ...options,
  }, 7), "body");
});

test("Tablet draws its body through the public declaration", () => {
  assertFitting((options) => Tablet.create({
    ...options,
  }, 7), "body");
});
