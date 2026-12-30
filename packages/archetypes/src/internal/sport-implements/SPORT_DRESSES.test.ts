import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { SPORT_INPUTS } from "../../executable/cases/internal/SPORT_INPUTS";
import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeShuttlecock as Shuttlecock } from "../../models/sport/ball/AutoMovieArchetypeShuttlecock";
import { AutoMovieArchetypeBaseballBat as BaseballBat } from "../../models/sport/equipment/AutoMovieArchetypeBaseballBat";
import { AutoMovieArchetypeCricketBat as CricketBat } from "../../models/sport/equipment/AutoMovieArchetypeCricketBat";
import { AutoMovieArchetypeCue as Cue } from "../../models/sport/equipment/AutoMovieArchetypeCue";
import { AutoMovieArchetypeDart as Dart } from "../../models/sport/equipment/AutoMovieArchetypeDart";
import { AutoMovieArchetypeDiscus as Discus } from "../../models/sport/equipment/AutoMovieArchetypeDiscus";
import { AutoMovieArchetypeFieldHockeyStick as FieldHockeyStick } from "../../models/sport/equipment/AutoMovieArchetypeFieldHockeyStick";
import { AutoMovieArchetypeGlove as Glove } from "../../models/sport/equipment/AutoMovieArchetypeGlove";
import { AutoMovieArchetypeGolfClub as GolfClub } from "../../models/sport/equipment/AutoMovieArchetypeGolfClub";
import { AutoMovieArchetypeGolfTee as GolfTee } from "../../models/sport/equipment/AutoMovieArchetypeGolfTee";
import { AutoMovieArchetypeHammerThrow as HammerThrow } from "../../models/sport/equipment/AutoMovieArchetypeHammerThrow";
import { AutoMovieArchetypeIceHockeyStick as IceHockeyStick } from "../../models/sport/equipment/AutoMovieArchetypeIceHockeyStick";
import { AutoMovieArchetypeIceSkate as IceSkate } from "../../models/sport/equipment/AutoMovieArchetypeIceSkate";
import { AutoMovieArchetypeJavelin as Javelin } from "../../models/sport/equipment/AutoMovieArchetypeJavelin";
import { AutoMovieArchetypeKendoDo as KendoDo } from "../../models/sport/equipment/AutoMovieArchetypeKendoDo";
import { AutoMovieArchetypeKendoKote as KendoKote } from "../../models/sport/equipment/AutoMovieArchetypeKendoKote";
import { AutoMovieArchetypeKendoMen as KendoMen } from "../../models/sport/equipment/AutoMovieArchetypeKendoMen";
import { AutoMovieArchetypeKendoTare as KendoTare } from "../../models/sport/equipment/AutoMovieArchetypeKendoTare";
import { AutoMovieArchetypeLacrosseCrosse as LacrosseCrosse } from "../../models/sport/equipment/AutoMovieArchetypeLacrosseCrosse";
import { AutoMovieArchetypeLandingMat as LandingMat } from "../../models/sport/equipment/AutoMovieArchetypeLandingMat";
import { AutoMovieArchetypePogoStick as PogoStick } from "../../models/sport/equipment/AutoMovieArchetypePogoStick";
import { AutoMovieArchetypePoloMallet as PoloMallet } from "../../models/sport/equipment/AutoMovieArchetypePoloMallet";
import { AutoMovieArchetypeRacket as Racket } from "../../models/sport/equipment/AutoMovieArchetypeRacket";
import { AutoMovieArchetypeRelayBaton as RelayBaton } from "../../models/sport/equipment/AutoMovieArchetypeRelayBaton";
import { AutoMovieArchetypeRunnerSled as RunnerSled } from "../../models/sport/equipment/AutoMovieArchetypeRunnerSled";
import { AutoMovieArchetypeShot as Shot } from "../../models/sport/equipment/AutoMovieArchetypeShot";
import { AutoMovieArchetypeSkateboard as Skateboard } from "../../models/sport/equipment/AutoMovieArchetypeSkateboard";
import { AutoMovieArchetypeSki as Ski } from "../../models/sport/equipment/AutoMovieArchetypeSki";
import { AutoMovieArchetypeSnowboard as Snowboard } from "../../models/sport/equipment/AutoMovieArchetypeSnowboard";
import { AutoMovieArchetypeSurfboard as Surfboard } from "../../models/sport/equipment/AutoMovieArchetypeSurfboard";
import { AutoMovieArchetypeTransitionRack as TransitionRack } from "../../models/sport/equipment/AutoMovieArchetypeTransitionRack";
import { AutoMovieArchetypeTarget as Target } from "../../models/sport/field/AutoMovieArchetypeTarget";
import { prepareArchetype } from "../test/archetypes/prepareArchetype";
import { assertDetailReach } from "../test/archetypes/assertDetailReach";

