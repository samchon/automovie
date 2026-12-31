import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { SPORT_INPUTS } from "../../executable/cases/internal/SPORT_INPUTS";
import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeShuttlecock } from "../../models/sport/ball/AutoMovieArchetypeShuttlecock";
import { AutoMovieArchetypeBaseballBat } from "../../models/sport/equipment/AutoMovieArchetypeBaseballBat";
import { AutoMovieArchetypeCricketBat } from "../../models/sport/equipment/AutoMovieArchetypeCricketBat";
import { AutoMovieArchetypeCue } from "../../models/sport/equipment/AutoMovieArchetypeCue";
import { AutoMovieArchetypeDart } from "../../models/sport/equipment/AutoMovieArchetypeDart";
import { AutoMovieArchetypeDiscus } from "../../models/sport/equipment/AutoMovieArchetypeDiscus";
import { AutoMovieArchetypeFieldHockeyStick } from "../../models/sport/equipment/AutoMovieArchetypeFieldHockeyStick";
import { AutoMovieArchetypeGlove } from "../../models/sport/equipment/AutoMovieArchetypeGlove";
import { AutoMovieArchetypeGolfClub } from "../../models/sport/equipment/AutoMovieArchetypeGolfClub";
import { AutoMovieArchetypeGolfTee } from "../../models/sport/equipment/AutoMovieArchetypeGolfTee";
import { AutoMovieArchetypeHammerThrow } from "../../models/sport/equipment/AutoMovieArchetypeHammerThrow";
import { AutoMovieArchetypeIceHockeyStick } from "../../models/sport/equipment/AutoMovieArchetypeIceHockeyStick";
import { AutoMovieArchetypeIceSkate } from "../../models/sport/equipment/AutoMovieArchetypeIceSkate";
import { AutoMovieArchetypeJavelin } from "../../models/sport/equipment/AutoMovieArchetypeJavelin";
import { AutoMovieArchetypeKendoDo } from "../../models/sport/equipment/AutoMovieArchetypeKendoDo";
import { AutoMovieArchetypeKendoKote } from "../../models/sport/equipment/AutoMovieArchetypeKendoKote";
import { AutoMovieArchetypeKendoMen } from "../../models/sport/equipment/AutoMovieArchetypeKendoMen";
import { AutoMovieArchetypeKendoTare } from "../../models/sport/equipment/AutoMovieArchetypeKendoTare";
import { AutoMovieArchetypeLacrosseCrosse } from "../../models/sport/equipment/AutoMovieArchetypeLacrosseCrosse";
import { AutoMovieArchetypeLandingMat } from "../../models/sport/equipment/AutoMovieArchetypeLandingMat";
import { AutoMovieArchetypePogoStick } from "../../models/sport/equipment/AutoMovieArchetypePogoStick";
import { AutoMovieArchetypePoloMallet } from "../../models/sport/equipment/AutoMovieArchetypePoloMallet";
import { AutoMovieArchetypeRacket } from "../../models/sport/equipment/AutoMovieArchetypeRacket";
import { AutoMovieArchetypeRelayBaton } from "../../models/sport/equipment/AutoMovieArchetypeRelayBaton";
import { AutoMovieArchetypeRunnerSled } from "../../models/sport/equipment/AutoMovieArchetypeRunnerSled";
import { AutoMovieArchetypeShot } from "../../models/sport/equipment/AutoMovieArchetypeShot";
import { AutoMovieArchetypeSkateboard } from "../../models/sport/equipment/AutoMovieArchetypeSkateboard";
import { AutoMovieArchetypeSki } from "../../models/sport/equipment/AutoMovieArchetypeSki";
import { AutoMovieArchetypeSnowboard } from "../../models/sport/equipment/AutoMovieArchetypeSnowboard";
import { AutoMovieArchetypeSurfboard } from "../../models/sport/equipment/AutoMovieArchetypeSurfboard";
import { AutoMovieArchetypeTransitionRack } from "../../models/sport/equipment/AutoMovieArchetypeTransitionRack";
import { AutoMovieArchetypeTarget } from "../../models/sport/field/AutoMovieArchetypeTarget";
import { prepareArchetype } from "../test/archetypes/prepareArchetype";
import { assertDetailReach } from "../test/archetypes/assertDetailReach";

