import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { test } from "vitest";

import { assertPartColorChange } from "../../../internal/test/parts/assertPartColorChange";
import { AutoMovieArchetypeAccessoryWearable } from "./AutoMovieArchetypeAccessoryWearable";
import { AutoMovieArchetypeBanknote } from "./AutoMovieArchetypeBanknote";
import { AutoMovieArchetypeChessBoard } from "./AutoMovieArchetypeChessBoard";
import { AutoMovieArchetypeChoppingBlock } from "./AutoMovieArchetypeChoppingBlock";
import { AutoMovieArchetypeCigarette } from "./AutoMovieArchetypeCigarette";
import { AutoMovieArchetypeCoin } from "./AutoMovieArchetypeCoin";
import { AutoMovieArchetypeCyclingHelmet } from "./AutoMovieArchetypeCyclingHelmet";
import { AutoMovieArchetypeDie } from "./AutoMovieArchetypeDie";
import { AutoMovieArchetypeDiveMask } from "./AutoMovieArchetypeDiveMask";
import { AutoMovieArchetypeDressGlove } from "./AutoMovieArchetypeDressGlove";
import { AutoMovieArchetypeFingerRing } from "./AutoMovieArchetypeFingerRing";
import { AutoMovieArchetypeFireTorch } from "./AutoMovieArchetypeFireTorch";
import { AutoMovieArchetypeGamingChip } from "./AutoMovieArchetypeGamingChip";
import { AutoMovieArchetypeHairTie } from "./AutoMovieArchetypeHairTie";
import { AutoMovieArchetypeHat } from "./AutoMovieArchetypeHat";
import { AutoMovieArchetypeLaceUpShoe } from "./AutoMovieArchetypeLaceUpShoe";
import { AutoMovieArchetypeLipstick } from "./AutoMovieArchetypeLipstick";
import { AutoMovieArchetypeLure } from "./AutoMovieArchetypeLure";
import { AutoMovieArchetypeMedal } from "./AutoMovieArchetypeMedal";
import { AutoMovieArchetypeNecklace } from "./AutoMovieArchetypeNecklace";
import { AutoMovieArchetypePalette } from "./AutoMovieArchetypePalette";
import { AutoMovieArchetypePen } from "./AutoMovieArchetypePen";
import { AutoMovieArchetypePlayingCard } from "./AutoMovieArchetypePlayingCard";
import { AutoMovieArchetypeScenicParadeBanner } from "./AutoMovieArchetypeScenicParadeBanner";
import { AutoMovieArchetypeScenicStandard } from "./AutoMovieArchetypeScenicStandard";
import { AutoMovieArchetypeScubaSet } from "./AutoMovieArchetypeScubaSet";
import { AutoMovieArchetypeSledgehammer } from "./AutoMovieArchetypeSledgehammer";
import { AutoMovieArchetypeSnorkel } from "./AutoMovieArchetypeSnorkel";
import { AutoMovieArchetypeStageAtlatl } from "./AutoMovieArchetypeStageAtlatl";
import { AutoMovieArchetypeStageBladeProp } from "./AutoMovieArchetypeStageBladeProp";
import { AutoMovieArchetypeStageFittedCarrier } from "./AutoMovieArchetypeStageFittedCarrier";
import { AutoMovieArchetypeStageFootwear } from "./AutoMovieArchetypeStageFootwear";
import { AutoMovieArchetypeStageJacket } from "./AutoMovieArchetypeStageJacket";
import { AutoMovieArchetypeStagePrimingWire } from "./AutoMovieArchetypeStagePrimingWire";
import { AutoMovieArchetypeStageSling } from "./AutoMovieArchetypeStageSling";
import { AutoMovieArchetypeStageSpongeRammer } from "./AutoMovieArchetypeStageSpongeRammer";
import { AutoMovieArchetypeStageTrailHandspike } from "./AutoMovieArchetypeStageTrailHandspike";
import { AutoMovieArchetypeStageWeaponProp } from "./AutoMovieArchetypeStageWeaponProp";
import { AutoMovieArchetypeStageWorm } from "./AutoMovieArchetypeStageWorm";
import { AutoMovieArchetypeSwimFin } from "./AutoMovieArchetypeSwimFin";
import { AutoMovieArchetypeToothbrush } from "./AutoMovieArchetypeToothbrush";
import { AutoMovieArchetypeWallet } from "./AutoMovieArchetypeWallet";

