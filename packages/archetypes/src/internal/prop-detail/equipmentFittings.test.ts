import assert from "node:assert/strict";
import { test } from "vitest";

import { JACKET_INPUTS } from "../../executable/cases/internal/JACKET_INPUTS";
import { WEARABLE_INPUTS } from "../../executable/cases/internal/WEARABLE_INPUTS";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeCamera } from "../../templates/props/AutoMovieArchetypeCamera";
import { AutoMovieArchetypeCyclingHelmet } from "../../templates/props/AutoMovieArchetypeCyclingHelmet";
import { AutoMovieArchetypeDiveMask } from "../../templates/props/AutoMovieArchetypeDiveMask";
import { AutoMovieArchetypeLaceUpShoe } from "../../templates/props/AutoMovieArchetypeLaceUpShoe";
import { AutoMovieArchetypePhone } from "../../templates/props/AutoMovieArchetypePhone";
import { AutoMovieArchetypeRadio } from "../../templates/props/AutoMovieArchetypeRadio";
import { AutoMovieArchetypeRemote } from "../../templates/props/AutoMovieArchetypeRemote";
import { AutoMovieArchetypeScubaSet } from "../../templates/props/AutoMovieArchetypeScubaSet";
import { AutoMovieArchetypeSledgehammer } from "../../templates/props/AutoMovieArchetypeSledgehammer";
import { AutoMovieArchetypeStageBladeProp } from "../../templates/props/AutoMovieArchetypeStageBladeProp";
import { AutoMovieArchetypeStageFittedCarrier } from "../../templates/props/AutoMovieArchetypeStageFittedCarrier";
import { AutoMovieArchetypeStageFootwear } from "../../templates/props/AutoMovieArchetypeStageFootwear";
import { AutoMovieArchetypeStageJacket } from "../../templates/props/AutoMovieArchetypeStageJacket";
import { AutoMovieArchetypeStageWeaponProp } from "../../templates/props/AutoMovieArchetypeStageWeaponProp";
import { AutoMovieArchetypeSwimFin } from "../../templates/props/AutoMovieArchetypeSwimFin";
import { AutoMovieArchetypeTablet } from "../../templates/props/AutoMovieArchetypeTablet";
import { assertFitting } from "../test/archetypes/assertFitting";

test("CyclingHelmet draws its shell-wall through the public declaration", () => {
  const { mass: kg, ...ref } = AutoMovieArchetypeCyclingHelmet.REFERENCE;
  assertFitting((options) => AutoMovieArchetypePart.use(
    AutoMovieArchetypeCyclingHelmet.part({ ...ref, kg }),
    { ...options, seed: 7 },
  ), "shell-wall");
});

test("DiveMask draws its lens through the public declaration", () => {
  const { mass: kg, ...ref } = AutoMovieArchetypeDiveMask.REFERENCE;
  const { drawn, extent } = assertFitting((options) => AutoMovieArchetypePart.use(
    AutoMovieArchetypeDiveMask.part({ ...ref, kg }),
    { ...options, seed: 7 },
  ), "lens");
  for (const name of ["skirt-left", "skirt-right", "skirt-top", "skirt-bottom"]) {
    assert.ok(drawn.has(name), name);
    const { base, detailed } = extent(name);
    for (const [i, end] of base.entries()) assert.ok(Math.abs(detailed[i]! - end) < 1e-12, name);
  }
});

test("LaceUpShoe draws its sole through the public declaration", () => {
  const { mass: kg, ...ref } = AutoMovieArchetypeLaceUpShoe.REFERENCE;
  const { drawn, extent } = assertFitting((options) => AutoMovieArchetypePart.use(
    AutoMovieArchetypeLaceUpShoe.part({ ...ref, kg }),
    { ...options, seed: 7 },
  ), "sole");
  assert.ok(drawn.has("tongue"));
  const { base, detailed } = extent("tongue");
  for (const [i, end] of base.entries()) assert.ok(Math.abs(detailed[i]! - end) < 1e-12);
});

test("ScubaSet draws its cylinder through the public declaration", () => {
  const { mass: kg, ...ref } = AutoMovieArchetypeScubaSet.REFERENCE;
  assertFitting((options) => AutoMovieArchetypePart.use(
    AutoMovieArchetypeScubaSet.part({ ...ref, kg }),
    { ...options, seed: 7 },
  ), "cylinder");
});