const ONE_OF_EACH: readonly (readonly [
  name: string, create: (options: AutoMovieArchetypeDetail.IOptions) => IAutoMovieModelDeclaration, part: string, limit: number,
])[] = [
  ["baseball bat", (options) => AutoMovieArchetypeBaseballBat.create({ ...SPORT_INPUTS.baseballBat, model: "s154", ...options }, 1), "knob", 0.001],
  ["cricket bat", (options) => AutoMovieArchetypeCricketBat.create({ ...SPORT_INPUTS.cricketBat, ...options }, 3), "handle", 0.001],
  ["cue", (options) => AutoMovieArchetypeCue.create({ ...options }, 1), "tip", 0.001],
  ["dart", (options) => AutoMovieArchetypeDart.create({ ...options }, 1), "barrel", 0.001],
  ["dartboard", (options) => AutoMovieArchetypeTarget.create({ kind: "dartboard", ...options }, 1), "body", 0.001],
  ["archery target", (options) => AutoMovieArchetypeTarget.create({ kind: "archery", mass: 45, ...options }, 1), "body", 0.001],
  ["discus", (options) => AutoMovieArchetypeDiscus.create({ kind: "men", ...options }, 3), "disc", 0.002],
  ["field hockey stick", (options) => AutoMovieArchetypeFieldHockeyStick.create({ ...SPORT_INPUTS.fieldHockey, ...options }, 3), "handle", 0.002],
  ["fielder's glove", (options) => AutoMovieArchetypeGlove.create({ kind: "fielder", ...SPORT_INPUTS.fielder, ...options }, 1), "glove", 0.001],
  ["driver", (options) => AutoMovieArchetypeGolfClub.create({ ...SPORT_INPUTS.driver, kind: "driver", ...options }, 2), "head", 0.03],
  ["iron", (options) => AutoMovieArchetypeGolfClub.create({ ...SPORT_INPUTS.iron, kind: "iron", ...options }, 2), "head", 0.03],
  ["golf tee", (options) => AutoMovieArchetypeGolfTee.create({ ...SPORT_INPUTS.golfTee, ...options }, 7), "tee", 0.001],
  ["hammer", (options) => AutoMovieArchetypeHammerThrow.create({ ...SPORT_INPUTS.hammerThrow, kind: "men", ...options }, 3), "head", 0.002],
  ["ice hockey stick", (options) => AutoMovieArchetypeIceHockeyStick.create({ ...SPORT_INPUTS.iceHockey, ...options }, 3), "shaft", 0.006],
  ["ice skate", (options) => AutoMovieArchetypeIceSkate.create({ ...SPORT_INPUTS.iceSkate, ...options }, 1), "holder-front", 0.001],
  ["javelin", (options) => AutoMovieArchetypeJavelin.create({ ...SPORT_INPUTS.javelin, kind: "men", ...options }, 2), "cord", 0.001],
  ["kendo breastplate", (options) => AutoMovieArchetypeKendoDo.create({ ...SPORT_INPUTS.do, ...options }), "plate", 0.002],
  ["kendo gauntlet", (options) => AutoMovieArchetypeKendoKote.create({ ...SPORT_INPUTS.kote, ...options }), "cuff", 0.002],
  ["kendo mask", (options) => AutoMovieArchetypeKendoMen.create({ ...SPORT_INPUTS.men, ...options }), "middleBar", 0.001],
  ["kendo apron", (options) => AutoMovieArchetypeKendoTare.create({ ...SPORT_INPUTS.tare, ...options }), "belt", 0.001],
  ["lacrosse stick", (options) => AutoMovieArchetypeLacrosseCrosse.create({ ...SPORT_INPUTS.lacrosse, ...options }, 3), "shaft", 0.004],
  ["landing mat", (options) => AutoMovieArchetypeLandingMat.create({ ...SPORT_INPUTS.landingMat, kind: "highJump", ...options }, 2), "bed", 0.001],
  ["pogo stick", (options) => AutoMovieArchetypePogoStick.create({ ...AutoMovieArchetypePogoStick.REFERENCE, ...options }), "barrel", 0.001],
  ["polo mallet", (options) => AutoMovieArchetypePoloMallet.create({ ...SPORT_INPUTS.poloMallet, ...options }, 3), "head", 0.001],
  ["strung racket", (options) => AutoMovieArchetypeRacket.create({ kind: "tennis", ...SPORT_INPUTS.tennis, ...options }, 7), "head", 0.001],
  ["blade racket", (options) => AutoMovieArchetypeRacket.create({ kind: "tableTennis", ...SPORT_INPUTS.tableTennis, ...options }, 7), "head", 0.001],
  ["cored racket", (options) => AutoMovieArchetypeRacket.create({ kind: "padel", ...SPORT_INPUTS.padel, ...options }, 7), "head", 0.001],
  ["relay baton", (options) => AutoMovieArchetypeRelayBaton.create({ ...SPORT_INPUTS.relayBaton, ...options }, 4), "tube", 0.001],
  ["runner sled", (options) => AutoMovieArchetypeRunnerSled.create({ ...SPORT_INPUTS.runnerSled, model: "flexibleFlyer54", ...options }, 1), "deck", 0.001],
  ["shot", (options) => AutoMovieArchetypeShot.create({ kind: "men", ...options }, 1), "shot", 0.002],
  ["shuttlecock", (options) => AutoMovieArchetypeShuttlecock.create({ ...SPORT_INPUTS.shuttlecock, ...options }, 7), "cork", 0.001],
  ["skateboard deck", (options) => AutoMovieArchetypeSkateboard.create({ ...SPORT_INPUTS.skateboard, model: "8.5x33.5", ...options }, 1), "deck", 0.002],
  ["skateboard truck", (options) => AutoMovieArchetypeSkateboard.create({ ...SPORT_INPUTS.skateboard, model: "8.5x33.5", ...options }, 1), "truck-front", 0.001],
  ["ski", (options) => AutoMovieArchetypeSki.create({ size: "163cm", ...options }, 1), "toe-piece", 0.001],
  ["snowboard", (options) => AutoMovieArchetypeSnowboard.create({ ...SPORT_INPUTS.snowboard, ...options }, 1), "frontBinding", 0.003],
  ["surfboard", (options) => AutoMovieArchetypeSurfboard.create({ ...SPORT_INPUTS.surfboard, fins: "side", ...options }, 1), "fin-left", 0.001],
  ["transition rack", (options) => AutoMovieArchetypeTransitionRack.create({ ...SPORT_INPUTS.transitionRack, ...options }, 1), "bar", 0.001],
];

