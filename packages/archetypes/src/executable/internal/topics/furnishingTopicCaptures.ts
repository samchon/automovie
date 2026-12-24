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

const FILE = "src/executable/internal/topics/furnishingTopicCaptures.ts";
const CURTAIN = AutoMovieArchetypeWindowCovering.REFERENCE.curtain;
const BLINDS = AutoMovieArchetypeWindowCovering.REFERENCE.blinds;
const SCANNER = AutoMovieArchetypeRetailCheckout.REFERENCE.barcodeScanner;

const scanner = () =>
  AutoMovieArchetypeRetailCheckout.create({
    location: { file: FILE, line: 19, column: 3 },
    kind: "barcodeScanner",
    ...SCANNER,
  });

const curtain = () =>
  AutoMovieArchetypeWindowCovering.create({
    location: { file: FILE, line: 26, column: 3 },
    kind: "curtain",
    ...CURTAIN,
  });

const blinds = () =>
  AutoMovieArchetypeWindowCovering.create({
    location: { file: FILE, line: 33, column: 3 },
    kind: "blinds",
    ...BLINDS,
  });

const pillow = (kind: AutoMovieArchetypePillow.Kind) =>
  AutoMovieArchetypePillow.create({
    location: { file: FILE, line: 40, column: 3 },
    kind,
    ...AutoMovieArchetypePillow.REFERENCE[kind],
  });

const blanket = (kind: AutoMovieArchetypeBlanket.Kind) =>
  AutoMovieArchetypeBlanket.create({
    location: { file: FILE, line: 47, column: 3 },
    kind,
    ...AutoMovieArchetypeBlanket.REFERENCE[kind],
  });

/** Furniture, bedding and room comfort. */
export const furnishingTopicCaptures: Readonly<
  Record<string, ArchetypeCaptureSubjectFactory>
> = {
  "garment-storage": (
    compiler: AutoMovieCompilerModel,
  ): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      clothesHanger: AutoMovieArchetypeGarmentStorage.create({
        location: { file: FILE, line: 61, column: 22 },
        kind: "clothesHanger",
        ...AutoMovieArchetypeGarmentStorage.REFERENCE.clothesHanger,
      }),
      garmentRack: AutoMovieArchetypeGarmentStorage.create({
        location: { file: FILE, line: 66, column: 20 },
        kind: "garmentRack",
        ...AutoMovieArchetypeGarmentStorage.REFERENCE.garmentRack,
      }),
    }),
  "retail-checkout": (
    compiler: AutoMovieCompilerModel,
  ): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      barcodeScanner: scanner(),
      barcodeScannerTrigger: {
        declaration: scanner(),
        state: { trigger: [SCANNER.triggerTravel] },
      },
      checkoutCounter: AutoMovieArchetypeRetailCheckout.create({
        location: { file: FILE, line: 81, column: 24 },
        kind: "checkoutCounter",
        ...AutoMovieArchetypeRetailCheckout.REFERENCE.checkoutCounter,
      }),
    }),
  "window-covering": (
    compiler: AutoMovieCompilerModel,
  ): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      curtain: curtain(),
      curtainHalf: {
        declaration: curtain(),
        state: { track: [CURTAIN.drawTravel / 2] },
      },
      curtainOpen: {
        declaration: curtain(),
        state: { track: [CURTAIN.drawTravel] },
      },
      curtainPanel: AutoMovieArchetypeWindowCovering.create({
        location: { file: FILE, line: 100, column: 21 },
        kind: "curtainPanel",
        ...AutoMovieArchetypeWindowCovering.REFERENCE.curtainPanel,
      }),
      blinds: blinds(),
      blindsClosed: {
        declaration: blinds(),
        state: { slatTilt: [BLINDS.tiltTravel] },
      },
      blindsClosedBackward: {
        declaration: blinds(),
        state: { slatTilt: [-BLINDS.tiltTravel] },
      },
      blindsHalfRaised: {
        declaration: blinds(),
        state: { cordPull: [0.5] },
      },
      blindsRaised: {
        declaration: blinds(),
        state: (contacts) => ({
          lift: [contacts.find(({ id }) => id === "lift")!.travel!],
        }),
      },
    }),
  pillow: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      bed: pillow("bed"),
      throwCushion: pillow("throwCushion"),
    }),
  "floor-cushion": (
    compiler: AutoMovieCompilerModel,
  ): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      zabuton: AutoMovieArchetypeFloorCushion.create({
        location: { file: FILE, line: 129, column: 16 },
        kind: "zabuton",
        ...AutoMovieArchetypeFloorCushion.REFERENCE.zabuton,
      }),
      pouf: AutoMovieArchetypeFloorCushion.create({
        location: { file: FILE, line: 134, column: 13 },
        kind: "pouf",
        ...AutoMovieArchetypeFloorCushion.REFERENCE.pouf,
      }),
      beanBag: AutoMovieArchetypeFloorCushion.create({
        location: { file: FILE, line: 139, column: 16 },
        kind: "beanBag",
        ...AutoMovieArchetypeFloorCushion.REFERENCE.beanBag,
      }),
    }),
  blanket: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      throw: blanket("throw"),
      duvet: blanket("duvet"),
      quilt: blanket("quilt"),
    }),
};
