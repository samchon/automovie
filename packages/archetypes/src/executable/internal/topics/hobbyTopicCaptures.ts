import type { AutoMovieCompilerModel } from "@automovie/compiler";

import { AutoMovieArchetypePackingTools } from "../../../models/props/tool/AutoMovieArchetypePackingTools";
import { AutoMovieArchetypeWoodworkingTool } from "../../../models/props/tool/AutoMovieArchetypeWoodworkingTool";
import type { ArchetypeCaptureSubjectFactory } from "../capture-subjects/ArchetypeCaptureSubjectFactory";
import type { IArchetypeCaptureSubject } from "../capture-subjects/IArchetypeCaptureSubject";
import { createStillArchetypeCaptureSubject } from "../capture-subjects/createStillArchetypeCaptureSubject";

const PACKING = AutoMovieArchetypePackingTools.REFERENCE;
const WOODWORKING = AutoMovieArchetypeWoodworkingTool.REFERENCE;

/** Craft, garden and leisure goods. */
export const hobbyTopicCaptures: Readonly<
  Record<string, ArchetypeCaptureSubjectFactory>
> = {
  "packing-tools": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      boxCutter: AutoMovieArchetypePackingTools.create({ location: { file: "src/executable/internal/topics/hobbyTopicCaptures.ts", line: 18, column: 18 }, kind: "boxCutter", ...PACKING.boxCutter }),
      boxCutterExtended: {
        declaration: AutoMovieArchetypePackingTools.create({ location: { file: "src/executable/internal/topics/hobbyTopicCaptures.ts", line: 20, column: 22 }, kind: "boxCutter", ...PACKING.boxCutter }),
        state: { bladeSlider: [PACKING.boxCutter.sliderTravel] },
      },
      packingTapeDispenser: AutoMovieArchetypePackingTools.create({ location: { file: "src/executable/internal/topics/hobbyTopicCaptures.ts", line: 23, column: 29 }, kind: "packingTapeDispenser", ...PACKING.packingTapeDispenser }),
    }),
  "woodworking-tools": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      sandingBlock: AutoMovieArchetypeWoodworkingTool.create({ location: { file: "src/executable/internal/topics/hobbyTopicCaptures.ts", line: 27, column: 21 }, kind: "sandingBlock", ...WOODWORKING.sandingBlock }),
      measuringTape: AutoMovieArchetypeWoodworkingTool.create({ location: { file: "src/executable/internal/topics/hobbyTopicCaptures.ts", line: 28, column: 22 }, kind: "measuringTape", ...WOODWORKING.measuringTape }),
      measuringTapeExtended: {
        declaration: AutoMovieArchetypeWoodworkingTool.create({ location: { file: "src/executable/internal/topics/hobbyTopicCaptures.ts", line: 30, column: 26 }, kind: "measuringTape", ...WOODWORKING.measuringTape }),
        state: { bladeExtension: [WOODWORKING.measuringTape.travel] },
      },
      measuringTapeLocked: {
        declaration: AutoMovieArchetypeWoodworkingTool.create({ location: { file: "src/executable/internal/topics/hobbyTopicCaptures.ts", line: 34, column: 26 }, kind: "measuringTape", ...WOODWORKING.measuringTape }),
        state: { bladeLock: [WOODWORKING.measuringTape.lockTravel] },
      },
      chisel: AutoMovieArchetypeWoodworkingTool.create({ location: { file: "src/executable/internal/topics/hobbyTopicCaptures.ts", line: 37, column: 14 }, kind: "chisel", ...WOODWORKING.chisel }),
    }),
};
