import type { AutoMovieCompilerModel } from "@automovie/compiler";

import { AutoMovieArchetypeGarmentStorage } from "../../../models/furniture/AutoMovieArchetypeGarmentStorage";
import { AutoMovieArchetypeRetailCheckout } from "../../../models/furniture/AutoMovieArchetypeRetailCheckout";
import type { ArchetypeCaptureSubjectFactory } from "../capture-subjects/ArchetypeCaptureSubjectFactory";
import type { IArchetypeCaptureSubject } from "../capture-subjects/IArchetypeCaptureSubject";
import { createStillArchetypeCaptureSubject } from "../capture-subjects/createStillArchetypeCaptureSubject";

/** Furniture, bedding and room comfort. */
export const furnishingTopicCaptures: Readonly<
  Record<string, ArchetypeCaptureSubjectFactory>
> = {
  "garment-storage": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      clothesHanger: AutoMovieArchetypeGarmentStorage.create({ location: { file: "src/executable/internal/topics/furnishingTopicCaptures.ts", line: 17, column: 22 }, kind: "clothesHanger", ...AutoMovieArchetypeGarmentStorage.REFERENCE.clothesHanger }, 1),
      garmentRack: AutoMovieArchetypeGarmentStorage.create({ location: { file: "src/executable/internal/topics/furnishingTopicCaptures.ts", line: 18, column: 20 }, kind: "garmentRack", ...AutoMovieArchetypeGarmentStorage.REFERENCE.garmentRack }, 1),
    }),
  "retail-checkout": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      barcodeScanner: AutoMovieArchetypeRetailCheckout.create({ location: { file: "src/executable/internal/topics/furnishingTopicCaptures.ts", line: 22, column: 23 }, kind: "barcodeScanner", ...AutoMovieArchetypeRetailCheckout.REFERENCE.barcodeScanner }, 1),
      barcodeScannerTrigger: {
        declaration: AutoMovieArchetypeRetailCheckout.create({ location: { file: "src/executable/internal/topics/furnishingTopicCaptures.ts", line: 24, column: 24 }, kind: "barcodeScanner", ...AutoMovieArchetypeRetailCheckout.REFERENCE.barcodeScanner }, 1),
        state: { trigger: [AutoMovieArchetypeRetailCheckout.REFERENCE.barcodeScanner.triggerTravel] },
      },
      checkoutCounter: AutoMovieArchetypeRetailCheckout.create({ location: { file: "src/executable/internal/topics/furnishingTopicCaptures.ts", line: 27, column: 24 }, kind: "checkoutCounter", ...AutoMovieArchetypeRetailCheckout.REFERENCE.checkoutCounter }, 1),
    }),
};
