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

const CURTAIN = AutoMovieArchetypeWindowCovering.REFERENCE.curtain;
const BLINDS = AutoMovieArchetypeWindowCovering.REFERENCE.blinds;
const SCANNER = AutoMovieArchetypeRetailCheckout.REFERENCE.barcodeScanner;

const scanner = () =>
  AutoMovieArchetypeRetailCheckout.create({
    kind: "barcodeScanner",
    ...SCANNER,
  });

const curtain = () =>
  AutoMovieArchetypeWindowCovering.create({
    kind: "curtain",
    ...CURTAIN,
  });

const blinds = () =>
  AutoMovieArchetypeWindowCovering.create({
    kind: "blinds",
    ...BLINDS,
  });

const pillow = (kind: AutoMovieArchetypePillow.Kind) =>
  AutoMovieArchetypePillow.create({
    kind,
    ...AutoMovieArchetypePillow.REFERENCE[kind],
  });

const blanket = (kind: AutoMovieArchetypeBlanket.Kind) =>
  AutoMovieArchetypeBlanket.create({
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
        kind: "clothesHanger",
        ...AutoMovieArchetypeGarmentStorage.REFERENCE.clothesHanger,
      }),
      garmentRack: AutoMovieArchetypeGarmentStorage.create({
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
        kind: "zabuton",
        ...AutoMovieArchetypeFloorCushion.REFERENCE.zabuton,
      }),
      pouf: AutoMovieArchetypeFloorCushion.create({
        kind: "pouf",
        ...AutoMovieArchetypeFloorCushion.REFERENCE.pouf,
      }),
      beanBag: AutoMovieArchetypeFloorCushion.create({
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
