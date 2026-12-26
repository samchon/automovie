import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { describe, test } from "vitest";

import { SPORT_INPUTS } from "../../executable/cases/internal/SPORT_INPUTS";
import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeBasketballHoop as BasketballHoop } from "../../models/sport/court/AutoMovieArchetypeBasketballHoop";
import { AutoMovieArchetypeBowlingLane as BowlingLane } from "../../models/sport/court/AutoMovieArchetypeBowlingLane";
import { AutoMovieArchetypeCueTable as CueTable } from "../../models/sport/court/AutoMovieArchetypeCueTable";
import { AutoMovieArchetypePadelCourt as PadelCourt } from "../../models/sport/court/AutoMovieArchetypePadelCourt";
import { AutoMovieArchetypeSquashCourt as SquashCourt } from "../../models/sport/court/AutoMovieArchetypeSquashCourt";
import { AutoMovieArchetypeTableTennisTable as TableTennisTable } from "../../models/sport/court/AutoMovieArchetypeTableTennisTable";
import { AutoMovieArchetypeTennisNet as TennisNet } from "../../models/sport/court/AutoMovieArchetypeTennisNet";
import { AutoMovieArchetypeVaultingTable as VaultingTable } from "../../models/sport/court/AutoMovieArchetypeVaultingTable";
import { AutoMovieArchetypeVolleyballNet as VolleyballNet } from "../../models/sport/court/AutoMovieArchetypeVolleyballNet";
import { AutoMovieArchetypeHighJump as HighJump } from "../../models/sport/equipment/AutoMovieArchetypeHighJump";
import { AutoMovieArchetypeCricketWicket as CricketWicket } from "../../models/sport/field/AutoMovieArchetypeCricketWicket";
import { AutoMovieArchetypeFieldGoal as FieldGoal } from "../../models/sport/field/AutoMovieArchetypeFieldGoal";
import { AutoMovieArchetypeHurdle as Hurdle } from "../../models/sport/field/AutoMovieArchetypeHurdle";
import { AutoMovieArchetypeJumpPit as JumpPit } from "../../models/sport/field/AutoMovieArchetypeJumpPit";
import { AutoMovieArchetypePoolEdge as PoolEdge } from "../../models/sport/field/AutoMovieArchetypePoolEdge";
import { AutoMovieArchetypePuttingGreen as PuttingGreen } from "../../models/sport/field/AutoMovieArchetypePuttingGreen";
import { AutoMovieArchetypeStartingBlock as StartingBlock } from "../../models/sport/field/AutoMovieArchetypeStartingBlock";
import { AutoMovieArchetypeStartingGate as StartingGate } from "../../models/sport/field/AutoMovieArchetypeStartingGate";
import { AutoMovieArchetypeThrowingCircle as ThrowingCircle } from "../../models/sport/field/AutoMovieArchetypeThrowingCircle";
import { AutoMovieArchetypeWaterPoloGoal as WaterPoloGoal } from "../../models/sport/field/AutoMovieArchetypeWaterPoloGoal";
import { assertDetailReach } from "../test/archetypes/assertDetailReach";

const ONE_OF_EACH: readonly (readonly [
  name: string, create: (options: AutoMovieArchetypeDetail.IOptions) => IAutoMovieModelDeclaration, part: string, limit: number,
])[] = [
  ["basketball hoop", (options) => BasketballHoop.create({ ...SPORT_INPUTS.basketballHoop, ...options }, 1), "backboard", 0.001],
  ["bowling lane", (options) => BowlingLane.create({ ...SPORT_INPUTS.bowlingLane, ...options }, 3), "leftGutter", 0.001],
  ["cue table", (options) => CueTable.create({ ...SPORT_INPUTS.cueTable, ...options }, 3), "rail-foot", 0.001],
  ["cricket wicket", (options) => CricketWicket.create({ ...SPORT_INPUTS.cricketWicket, ...options }, 4), "middleStump", 0.001],
  ["round goal", (options) => FieldGoal.create({ ...SPORT_INPUTS.footballGoal, kind: "footballGoal", ...options }, 1), "post-left", 0.003],
  ["square goal", (options) => FieldGoal.create({ ...SPORT_INPUTS.fieldHockeyGoal, kind: "fieldHockeyGoal", ...options }, 1), "crossbar", 0.001],
  ["high jump", (options) => HighJump.create({ ...SPORT_INPUTS.highJump, kind: "highJump", ...options }, 1), "crossbar", 0.001],
  ["hurdle", (options) => Hurdle.create({ ...SPORT_INPUTS.hurdle, kind: "men110", ...options }, 1), "leftFoot", 0.001],
  ["jump pit", (options) => JumpPit.create({ ...SPORT_INPUTS.jumpPit, kind: "longJump", ...options }, 1), "board", 0.001],
  ["padel court", (options) => PadelCourt.create({ ...SPORT_INPUTS.padelCourt, ...options }, 1), "farRightCornerPost", 0.001],
  ["pool edge", (options) => PoolEdge.create({
    ...SPORT_INPUTS.poolEdge, platform: true, gripHeight: 0.35, grip: 0.03, handRoom: 0.07, ...options,
  }, 1), "top", 0.01],
  ["putting green", (options) => PuttingGreen.create({ ...SPORT_INPUTS.puttingGreen, ...options }, 4), "cupBottom", 0.001],
  ["squash court", (options) => SquashCourt.create({ ...SPORT_INPUTS.squashCourt, ...options }, 1), "tin", 0.001],
  ["starting block", (options) => StartingBlock.create({ ...SPORT_INPUTS.startingBlock, ...options }, 1), "rail", 0.001],
  ["starting gate", (options) => StartingGate.create({ ...SPORT_INPUTS.startingGate, stalls: 2, ...options }, 8), "leafLeft0", 0.001],
  ["table tennis table", (options) => TableTennisTable.create({ ...SPORT_INPUTS.tableTennisTable, ...options }, 1), "top", 0.001],
  ["tennis net", (options) => TennisNet.create({ ...SPORT_INPUTS.tennisNet, ...options }, 1), "post-left", 0.002],
  ["throwing circle", (options) => ThrowingCircle.create({ ...SPORT_INPUTS.throwingCircle, event: "shot", ...options }, 1), "rim", 0.02],
  ["vaulting table", (options) => VaultingTable.create({ ...SPORT_INPUTS.vaultingTable, kind: "women", ...options }, 2), "top", 0.003],
  ["volleyball net", (options) => VolleyballNet.create({ ...SPORT_INPUTS.volleyballNet, net: "men", ...options }, 1), "post-left", 0.002],
  ["water polo goal", (options) => WaterPoloGoal.create({ ...SPORT_INPUTS.waterPoloGoal, ...options }, 1), "crossbar", 0.001],
];

describe("high detail of the courts, nets, goals and track", (): void => {
  for (const [name, create, part, limit] of ONE_OF_EACH)
    test(name, (): void => assertDetailReach(create, part, limit));
});
