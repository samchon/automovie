import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { describe, test } from "vitest";

import { SPORT_INPUTS } from "../../executable/cases/internal/SPORT_INPUTS";
import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeBasketballHoop } from "../../models/sport/court/AutoMovieArchetypeBasketballHoop";
import { AutoMovieArchetypeBowlingLane } from "../../models/sport/court/AutoMovieArchetypeBowlingLane";
import { AutoMovieArchetypeCueTable } from "../../models/sport/court/AutoMovieArchetypeCueTable";
import { AutoMovieArchetypePadelCourt } from "../../models/sport/court/AutoMovieArchetypePadelCourt";
import { AutoMovieArchetypeSquashCourt } from "../../models/sport/court/AutoMovieArchetypeSquashCourt";
import { AutoMovieArchetypeTableTennisTable } from "../../models/sport/court/AutoMovieArchetypeTableTennisTable";
import { AutoMovieArchetypeTennisNet } from "../../models/sport/court/AutoMovieArchetypeTennisNet";
import { AutoMovieArchetypeVaultingTable } from "../../models/sport/court/AutoMovieArchetypeVaultingTable";
import { AutoMovieArchetypeVolleyballNet } from "../../models/sport/court/AutoMovieArchetypeVolleyballNet";
import { AutoMovieArchetypeHighJump } from "../../models/sport/equipment/AutoMovieArchetypeHighJump";
import { AutoMovieArchetypeCricketWicket } from "../../models/sport/field/AutoMovieArchetypeCricketWicket";
import { AutoMovieArchetypeFieldGoal } from "../../models/sport/field/AutoMovieArchetypeFieldGoal";
import { AutoMovieArchetypeHurdle } from "../../models/sport/field/AutoMovieArchetypeHurdle";
import { AutoMovieArchetypeJumpPit } from "../../models/sport/field/AutoMovieArchetypeJumpPit";
import { AutoMovieArchetypePoolEdge } from "../../models/sport/field/AutoMovieArchetypePoolEdge";
import { AutoMovieArchetypePuttingGreen } from "../../models/sport/field/AutoMovieArchetypePuttingGreen";
import { AutoMovieArchetypeStartingBlock } from "../../models/sport/field/AutoMovieArchetypeStartingBlock";
import { AutoMovieArchetypeStartingGate } from "../../models/sport/field/AutoMovieArchetypeStartingGate";
import { AutoMovieArchetypeThrowingCircle } from "../../models/sport/field/AutoMovieArchetypeThrowingCircle";
import { AutoMovieArchetypeWaterPoloGoal } from "../../models/sport/field/AutoMovieArchetypeWaterPoloGoal";
import { assertDetailReach } from "../test/archetypes/assertDetailReach";

const ONE_OF_EACH: readonly (readonly [
  name: string, create: (options: AutoMovieArchetypeDetail.IOptions) => IAutoMovieModelDeclaration, part: string, limit: number,
])[] = [
  ["basketball hoop", (options) => AutoMovieArchetypeBasketballHoop.create({ ...SPORT_INPUTS.basketballHoop, ...options }, 1), "backboard", 0.001],
  ["bowling lane", (options) => AutoMovieArchetypeBowlingLane.create({ ...SPORT_INPUTS.bowlingLane, ...options }, 3), "leftGutter", 0.001],
  ["cue table", (options) => AutoMovieArchetypeCueTable.create({ ...SPORT_INPUTS.cueTable, ...options }, 3), "rail-foot", 0.001],
  ["cricket wicket", (options) => AutoMovieArchetypeCricketWicket.create({ ...SPORT_INPUTS.cricketWicket, ...options }, 4), "middleStump", 0.001],
  ["round goal", (options) => AutoMovieArchetypeFieldGoal.create({ ...SPORT_INPUTS.footballGoal, kind: "footballGoal", ...options }, 1), "post-left", 0.003],
  ["square goal", (options) => AutoMovieArchetypeFieldGoal.create({ ...SPORT_INPUTS.fieldHockeyGoal, kind: "fieldHockeyGoal", ...options }, 1), "crossbar", 0.001],
  ["high jump", (options) => AutoMovieArchetypeHighJump.create({ ...SPORT_INPUTS.highJump, kind: "highJump", ...options }, 1), "crossbar", 0.001],
  ["hurdle", (options) => AutoMovieArchetypeHurdle.create({ ...SPORT_INPUTS.hurdle, kind: "men110", ...options }, 1), "leftFoot", 0.001],
  ["jump pit", (options) => AutoMovieArchetypeJumpPit.create({ ...SPORT_INPUTS.jumpPit, kind: "longJump", ...options }, 1), "board", 0.001],
  ["padel court", (options) => AutoMovieArchetypePadelCourt.create({ ...SPORT_INPUTS.padelCourt, ...options }, 1), "farRightCornerPost", 0.001],
  ["pool edge", (options) => AutoMovieArchetypePoolEdge.create({
    ...SPORT_INPUTS.poolEdge, platform: true, gripHeight: 0.35, grip: 0.03, handRoom: 0.07, ...options,
  }, 1), "top", 0.01],
  ["putting green", (options) => AutoMovieArchetypePuttingGreen.create({ ...SPORT_INPUTS.puttingGreen, ...options }, 4), "cupBottom", 0.001],
  ["squash court", (options) => AutoMovieArchetypeSquashCourt.create({ ...SPORT_INPUTS.squashCourt, ...options }, 1), "tin", 0.001],
  ["starting block", (options) => AutoMovieArchetypeStartingBlock.create({ ...SPORT_INPUTS.startingBlock, ...options }, 1), "rail", 0.001],
  ["starting gate", (options) => AutoMovieArchetypeStartingGate.create({ ...SPORT_INPUTS.startingGate, stalls: 2, ...options }, 8), "leafLeft0", 0.001],
  ["table tennis table", (options) => AutoMovieArchetypeTableTennisTable.create({ ...SPORT_INPUTS.tableTennisTable, ...options }, 1), "top", 0.001],
  ["tennis net", (options) => AutoMovieArchetypeTennisNet.create({ ...SPORT_INPUTS.tennisNet, ...options }, 1), "post-left", 0.002],
  ["throwing circle", (options) => AutoMovieArchetypeThrowingCircle.create({ ...SPORT_INPUTS.throwingCircle, event: "shot", ...options }, 1), "rim", 0.02],
  ["vaulting table", (options) => AutoMovieArchetypeVaultingTable.create({ ...SPORT_INPUTS.vaultingTable, kind: "women", ...options }, 2), "top", 0.003],
  ["volleyball net", (options) => AutoMovieArchetypeVolleyballNet.create({ ...SPORT_INPUTS.volleyballNet, net: "men", ...options }, 1), "post-left", 0.002],
  ["water polo goal", (options) => AutoMovieArchetypeWaterPoloGoal.create({ ...SPORT_INPUTS.waterPoloGoal, ...options }, 1), "crossbar", 0.001],
];

describe("high detail of the courts, nets, goals and track", (): void => {
  for (const [name, create, part, limit] of ONE_OF_EACH)
    test(name, (): void => assertDetailReach(create, part, limit));
});