describe("high detail of the implements of the sports", (): void => {
  for (const [name, create, part, limit] of ONE_OF_EACH)
    test(name, (): void => assertDetailReach(create, part, limit));
});

test("a glove folds each requested web strap beside its named stalls", () => {
  for (const webStraps of [0, 1, 4]) {
    const glove = prepareArchetype(AutoMovieArchetypeGlove.create({
      kind: "fielder", ...SPORT_INPUTS.fielder, webStraps,
      stalls: [{ id: "firstPair", length: "length" }, { id: "secondPair", length: "ringLength" }],
    }, 1));
    const carried = glove.affordance("fold").parts!;
    assert.deepEqual(carried.filter((id) => id.startsWith("web-")).sort(),
      Array.from({ length: webStraps }, (_, i) => `web-${i}`));
    const names = new Set(glove.model.parts.flatMap(({ name, id }) => [name, id]));
    for (const name of ["firstPair", "firstPairTip", "secondPair", "secondPairTip"])
      assert.ok(names.has(name), name);
    assert.ok(glove.affordance("pocket").width! > 0);
  }
});

test("Glove reports the original webStraps count before expanding its members", () => {
  for (const webStraps of [-1, 2.5, 0x1_0000_0000]) {
    const result = archetypeFamilyCompiler.model.compile(
      AutoMovieArchetypeGlove.create({ ...SPORT_INPUTS.fielder, kind: "fielder", webStraps }, 1),
    );
    assert.ok(!result.success);
    assert.ok(result.errors.some(({ kind, segments, value }) =>
      kind === "range" && segments.at(-1) === "webStraps" && value === webStraps), JSON.stringify(result.errors));
  }
});
