import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypeBaseballBat } from "./AutoMovieArchetypeBaseballBat";
import { AutoMovieArchetypeCricketBat } from "./AutoMovieArchetypeCricketBat";
import { AutoMovieArchetypeCue } from "./AutoMovieArchetypeCue";
import { AutoMovieArchetypeFieldHockeyStick } from "./AutoMovieArchetypeFieldHockeyStick";
import { AutoMovieArchetypeFootballFlag } from "./AutoMovieArchetypeFootballFlag";
import { AutoMovieArchetypeGlove } from "./AutoMovieArchetypeGlove";
import { AutoMovieArchetypeGolfClub } from "./AutoMovieArchetypeGolfClub";
import { AutoMovieArchetypeHighJump } from "./AutoMovieArchetypeHighJump";
import { AutoMovieArchetypeIceHockeyStick } from "./AutoMovieArchetypeIceHockeyStick";
import { AutoMovieArchetypeIceSkate } from "./AutoMovieArchetypeIceSkate";
import { AutoMovieArchetypeKendoDo } from "./AutoMovieArchetypeKendoDo";
import { AutoMovieArchetypeKendoKote } from "./AutoMovieArchetypeKendoKote";
import { AutoMovieArchetypeKendoMen } from "./AutoMovieArchetypeKendoMen";
import { AutoMovieArchetypeKendoTare } from "./AutoMovieArchetypeKendoTare";
import { AutoMovieArchetypeLacrosseCrosse } from "./AutoMovieArchetypeLacrosseCrosse";
import { AutoMovieArchetypeLandingMat } from "./AutoMovieArchetypeLandingMat";
import { AutoMovieArchetypeLariat } from "./AutoMovieArchetypeLariat";
import { AutoMovieArchetypePogoStick } from "./AutoMovieArchetypePogoStick";
import { AutoMovieArchetypePoloMallet } from "./AutoMovieArchetypePoloMallet";
import { AutoMovieArchetypeRacket } from "./AutoMovieArchetypeRacket";
import { AutoMovieArchetypeRunnerSled } from "./AutoMovieArchetypeRunnerSled";
import { AutoMovieArchetypeSkateboard } from "./AutoMovieArchetypeSkateboard";
import { AutoMovieArchetypeSki } from "./AutoMovieArchetypeSki";
import { AutoMovieArchetypeSnowboard } from "./AutoMovieArchetypeSnowboard";
import { AutoMovieArchetypeSurfboard } from "./AutoMovieArchetypeSurfboard";
import { AutoMovieArchetypeTransitionRack } from "./AutoMovieArchetypeTransitionRack";
import { AutoMovieArchetypeVaultingPole } from "./AutoMovieArchetypeVaultingPole";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

const CASES = [
  ["baseball bat", AutoMovieArchetypeBaseballBat.part()],
  ["cricket bat", AutoMovieArchetypeCricketBat.part()],
  ["cue", AutoMovieArchetypeCue.part()],
  ["field hockey stick", AutoMovieArchetypeFieldHockeyStick.part()],
  ["football flag", AutoMovieArchetypeFootballFlag.part({ lengths: 2 })],
  ["glove", AutoMovieArchetypeGlove.part()],
  ["golf club", AutoMovieArchetypeGolfClub.part()],
  ["high jump", AutoMovieArchetypeHighJump.part({ crossbar: false })],
  ["crossbar", AutoMovieArchetypeHighJump.crossbarPart()],
  ["ice hockey stick", AutoMovieArchetypeIceHockeyStick.part()],
  ["ice skate", AutoMovieArchetypeIceSkate.part()],
  ["kendo do", AutoMovieArchetypeKendoDo.part()],
  ["kendo kote", AutoMovieArchetypeKendoKote.part()],
  ["kendo men", AutoMovieArchetypeKendoMen.part()],
  ["kendo tare", AutoMovieArchetypeKendoTare.part()],
  ["lacrosse crosse", AutoMovieArchetypeLacrosseCrosse.part()],
  ["landing mat", AutoMovieArchetypeLandingMat.part({ kind: "poleVault", frontPads: true })],
  ["lariat", AutoMovieArchetypeLariat.part()],
  ["pogo stick", AutoMovieArchetypePogoStick.part()],
  ["polo mallet", AutoMovieArchetypePoloMallet.part()],
  ["racket", AutoMovieArchetypeRacket.part()],
  ["runner sled", AutoMovieArchetypeRunnerSled.part()],
  ["skateboard", AutoMovieArchetypeSkateboard.part()],
  ["ski", AutoMovieArchetypeSki.part()],
  ["snowboard", AutoMovieArchetypeSnowboard.part()],
  ["surfboard", AutoMovieArchetypeSurfboard.part({ fins: "thruster" })],
  ["transition rack", AutoMovieArchetypeTransitionRack.part()],
  ["vaulting pole", AutoMovieArchetypeVaultingPole.part()],
] as const;

test.each(CASES)("%s template composes a valid part with sites and mass", (_name, part) => {
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null, "bounds present");
  assert.ok((product.sites?.length ?? 0) > 0, "sites present");
});
