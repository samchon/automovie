import type { AutoMovieCompilerModel } from "@automovie/compiler";

import { AutoMovieArchetypeWindowCovering } from "../../../models/architecture/interior/AutoMovieArchetypeWindowCovering";
import { AutoMovieArchetypeFloorCushion } from "../../../models/furniture/AutoMovieArchetypeFloorCushion";
import { AutoMovieArchetypeGarmentStorage } from "../../../models/furniture/AutoMovieArchetypeGarmentStorage";
import { AutoMovieArchetypeRetailCheckout } from "../../../models/furniture/AutoMovieArchetypeRetailCheckout";
import { AutoMovieArchetypeBlanket } from "../../../models/props/household/AutoMovieArchetypeBlanket";
import { AutoMovieArchetypePillow } from "../../../models/props/household/AutoMovieArchetypePillow";
import type { ArchetypeCaptureSubjectFactory } from "../capture-subjects/ArchetypeCaptureSubjectFactory";
import type { IArchetypeCaptureSubject } from "../capture-subjects/IArchetypeCaptureSubject";
import { createStillArchetypeCaptureSubject } from "../capture-subjects/createStillArchetypeCaptureSubject";

/** Furniture, bedding and room comfort. */
export const furnishingTopicCaptures: Readonly<
  Record<string, ArchetypeCaptureSubjectFactory>
> = {
  "garment-storage": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      clothesHanger: AutoMovieArchetypeGarmentStorage.create({ location: { file: "src/executable/internal/topics/furnishingTopicCaptures.ts", line: 19, column: 22 }, kind: "clothesHanger", ...AutoMovieArchetypeGarmentStorage.REFERENCE.clothesHanger }, 1),
      garmentRack: AutoMovieArchetypeGarmentStorage.create({ location: { file: "src/executable/internal/topics/furnishingTopicCaptures.ts", line: 20, column: 20 }, kind: "garmentRack", ...AutoMovieArchetypeGarmentStorage.REFERENCE.garmentRack }, 1),
    }),
  "retail-checkout": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      barcodeScanner: AutoMovieArchetypeRetailCheckout.create({ location: { file: "src/executable/internal/topics/furnishingTopicCaptures.ts", line: 24, column: 23 }, kind: "barcodeScanner", ...AutoMovieArchetypeRetailCheckout.REFERENCE.barcodeScanner }, 1),
      barcodeScannerTrigger: {
        declaration: AutoMovieArchetypeRetailCheckout.create({ location: { file: "src/executable/internal/topics/furnishingTopicCaptures.ts", line: 26, column: 22 }, kind: "barcodeScanner", ...AutoMovieArchetypeRetailCheckout.REFERENCE.barcodeScanner }, 1),
        state: { trigger: [AutoMovieArchetypeRetailCheckout.REFERENCE.barcodeScanner.triggerTravel] },
      },
      checkoutCounter: AutoMovieArchetypeRetailCheckout.create({ location: { file: "src/executable/internal/topics/furnishingTopicCaptures.ts", line: 29, column: 24 }, kind: "checkoutCounter", ...AutoMovieArchetypeRetailCheckout.REFERENCE.checkoutCounter }, 1),
    }),
  "window-covering": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      curtain: AutoMovieArchetypeWindowCovering.create({ location: { file: "src/executable/internal/topics/furnishingTopicCaptures.ts", line: 33, column: 16 }, kind: "curtain", ...AutoMovieArchetypeWindowCovering.REFERENCE.curtain }, 1),
      curtainOpen: {
        declaration: AutoMovieArchetypeWindowCovering.create({ location: { file: "src/executable/internal/topics/furnishingTopicCaptures.ts", line: 35, column: 22 }, kind: "curtain", ...AutoMovieArchetypeWindowCovering.REFERENCE.curtain }, 1),
        state: { track: [AutoMovieArchetypeWindowCovering.REFERENCE.curtain.drawTravel] },
      },
      blinds: AutoMovieArchetypeWindowCovering.create({ location: { file: "src/executable/internal/topics/furnishingTopicCaptures.ts", line: 38, column: 15 }, kind: "blinds", ...AutoMovieArchetypeWindowCovering.REFERENCE.blinds }, 1),
      blindsClosed: {
        declaration: AutoMovieArchetypeWindowCovering.create({ location: { file: "src/executable/internal/topics/furnishingTopicCaptures.ts", line: 40, column: 22 }, kind: "blinds", ...AutoMovieArchetypeWindowCovering.REFERENCE.blinds }, 1),
        state: { slatTilt: [AutoMovieArchetypeWindowCovering.REFERENCE.blinds.tiltTravel] },
      },
    }),
  pillow: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      bed: AutoMovieArchetypePillow.create({ location: { file: "src/executable/internal/topics/furnishingTopicCaptures.ts", line: 46, column: 12 }, kind: "bed", ...AutoMovieArchetypePillow.REFERENCE.bed }, 1),
      throwCushion: AutoMovieArchetypePillow.create({ location: { file: "src/executable/internal/topics/furnishingTopicCaptures.ts", line: 47, column: 21 }, kind: "throwCushion", ...AutoMovieArchetypePillow.REFERENCE.throwCushion }, 1),
    }),
  "floor-cushion": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      zabuton: AutoMovieArchetypeFloorCushion.create({ location: { file: "src/executable/internal/topics/furnishingTopicCaptures.ts", line: 51, column: 16 }, kind: "zabuton", ...AutoMovieArchetypeFloorCushion.REFERENCE.zabuton }, 1),
      pouf: AutoMovieArchetypeFloorCushion.create({ location: { file: "src/executable/internal/topics/furnishingTopicCaptures.ts", line: 52, column: 13 }, kind: "pouf", ...AutoMovieArchetypeFloorCushion.REFERENCE.pouf }, 1),
      beanBag: AutoMovieArchetypeFloorCushion.create({ location: { file: "src/executable/internal/topics/furnishingTopicCaptures.ts", line: 53, column: 16 }, kind: "beanBag", ...AutoMovieArchetypeFloorCushion.REFERENCE.beanBag }, 1),
    }),
  blanket: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      throw: AutoMovieArchetypeBlanket.create({ location: { file: "src/executable/internal/topics/furnishingTopicCaptures.ts", line: 57, column: 14 }, kind: "throw", ...AutoMovieArchetypeBlanket.REFERENCE.throw }, 1),
      duvet: AutoMovieArchetypeBlanket.create({ location: { file: "src/executable/internal/topics/furnishingTopicCaptures.ts", line: 58, column: 14 }, kind: "duvet", ...AutoMovieArchetypeBlanket.REFERENCE.duvet }, 1),
      quilt: AutoMovieArchetypeBlanket.create({ location: { file: "src/executable/internal/topics/furnishingTopicCaptures.ts", line: 59, column: 14 }, kind: "quilt", ...AutoMovieArchetypeBlanket.REFERENCE.quilt }, 1),
    }),
};
