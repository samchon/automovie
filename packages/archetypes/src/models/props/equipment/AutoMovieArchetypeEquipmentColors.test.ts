import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { test } from "vitest";

import { assertPartColorChange } from "../../../internal/test/parts/assertPartColorChange";
import { AutoMovieArchetypeAccessoryWearable as AccessoryWearable } from "./AutoMovieArchetypeAccessoryWearable";
import { AutoMovieArchetypeBanknote as Banknote } from "./AutoMovieArchetypeBanknote";
import { AutoMovieArchetypeChessBoard as ChessBoard } from "./AutoMovieArchetypeChessBoard";
import { AutoMovieArchetypeChoppingBlock as ChoppingBlock } from "./AutoMovieArchetypeChoppingBlock";
import { AutoMovieArchetypeCigarette as Cigarette } from "./AutoMovieArchetypeCigarette";
import { AutoMovieArchetypeCoin as Coin } from "./AutoMovieArchetypeCoin";
import { AutoMovieArchetypeCyclingHelmet as CyclingHelmet } from "./AutoMovieArchetypeCyclingHelmet";
import { AutoMovieArchetypeDie as Die } from "./AutoMovieArchetypeDie";
import { AutoMovieArchetypeDiveMask as DiveMask } from "./AutoMovieArchetypeDiveMask";
import { AutoMovieArchetypeDressGlove as DressGlove } from "./AutoMovieArchetypeDressGlove";
import { AutoMovieArchetypeFingerRing as FingerRing } from "./AutoMovieArchetypeFingerRing";
import { AutoMovieArchetypeFireTorch as FireTorch } from "./AutoMovieArchetypeFireTorch";
import { AutoMovieArchetypeGamingChip as GamingChip } from "./AutoMovieArchetypeGamingChip";
import { AutoMovieArchetypeHairTie as HairTie } from "./AutoMovieArchetypeHairTie";
import { AutoMovieArchetypeHat as Hat } from "./AutoMovieArchetypeHat";
import { AutoMovieArchetypeLaceUpShoe as LaceUpShoe } from "./AutoMovieArchetypeLaceUpShoe";
import { AutoMovieArchetypeLipstick as Lipstick } from "./AutoMovieArchetypeLipstick";
import { AutoMovieArchetypeLure as Lure } from "./AutoMovieArchetypeLure";
import { AutoMovieArchetypeMedal as Medal } from "./AutoMovieArchetypeMedal";
import { AutoMovieArchetypeNecklace as Necklace } from "./AutoMovieArchetypeNecklace";
import { AutoMovieArchetypePalette as Palette } from "./AutoMovieArchetypePalette";
import { AutoMovieArchetypePen as Pen } from "./AutoMovieArchetypePen";
import { AutoMovieArchetypePlayingCard as PlayingCard } from "./AutoMovieArchetypePlayingCard";
import { AutoMovieArchetypeScenicParadeBanner as ScenicParadeBanner } from "./AutoMovieArchetypeScenicParadeBanner";
import { AutoMovieArchetypeScenicStandard as ScenicStandard } from "./AutoMovieArchetypeScenicStandard";
import { AutoMovieArchetypeScubaSet as ScubaSet } from "./AutoMovieArchetypeScubaSet";
import { AutoMovieArchetypeSledgehammer as Sledgehammer } from "./AutoMovieArchetypeSledgehammer";
import { AutoMovieArchetypeSnorkel as Snorkel } from "./AutoMovieArchetypeSnorkel";
import { AutoMovieArchetypeStageAtlatl as StageAtlatl } from "./AutoMovieArchetypeStageAtlatl";
import { AutoMovieArchetypeStageBladeProp as StageBladeProp } from "./AutoMovieArchetypeStageBladeProp";
import { AutoMovieArchetypeStageFittedCarrier as StageFittedCarrier } from "./AutoMovieArchetypeStageFittedCarrier";
import { AutoMovieArchetypeStageFootwear as StageFootwear } from "./AutoMovieArchetypeStageFootwear";
import { AutoMovieArchetypeStageJacket as StageJacket } from "./AutoMovieArchetypeStageJacket";
import { AutoMovieArchetypeStagePrimingWire as StagePrimingWire } from "./AutoMovieArchetypeStagePrimingWire";
import { AutoMovieArchetypeStageSling as StageSling } from "./AutoMovieArchetypeStageSling";
import { AutoMovieArchetypeStageSpongeRammer as StageSpongeRammer } from "./AutoMovieArchetypeStageSpongeRammer";
import { AutoMovieArchetypeStageTrailHandspike as StageTrailHandspike } from "./AutoMovieArchetypeStageTrailHandspike";
import { AutoMovieArchetypeStageWeaponProp as StageWeaponProp } from "./AutoMovieArchetypeStageWeaponProp";
import { AutoMovieArchetypeStageWorm as StageWorm } from "./AutoMovieArchetypeStageWorm";
import { AutoMovieArchetypeSwimFin as SwimFin } from "./AutoMovieArchetypeSwimFin";
import { AutoMovieArchetypeToothbrush as Toothbrush } from "./AutoMovieArchetypeToothbrush";
import { AutoMovieArchetypeWallet as Wallet } from "./AutoMovieArchetypeWallet";