test("Sledgehammer sledgehammer draws its handle through the public declaration", () => {
  const { mass: kg, ...ref } = AutoMovieArchetypeSledgehammer.REFERENCE.sledgehammer;
  assertFitting((options) => AutoMovieArchetypePart.use(
    AutoMovieArchetypeSledgehammer.part({ kind: "sledgehammer", ...ref, kg }),
    { ...options, seed: 7 },
  ), "handle");
});

test("StageBladeProp foil draws its grip through the public declaration", () => {
  const { mass: kg, ...ref } = AutoMovieArchetypeStageBladeProp.REFERENCE.foil;
  assertFitting((options) => AutoMovieArchetypePart.use(
    AutoMovieArchetypeStageBladeProp.part({ kind: "foil", ...ref, kg }),
    { ...options, seed: 7 },
  ), "grip");
});

test("StageFittedCarrier draws its base through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypePart.use(
    AutoMovieArchetypeStageFittedCarrier.part({ display: 1.16, kg: 0.25 }),
    { ...options, seed: 7 },
  ), "base");
});

test("StageFootwear shoe draws its pull through the public declaration", () => {
  const { mass: kg, ...shoe } = WEARABLE_INPUTS.stageFootwear;
  assertFitting((options) => AutoMovieArchetypePart.use(
    AutoMovieArchetypeStageFootwear.part({ kind: "shoe", ...shoe, kg }),
    { ...options, seed: 7 },
  ), "pull");
});

test("StageJacket draws its zipPull through the public declaration", () => {
  const { mass: kg, ...jacket } = JACKET_INPUTS;
  const { after } = assertFitting((options) => AutoMovieArchetypePart.use(
    AutoMovieArchetypeStageJacket.part({ ...jacket, kg }),
    { ...options, seed: 7 },
  ), "zipPull");
  // The two broad faces each have a rim and a recessed field.
  assert.equal(new Set(after("zipPull").map(({ z }) => z)).size, 4);
});

test("StageWeaponProp mace draws its shaft through the public declaration", () => {
  const { mass: kg, ...ref } = AutoMovieArchetypeStageWeaponProp.REFERENCE.mace;
  assertFitting((options) => AutoMovieArchetypePart.use(
    AutoMovieArchetypeStageWeaponProp.part({ kind: "mace", ...ref, kg }),
    { ...options, seed: 7 },
  ), "shaft");
});

test("SwimFin draws its sole through the public declaration", () => {
  const { mass: kg, ...ref } = AutoMovieArchetypeSwimFin.REFERENCE;
  assertFitting((options) => AutoMovieArchetypePart.use(
    AutoMovieArchetypeSwimFin.part({ ...ref, kg }),
    { ...options, seed: 7 },
  ), "sole");
});

test("Camera draws its lens through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypePart.use(
    AutoMovieArchetypeCamera.part({}),
    { ...options, seed: 7 },
  ), "lens");
});

test("Phone draws its body through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypePart.use(
    AutoMovieArchetypePhone.part({}),
    { ...options, seed: 7 },
  ), "body");
});

test("Radio draws its body through the public declaration", () => {
  for (const params of [{}, { model: "liIon2250", build: { corner: 0.04 } }] as const) {
    const { after } = assertFitting((options) => AutoMovieArchetypePart.use(
      AutoMovieArchetypeRadio.part({ ...params }),
      { ...options, seed: 7 },
    ), "body");
    const width = AutoMovieArchetypeRadio.MODELS[params.model ?? "nimh1400"].width!;
    const shell = after("body");
    const back = Math.min(...shell.map(({ z }) => z));
    const edge = Math.max(...shell.filter(({ z }) => Math.abs(z - back) < 1e-12).map(({ x }) => x));
    const inset = width / 2 - edge;
    const corner = "build" in params && params.build ? params.build.corner : AutoMovieArchetypeRadio.BUILD.corner;
    assert.ok(inset > 0 && inset < corner * width);
  }
});

test("Remote draws its body through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypePart.use(
    AutoMovieArchetypeRemote.part({}),
    { ...options, seed: 7 },
  ), "body");
});

test("Tablet draws its body through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypePart.use(
    AutoMovieArchetypeTablet.part({}),
    { ...options, seed: 7 },
  ), "body");
});
