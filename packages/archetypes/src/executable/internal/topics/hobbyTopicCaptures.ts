import type { AutoMovieCompilerModel } from "@automovie/compiler";

import { AutoMovieArchetypeClayWorkpiece } from "../../../models/props/household/AutoMovieArchetypeClayWorkpiece";
import { AutoMovieArchetypeRitualProps } from "../../../models/props/household/AutoMovieArchetypeRitualProps";
import { AutoMovieArchetypeTabletopSocialProps } from "../../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import { AutoMovieArchetypeGardenTool } from "../../../models/props/tool/AutoMovieArchetypeGardenTool";
import { AutoMovieArchetypePackingTools } from "../../../models/props/tool/AutoMovieArchetypePackingTools";
import { AutoMovieArchetypeWoodworkingTool } from "../../../models/props/tool/AutoMovieArchetypeWoodworkingTool";
import type { ArchetypeCaptureSubjectFactory } from "../capture-subjects/ArchetypeCaptureSubjectFactory";
import type { IArchetypeCaptureSubject } from "../capture-subjects/IArchetypeCaptureSubject";
import { createStillArchetypeCaptureSubject } from "../capture-subjects/createStillArchetypeCaptureSubject";

const PACKING = AutoMovieArchetypePackingTools.REFERENCE;
const WOODWORKING = AutoMovieArchetypeWoodworkingTool.REFERENCE;
const GARDEN = AutoMovieArchetypeGardenTool.REFERENCE;
const CLAY = AutoMovieArchetypeClayWorkpiece.REFERENCE;
const RITUAL = AutoMovieArchetypeRitualProps.REFERENCE;
const TABLETOP = AutoMovieArchetypeTabletopSocialProps.REFERENCE;
const FILE = "src/executable/internal/topics/hobbyTopicCaptures.ts";

/**
 * Craft, garden and leisure goods.
 */
export const hobbyTopicCaptures: Readonly<
  Record<string, ArchetypeCaptureSubjectFactory>
> = {
  "packing-tools": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      boxCutter: AutoMovieArchetypePackingTools.create({ location: { file: FILE, line: 29, column: 18 }, kind: "boxCutter", ...PACKING.boxCutter }),
      boxCutterExtended: {
        declaration: AutoMovieArchetypePackingTools.create({ location: { file: FILE, line: 31, column: 22 }, kind: "boxCutter", ...PACKING.boxCutter }),
        state: { bladeSlider: [PACKING.boxCutter.sliderTravel] },
      },
      packingTapeDispenser: AutoMovieArchetypePackingTools.create({ location: { file: FILE, line: 34, column: 29 }, kind: "packingTapeDispenser", ...PACKING.packingTapeDispenser }),
    }),
  "woodworking-tools": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      sandingBlock: AutoMovieArchetypeWoodworkingTool.create({ location: { file: FILE, line: 38, column: 21 }, kind: "sandingBlock", ...WOODWORKING.sandingBlock }),
      measuringTape: AutoMovieArchetypeWoodworkingTool.create({ location: { file: FILE, line: 39, column: 22 }, kind: "measuringTape", ...WOODWORKING.measuringTape }),
      measuringTapeExtended: {
        declaration: AutoMovieArchetypeWoodworkingTool.create({ location: { file: FILE, line: 41, column: 22 }, kind: "measuringTape", ...WOODWORKING.measuringTape }),
        state: { bladeExtension: [WOODWORKING.measuringTape.travel] },
      },
      measuringTapeLocked: {
        declaration: AutoMovieArchetypeWoodworkingTool.create({ location: { file: FILE, line: 45, column: 22 }, kind: "measuringTape", ...WOODWORKING.measuringTape }),
        state: { bladeLock: [WOODWORKING.measuringTape.lockTravel] },
      },
      chisel: AutoMovieArchetypeWoodworkingTool.create({ location: { file: FILE, line: 48, column: 15 }, kind: "chisel", ...WOODWORKING.chisel }),
    }),
  "garden-tools": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      handTrowel: AutoMovieArchetypeGardenTool.create({ location: { file: FILE, line: 52, column: 19 }, kind: "handTrowel", ...GARDEN.handTrowel }),
      pruningShears: AutoMovieArchetypeGardenTool.create({ location: { file: FILE, line: 53, column: 22 }, kind: "pruningShears", ...GARDEN.pruningShears }),
      pruningShearsOpen: {
        declaration: AutoMovieArchetypeGardenTool.create({ location: { file: FILE, line: 55, column: 22 }, kind: "pruningShears", ...GARDEN.pruningShears }),
        state: { pivot: [GARDEN.pruningShears.opening] },
      },
      seedling: AutoMovieArchetypeGardenTool.create({ location: { file: FILE, line: 58, column: 17 }, kind: "seedling", ...GARDEN.seedling }),
    }),
  "clay-workpiece": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      mound: AutoMovieArchetypeClayWorkpiece.create({ location: { file: FILE, line: 62, column: 14 }, kind: "mound", ...CLAY.mound }),
      vessel: AutoMovieArchetypeClayWorkpiece.create({ location: { file: FILE, line: 63, column: 15 }, kind: "vessel", ...CLAY.vessel }),
    }),
  "ritual-props": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      meditationCushion: AutoMovieArchetypeRitualProps.create({ location: { file: FILE, line: 67, column: 26 }, kind: "meditationCushion", ...RITUAL.meditationCushion }),
      prayerMat: AutoMovieArchetypeRitualProps.create({ location: { file: FILE, line: 68, column: 18 }, kind: "prayerMat", ...RITUAL.prayerMat }),
      incenseStick: AutoMovieArchetypeRitualProps.create({ location: { file: FILE, line: 69, column: 21 }, kind: "incenseStick", ...RITUAL.incenseStick }),
      incenseBurner: AutoMovieArchetypeRitualProps.create({ location: { file: FILE, line: 70, column: 22 }, kind: "incenseBurner", ...RITUAL.incenseBurner }),
    }),
  "tabletop-social-props": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      cardDeck: AutoMovieArchetypeTabletopSocialProps.create({ location: { file: FILE, line: 74, column: 17 }, kind: "cardDeck", ...TABLETOP.cardDeck }),
      cardDeckCut: {
        declaration: AutoMovieArchetypeTabletopSocialProps.create({ location: { file: FILE, line: 76, column: 22 }, kind: "cardDeck", ...TABLETOP.cardDeck }),
        state: { cut: [TABLETOP.cardDeck.cut] },
      },
      matchbox: AutoMovieArchetypeTabletopSocialProps.create({ location: { file: FILE, line: 79, column: 17 }, kind: "matchbox", ...TABLETOP.matchbox }),
      matchboxDrawn: {
        declaration: AutoMovieArchetypeTabletopSocialProps.create({ location: { file: FILE, line: 81, column: 22 }, kind: "matchbox", ...TABLETOP.matchbox }),
        state: { drawer: [TABLETOP.matchbox.trayTravel] },
      },
      chessClock: AutoMovieArchetypeTabletopSocialProps.create({ location: { file: FILE, line: 84, column: 19 }, kind: "chessClock", ...TABLETOP.chessClock }),
      chessClockPressed: {
        declaration: AutoMovieArchetypeTabletopSocialProps.create({ location: { file: FILE, line: 86, column: 22 }, kind: "chessClock", ...TABLETOP.chessClock }),
        state: { leftButton: [TABLETOP.chessClock.buttonTravel] },
      },
    }),
};
