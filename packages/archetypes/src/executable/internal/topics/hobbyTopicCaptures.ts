import type { AutoMovieCompilerModel } from "@automovie/compiler";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeRitualProps } from "../../../models/props/household/AutoMovieArchetypeRitualProps";
import { AutoMovieArchetypeTabletopSocialProps } from "../../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import { AutoMovieArchetypeGardenTool } from "../../../models/props/tool/AutoMovieArchetypeGardenTool";
import { AutoMovieArchetypePackingTools } from "../../../models/props/tool/AutoMovieArchetypePackingTools";
import { AutoMovieArchetypeWoodworkingTool } from "../../../models/props/tool/AutoMovieArchetypeWoodworkingTool";
import { clayWorkpieceCases } from "../../cases/clayWorkpieceCases";
import { instrumentAccessoryCases } from "../../cases/instrumentAccessoryCases";
import { sculptingStandCases } from "../../cases/sculptingStandCases";
import { tabletopSocialPropsCases } from "../../cases/tabletopSocialPropsCases";
import { woodStockCases } from "../../cases/woodStockCases";
import type { ArchetypeCaptureSubjectFactory } from "../capture-subjects/ArchetypeCaptureSubjectFactory";
import type { IArchetypeCaptureSubject } from "../capture-subjects/IArchetypeCaptureSubject";
import { createStillArchetypeCaptureSubject } from "../capture-subjects/createStillArchetypeCaptureSubject";

const PACKING = AutoMovieArchetypePackingTools.REFERENCE;
const WOODWORKING = AutoMovieArchetypeWoodworkingTool.REFERENCE;
const GARDEN = AutoMovieArchetypeGardenTool.REFERENCE;
const RITUAL = AutoMovieArchetypeRitualProps.REFERENCE;
const TABLETOP = AutoMovieArchetypeTabletopSocialProps.REFERENCE;
const boxCutter = (): IAutoMovieModelDeclaration =>
  AutoMovieArchetypePackingTools.create({
    kind: "boxCutter",
    ...PACKING.boxCutter,
  });

const packingTapeDispenser = (): IAutoMovieModelDeclaration =>
  AutoMovieArchetypePackingTools.create({
    kind: "packingTapeDispenser",
    ...PACKING.packingTapeDispenser,
  });

const sandingBlock = (): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeWoodworkingTool.create({
    kind: "sandingBlock",
    ...WOODWORKING.sandingBlock,
  });

const measuringTape = (): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeWoodworkingTool.create({
    kind: "measuringTape",
    ...WOODWORKING.measuringTape,
  });

const chisel = (): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeWoodworkingTool.create({
    kind: "chisel",
    ...WOODWORKING.chisel,
  });

const handTrowel = (): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeGardenTool.create({
    kind: "handTrowel",
    ...GARDEN.handTrowel,
  });

const pruningShears = (): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeGardenTool.create({
    kind: "pruningShears",
    ...GARDEN.pruningShears,
  });

const seedling = (): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeGardenTool.create({
    kind: "seedling",
    ...GARDEN.seedling,
  });

const seedlingPlug = (): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeGardenTool.create({
    kind: "seedlingPlug",
    ...GARDEN.seedlingPlug,
  });

const nurseryPot = (): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeGardenTool.create({
    kind: "nurseryPot",
    ...GARDEN.nurseryPot,
  });

const cardDeck = (): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeTabletopSocialProps.create({
    kind: "cardDeck",
    ...TABLETOP.cardDeck,
  });

const matchbox = (): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeTabletopSocialProps.create({
    kind: "matchbox",
    ...TABLETOP.matchbox,
  });

const matchStick = (): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeTabletopSocialProps.create({
    kind: "matchStick",
    ...TABLETOP.matchStick,
  });

const chessClock = (): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeTabletopSocialProps.create({
    kind: "chessClock",
    ...TABLETOP.chessClock,
  });

/**
 * Craft, garden and leisure goods, each at rest and with every moving part at
 * the far end of its travel.
 */
export const hobbyTopicCaptures: Readonly<
  Record<string, ArchetypeCaptureSubjectFactory>