const cases: readonly [string, (color: string) => IAutoMoviePartAssembly][] = [
  ["AccessoryWearable leather", (color) => AccessoryWearable.part({ colors: { leather: color } })],
  ["Banknote note", (color) => Banknote.part({ colors: { note: color } })],
  ["ChessBoard light", (color) => ChessBoard.part({ colors: { light: color } })],
  ["ChoppingBlock wood", (color) => ChoppingBlock.part({ colors: { wood: color } })],
  ["Cigarette paper", (color) => Cigarette.part({ colors: { paper: color } })],
  ["Coin rim", (color) => Coin.part({ colors: { rim: color } })],
  ["CyclingHelmet shell", (color) => CyclingHelmet.part({ colors: { shell: color } })],
  ["Die pips", (color) => Die.part({ colors: { pips: color } })],
  ["DiveMask lens", (color) => DiveMask.part({ colors: { lens: color } })],
  ["DressGlove", (color) => DressGlove.part({ color })],
  ["FingerRing band", (color) => FingerRing.part({ colors: { band: color } })],
  ["FireTorch shaft", (color) => FireTorch.part({ colors: { shaft: color } })],
  ["GamingChip chip", (color) => GamingChip.part({ colors: { chip: color } })],
  ["HairTie", (color) => HairTie.part({ color })],
  ["Hat hat", (color) => Hat.part({ colors: { hat: color } })],
  ["LaceUpShoe sole", (color) => LaceUpShoe.part({ colors: { sole: color } })],
  ["Lipstick case", (color) => Lipstick.part({ colors: { case: color } })],
  ["Lure body", (color) => Lure.part({ colors: { body: color } })],
  ["Medal disc", (color) => Medal.part({ colors: { disc: color } })],
  ["Necklace loop", (color) => Necklace.part({ colors: { loop: color } })],
  ["Palette", (color) => Palette.part({ color })],
  ["Pen barrel", (color) => Pen.part({ colors: { barrel: color } })],
  ["PlayingCard back", (color) => PlayingCard.part({ colors: { back: color } })],
  ["ScenicParadeBanner poles", (color) => ScenicParadeBanner.part({ colors: { poles: color } })],
  ["ScenicStandard staff", (color) => ScenicStandard.part({ colors: { staff: color } })],
  ["ScubaSet cylinder", (color) => ScubaSet.part({ colors: { cylinder: color } })],
  ["Sledgehammer head", (color) => Sledgehammer.part({ colors: { head: color } })],
  ["Snorkel barrel", (color) => Snorkel.part({ colors: { barrel: color } })],
  ["StageAtlatl shaft", (color) => StageAtlatl.part({ colors: { shaft: color } })],
  ["StageBladeProp blade", (color) => StageBladeProp.part({ colors: { blade: color } })],
  ["StageFittedCarrier base", (color) => StageFittedCarrier.part({ colors: { base: color } })],
  ["StageFootwear upper", (color) => StageFootwear.part({ colors: { upper: color } })],
  ["StageJacket cloth", (color) => StageJacket.part({ colors: { cloth: color } })],
  ["StagePrimingWire wire", (color) => StagePrimingWire.part({ colors: { wire: color } })],
  ["StageSling pouch", (color) => StageSling.part({ colors: { pouch: color } })],
  ["StageSpongeRammer staff", (color) => StageSpongeRammer.part({ colors: { staff: color } })],
  ["StageTrailHandspike lever", (color) => StageTrailHandspike.part({ colors: { lever: color } })],
  ["StageWeaponProp head", (color) => StageWeaponProp.part({ colors: { head: color } })],
  ["StageWorm staff", (color) => StageWorm.part({ colors: { staff: color } })],
  ["SwimFin pocket", (color) => SwimFin.part({ colors: { pocket: color } })],
  ["Toothbrush tufts", (color) => Toothbrush.part({ colors: { tufts: color } })],
  ["Wallet hide", (color) => Wallet.part({ colors: { hide: color } })],
];

test.each(cases)("%s carries the requested finish on the drawn parts in both detail modes", (_, part) => {
  assertPartColorChange(part);
});
