import type { AutoMovieCompilerModel } from "@automovie/compiler";

import { AutoMovieArchetypePackingTools } from "../../../models/props/tool/AutoMovieArchetypePackingTools";
import type { ArchetypeCaptureSubjectFactory } from "../capture-subjects/ArchetypeCaptureSubjectFactory";
import type { IArchetypeCaptureSubject } from "../capture-subjects/IArchetypeCaptureSubject";
import { createStillArchetypeCaptureSubject } from "../capture-subjects/createStillArchetypeCaptureSubject";

const REF = AutoMovieArchetypePackingTools.REFERENCE;

/** Craft, garden and leisure goods. */
export const hobbyTopicCaptures: Readonly<
  Record<string, ArchetypeCaptureSubjectFactory>
> = {
  "packing-tools": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      boxCutter: AutoMovieArchetypePackingTools.create({ location: { file: "src/executable/internal/topics/hobbyTopicCaptures.ts", line: 16, column: 18 }, kind: "boxCutter", ...REF.boxCutter }),
      boxCutterExtended: {
        declaration: AutoMovieArchetypePackingTools.create({ location: { file: "src/executable/internal/topics/hobbyTopicCaptures.ts", line: 18, column: 22 }, kind: "boxCutter", ...REF.boxCutter }),
        state: { bladeSlider: [REF.boxCutter.sliderTravel] },
      },
      packingTapeDispenser: AutoMovieArchetypePackingTools.create({ location: { file: "src/executable/internal/topics/hobbyTopicCaptures.ts", line: 21, column: 29 }, kind: "packingTapeDispenser", ...REF.packingTapeDispenser }),
    }),
};