const cases: readonly [string, (color: string) => IAutoMoviePartAssembly][] = [
  ["AccessoryWearable leather", (color) => AutoMovieArchetypeAccessoryWearable.part({ colors: { leather: color } })],
  ["Banknote note", (color) => AutoMovieArchetypeBanknote.part({ colors: { note: color } })],
  ["ChessBoard light", (color) => AutoMovieArchetypeChessBoard.part({ colors: { light: color } })],
  ["ChoppingBlock wood", (color) => AutoMovieArchetypeChoppingBlock.part({ colors: { wood: color } })],
  ["Cigarette paper", (color) => AutoMovieArchetypeCigarette.part({ colors: { paper: color } })],
  ["Coin rim", (color) => AutoMovieArchetypeCoin.part({ colors: { rim: color } })],
  ["CyclingHelmet shell", (color) => AutoMovieArchetypeCyclingHelmet.part({ colors: { shell: color } })],
  ["Die pips", (color) => AutoMovieArchetypeDie.part({ colors: { pips: color } })],
  ["DiveMask lens", (color) => AutoMovieArchetypeDiveMask.part({ colors: { lens: color } })],
  ["DressGlove", (color) => AutoMovieArchetypeDressGlove.part({ color })],
  ["FingerRing band", (color) => AutoMovieArchetypeFingerRing.part({ colors: { band: color } })],
  ["FireTorch shaft", (color) => AutoMovieArchetypeFireTorch.part({ colors: { shaft: color } })],
  ["GamingChip chip", (color) => AutoMovieArchetypeGamingChip.part({ colors: { chip: color } })],
  ["HairTie", (color) => AutoMovieArchetypeHairTie.part({ color })],
  ["Hat hat", (color) => AutoMovieArchetypeHat.part({ colors: { hat: color } })],
  ["LaceUpShoe sole", (color) => AutoMovieArchetypeLaceUpShoe.part({ colors: { sole: color } })],
  ["Lipstick case", (color) => AutoMovieArchetypeLipstick.part({ colors: { case: color } })],
  ["Lure body", (color) => AutoMovieArchetypeLure.part({ colors: { body: color } })],
  ["Medal disc", (color) => AutoMovieArchetypeMedal.part({ colors: { disc: color } })],
  ["Necklace loop", (color) => AutoMovieArchetypeNecklace.part({ colors: { loop: color } })],
  ["Palette", (color) => AutoMovieArchetypePalette.part({ color })],
  ["Pen barrel", (color) => AutoMovieArchetypePen.part({ colors: { barrel: color } })],
  ["PlayingCard back", (color) => AutoMovieArchetypePlayingCard.part({ colors: { back: color } })],
  ["ScenicParadeBanner poles", (color) => AutoMovieArchetypeScenicParadeBanner.part({ colors: { poles: color } })],
  ["ScenicStandard staff", (color) => AutoMovieArchetypeScenicStandard.part({ colors: { staff: color } })],
  ["ScubaSet cylinder", (color) => AutoMovieArchetypeScubaSet.part({ colors: { cylinder: color } })],
  ["Sledgehammer head", (color) => AutoMovieArchetypeSledgehammer.part({ colors: { head: color } })],
  ["Snorkel barrel", (color) => AutoMovieArchetypeSnorkel.part({ colors: { barrel: color } })],
  ["StageAtlatl shaft", (color) => AutoMovieArchetypeStageAtlatl.part({ colors: { shaft: color } })],
  ["StageBladeProp blade", (color) => AutoMovieArchetypeStageBladeProp.part({ colors: { blade: color } })],
  ["StageFittedCarrier base", (color) => AutoMovieArchetypeStageFittedCarrier.part({ colors: { base: color } })],
  ["StageFootwear upper", (color) => AutoMovieArchetypeStageFootwear.part({ colors: { upper: color } })],
  ["StageJacket cloth", (color) => AutoMovieArchetypeStageJacket.part({ colors: { cloth: color } })],
  ["StagePrimingWire wire", (color) => AutoMovieArchetypeStagePrimingWire.part({ colors: { wire: color } })],
  ["StageSling pouch", (color) => AutoMovieArchetypeStageSling.part({ colors: { pouch: color } })],
  ["StageSpongeRammer staff", (color) => AutoMovieArchetypeStageSpongeRammer.part({ colors: { staff: color } })],
  ["StageTrailHandspike lever", (color) => AutoMovieArchetypeStageTrailHandspike.part({ colors: { lever: color } })],
  ["StageWeaponProp head", (color) => AutoMovieArchetypeStageWeaponProp.part({ colors: { head: color } })],
  ["StageWorm staff", (color) => AutoMovieArchetypeStageWorm.part({ colors: { staff: color } })],
  ["SwimFin pocket", (color) => AutoMovieArchetypeSwimFin.part({ colors: { pocket: color } })],
  ["Toothbrush tufts", (color) => AutoMovieArchetypeToothbrush.part({ colors: { tufts: color } })],
  ["Wallet hide", (color) => AutoMovieArchetypeWallet.part({ colors: { hide: color } })],
];

test.each(cases)("%s carries the requested finish on the drawn parts in both detail modes", (_, part) => {
  assertPartColorChange(part);
});