> = {
  "packing-tools": (
    compiler: AutoMovieCompilerModel,
  ): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      boxCutter: boxCutter(),
      boxCutterExtended: {
        declaration: boxCutter(),
        state: { bladeSlider: [PACKING.boxCutter.sliderTravel] },
      },
      packingTapeDispenser: packingTapeDispenser(),
      packingTapeDispenserTaping: {
        declaration: packingTapeDispenser(),
        state: { roller: [-90] },
      },
    }),
  "woodworking-tools": (
    compiler: AutoMovieCompilerModel,
  ): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      sandingBlock: sandingBlock(),
      measuringTape: measuringTape(),
      measuringTapeExtended: {
        declaration: measuringTape(),
        state: { bladeExtension: [WOODWORKING.measuringTape.travel] },
      },
      measuringTapeLocked: {
        declaration: measuringTape(),
        state: { bladeLock: [WOODWORKING.measuringTape.lockTravel] },
      },
      chisel: chisel(),
    }),
  "wood-stock": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      board: woodStockCases["wood-stock-board"]!.create(),
      sawhorse: woodStockCases["wood-stock-sawhorse"]!.create(),
    }),
  "sculpting-stand": (
    compiler: AutoMovieCompilerModel,
  ): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      rest: sculptingStandCases["sculpting-stand-rest"]!.create(),
    }),
  "instrument-accessories": (
    compiler: AutoMovieCompilerModel,
  ): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      guitarStrap:
        instrumentAccessoryCases["instrument-accessory-guitar-strap"]!.create(),
      saxophoneStrap:
        instrumentAccessoryCases[
          "instrument-accessory-saxophone-strap"
        ]!.create(),
      plectrum:
        instrumentAccessoryCases["instrument-accessory-plectrum"]!.create(),
    }),
  "garden-tools": (
    compiler: AutoMovieCompilerModel,
  ): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      handTrowel: handTrowel(),
      pruningShears: pruningShears(),
      pruningShearsOpen: {
        declaration: pruningShears(),
        state: { pivot: [GARDEN.pruningShears.opening] },
      },
      seedling: seedling(),
      seedlingPlug: seedlingPlug(),
      nurseryPot: nurseryPot(),
    }),
  "clay-workpiece": (
    compiler: AutoMovieCompilerModel,
  ): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      mound: clayWorkpieceCases["clay-workpiece-mound"]!.create(),
      opened: clayWorkpieceCases["clay-workpiece-opened"]!.create(),
      cylinder: clayWorkpieceCases["clay-workpiece-cylinder"]!.create(),
      vessel: clayWorkpieceCases["clay-workpiece-vessel"]!.create(),
    }),
  "ritual-props": (
    compiler: AutoMovieCompilerModel,
  ): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      meditationCushion: AutoMovieArchetypeRitualProps.create({
        kind: "meditationCushion",
        ...RITUAL.meditationCushion,
      }),
      prayerMat: AutoMovieArchetypeRitualProps.create({
        kind: "prayerMat",
        ...RITUAL.prayerMat,
      }),
      incenseStick: AutoMovieArchetypeRitualProps.create({
        kind: "incenseStick",
        ...RITUAL.incenseStick,
      }),
      incenseBurner: AutoMovieArchetypeRitualProps.create({
        kind: "incenseBurner",
        ...RITUAL.incenseBurner,
      }),
    }),
  "tabletop-social-props": (
    compiler: AutoMovieCompilerModel,
  ): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      cardHandFanned:
        tabletopSocialPropsCases["tabletop-social-props-card-hand-fanned"]!.create(),
      singleCard:
        tabletopSocialPropsCases["tabletop-social-props-single-card"]!.create(),
      cardDeck: cardDeck(),
      cardDeckCut: {
        declaration: cardDeck(),
        state: { cut: [TABLETOP.cardDeck.cut] },
      },
      cardDeckFanned: {
        declaration: cardDeck(),
        state: { fanPivot: [TABLETOP.cardDeck.fanAngle] },
      },
      matchbox: matchbox(),
      matchboxDrawn: {
        declaration: matchbox(),
        state: { tray: [TABLETOP.matchbox.trayTravel] },
      },
      matchStick: matchStick(),
      chessClock: chessClock(),
      chessClockPressed: {
        declaration: chessClock(),
        state: { leftButton: [TABLETOP.chessClock.buttonTravel] },
      },
    }),
};