const ONE_OF_EACH: readonly (readonly [
  name: string, create: (options: AutoMovieArchetypeDetail.IOptions) => IAutoMovieModelDeclaration, part: string, limit: number,
])[] = [
  ["baseball bat", (options) => BaseballBat.create({ ...SPORT_INPUTS.baseballBat, model: "s154", ...options }, 1), "knob", 0.001],
  ["cricket bat", (options) => CricketBat.create({ ...SPORT_INPUTS.cricketBat, ...options }, 3), "handle", 0.001],
  ["cue", (options) => Cue.create({ ...options }, 1), "tip", 0.001],
  ["dart", (options) => Dart.create({ ...options }, 1), "barrel", 0.001],
  ["dartboard", (options) => Target.create({ kind: "dartboard", ...options }, 1), "body", 0.001],
  ["archery target", (options) => Target.create({ kind: "archery", mass: 45, ...options }, 1), "body", 0.001],
  ["discus", (options) => Discus.create({ kind: "men", ...options }, 3), "disc", 0.002],
  ["field hockey stick", (options) => FieldHockeyStick.create({ ...SPORT_INPUTS.fieldHockey, ...options }, 3), "handle", 0.002],
  ["fielder's glove", (options) => Glove.create({ kind: "fielder", ...SPORT_INPUTS.fielder, ...options }, 1), "glove", 0.001],
  ["driver", (options) => GolfClub.create({ ...SPORT_INPUTS.driver, kind: "driver", ...options }, 2), "head", 0.03],
  ["iron", (options) => GolfClub.create({ ...SPORT_INPUTS.iron, kind: "iron", ...options }, 2), "head", 0.03],
  ["golf tee", (options) => GolfTee.create({ ...SPORT_INPUTS.golfTee, ...options }, 7), "tee", 0.001],
  ["hammer", (options) => HammerThrow.create({ ...SPORT_INPUTS.hammerThrow, kind: "men", ...options }, 3), "head", 0.002],
  ["ice hockey stick", (options) => IceHockeyStick.create({ ...SPORT_INPUTS.iceHockey, ...options }, 3), "shaft", 0.006],
  ["ice skate", (options) => IceSkate.create({ ...SPORT_INPUTS.iceSkate, ...options }, 1), "holder-front", 0.001],
  ["javelin", (options) => Javelin.create({ ...SPORT_INPUTS.javelin, kind: "men", ...options }, 2), "cord", 0.001],
  ["kendo breastplate", (options) => KendoDo.create({ ...SPORT_INPUTS.do, ...options }), "plate", 0.002],
  ["kendo gauntlet", (options) => KendoKote.create({ ...SPORT_INPUTS.kote, ...options }), "cuff", 0.002],
  ["kendo mask", (options) => KendoMen.create({ ...SPORT_INPUTS.men, ...options }), "middleBar", 0.001],
  ["kendo apron", (options) => KendoTare.create({ ...SPORT_INPUTS.tare, ...options }), "belt", 0.001],
  ["lacrosse stick", (options) => LacrosseCrosse.create({ ...SPORT_INPUTS.lacrosse, ...options }, 3), "shaft", 0.004],
  ["landing mat", (options) => LandingMat.create({ ...SPORT_INPUTS.landingMat, kind: "highJump", ...options }, 2), "bed", 0.001],
  ["pogo stick", (options) => PogoStick.create({ ...PogoStick.REFERENCE, ...options }), "barrel", 0.001],
  ["polo mallet", (options) => PoloMallet.create({ ...SPORT_INPUTS.poloMallet, ...options }, 3), "head", 0.001],
  ["strung racket", (options) => Racket.create({ kind: "tennis", ...SPORT_INPUTS.tennis, ...options }, 7), "head", 0.001],
  ["blade racket", (options) => Racket.create({ kind: "tableTennis", ...SPORT_INPUTS.tableTennis, ...options }, 7), "head", 0.001],
  ["cored racket", (options) => Racket.create({ kind: "padel", ...SPORT_INPUTS.padel, ...options }, 7), "head", 0.001],
  ["relay baton", (options) => RelayBaton.create({ ...SPORT_INPUTS.relayBaton, ...options }, 4), "tube", 0.001],
  ["runner sled", (options) => RunnerSled.create({ ...SPORT_INPUTS.runnerSled, model: "flexibleFlyer54", ...options }, 1), "deck", 0.001],
  ["shot", (options) => Shot.create({ kind: "men", ...options }, 1), "shot", 0.002],
  ["shuttlecock", (options) => Shuttlecock.create({ ...SPORT_INPUTS.shuttlecock, ...options }, 7), "cork", 0.001],
  ["skateboard deck", (options) => Skateboard.create({ ...SPORT_INPUTS.skateboard, model: "8.5x33.5", ...options }, 1), "deck", 0.002],
  ["skateboard truck", (options) => Skateboard.create({ ...SPORT_INPUTS.skateboard, model: "8.5x33.5", ...options }, 1), "truck-front", 0.001],
  ["ski", (options) => Ski.create({ size: "163cm", ...options }, 1), "toe-piece", 0.001],
  ["snowboard", (options) => Snowboard.create({ ...SPORT_INPUTS.snowboard, ...options }, 1), "frontBinding", 0.003],
  ["surfboard", (options) => Surfboard.create({ ...SPORT_INPUTS.surfboard, fins: "side", ...options }, 1), "fin-left", 0.001],
  ["transition rack", (options) => TransitionRack.create({ ...SPORT_INPUTS.transitionRack, ...options }, 1), "bar", 0.001],
];

describe("high detail of the implements of the sports", (): void => {
  for (const [name, create, part, limit] of ONE_OF_EACH)
    test(name, (): void => assertDetailReach(create, part, limit));
});

test("a glove folds each requested web strap beside its named stalls", () => {
  for (const webStraps of [0, 1, 4]) {
    const glove = prepareArchetype(Glove.create({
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
    const result = compiler.model.compile(
      Glove.create({ ...SPORT_INPUTS.fielder, kind: "fielder", webStraps }, 1),
    );
    assert.ok(!result.success);
    assert.ok(result.errors.some(({ kind, segments, value }) =>
      kind === "range" && segments.at(-1) === "webStraps" && value === webStraps), JSON.stringify(result.errors));
  }
});
