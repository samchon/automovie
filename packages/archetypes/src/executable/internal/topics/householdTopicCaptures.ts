import type { AutoMovieCompilerModel } from "@automovie/compiler";

import { bagLuggageCases } from "../../cases/bagLuggageCases";
import { barHospitalityCases } from "../../cases/barHospitalityCases";
import { beverageSingleUseCases } from "../../cases/beverageSingleUseCases";
import { boxFlapsCases } from "../../cases/boxFlapsCases";
import { compactMirrorCases } from "../../cases/compactMirrorCases";
import { deskToolsCases } from "../../cases/deskToolsCases";
import { fryingPanCases } from "../../cases/fryingPanCases";
import { hairCareCases } from "../../cases/hairCareCases";
import { handkerchiefCases } from "../../cases/handkerchiefCases";
import { ironingSetCases } from "../../cases/ironingSetCases";
import { kitchenUtensilCases } from "../../cases/kitchenUtensilCases";
import { makeupItemCases } from "../../cases/makeupItemCases";
import { petBowlCases } from "../../cases/petBowlCases";
import { tissueBoxCases } from "../../cases/tissueBoxCases";
import { vacuumCleanerCases } from "../../cases/vacuumCleanerCases";
import { wateringCanCases } from "../../cases/wateringCanCases";
import type { ArchetypeCaptureSubjectFactory } from "../capture-subjects/ArchetypeCaptureSubjectFactory";
import type { IArchetypeCaptureSubject } from "../capture-subjects/IArchetypeCaptureSubject";
import { atTravelEnd } from "../capture-subjects/atTravelEnd";
import { atTravelEnds } from "../capture-subjects/atTravelEnds";
import { createStillArchetypeCaptureSubject } from "../capture-subjects/createStillArchetypeCaptureSubject";

/** Kitchen, table and cleaning goods, each at rest and with its parts at the ends of their travel. */
export const householdTopicCaptures: Readonly<
  Record<string, ArchetypeCaptureSubjectFactory>
> = {
  "frying-pan": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      rest: fryingPanCases["frying-pan-resting"]!.create(),
      "helper-handle": fryingPanCases["frying-pan-helper-handle"]!.create(),
    }),
  "pet-bowl": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      bowl: petBowlCases["pet-bowl-bowl-resting"]!.create(),
      foodScoop: petBowlCases["pet-bowl-scoop-resting"]!.create(),
      foodBag: petBowlCases["pet-bowl-food-bag"]!.create(),
    }),
  "bag-luggage": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject => {
    const suitcase = bagLuggageCases["bag-luggage-suitcase-fitted"]!.create();
    const tote = bagLuggageCases["bag-luggage-tote-zipped"]!.create();
    return createStillArchetypeCaptureSubject(compiler, {
      suitcase,
      suitcaseInUse: atTravelEnds(suitcase, ["telescope", "wheelSpinLeft", "wheelSpinRight", "zipSlide"]),
      backpack: bagLuggageCases["bag-luggage-backpack-worn"]!.create(),
      tote,
      toteUnzipped: atTravelEnd(tote, "zipSlide"),
    });
  },
  "box-flaps": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject => {
    const carton = boxFlapsCases["box-flaps-shut"]!.create();
    return createStillArchetypeCaptureSubject(compiler, {
      shut: carton,
      open: atTravelEnds(carton, ["flapFront", "flapBack", "flapLeft", "flapRight"]),
      sideHandles: boxFlapsCases["box-flaps-with-side-handles"]!.create(),
    });
  },
  "beverage-single-use": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject => {
    const can = beverageSingleUseCases["beverage-single-use-can-sealed"]!.create();
    return createStillArchetypeCaptureSubject(compiler, {
      takeawayCup: beverageSingleUseCases["beverage-single-use-cup"]!.create(),
      takeawayCupWithStraw: beverageSingleUseCases["beverage-single-use-cup-with-straw"]!.create(),
      beverageCan: can,
      beverageCanOpen: atTravelEnds(can, ["pullTab", "mouthFlap"]),
    });
  },
  "watering-can": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      rest: wateringCanCases["watering-can"]!.create(),
    }),
  "compact-mirror": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject => {
    const compact = compactMirrorCases["compact-mirror-clamshell-resting"]!.create();
    return createStillArchetypeCaptureSubject(compiler, {
      clamshellCompact: compact,
      clamshellCompactOpen: atTravelEnd(compact, "lidHinge"),
      handMirror: compactMirrorCases["compact-mirror-hand-mirror-resting"]!.create(),
    });
  },
  "makeup-item": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject => {
    const compact = makeupItemCases["makeup-item-compact-shut"]!.create();
    return createStillArchetypeCaptureSubject(compiler, {
      compactMirror: compact,
      compactMirrorOpen: atTravelEnd(compact, "lid"),
      makeupBrush: makeupItemCases["makeup-item-brush"]!.create(),
      mascaraTube: makeupItemCases["makeup-item-mascara-tube"]!.create(),
      mascaraWand: makeupItemCases["makeup-item-mascara-wand"]!.create(),
    });
  },
  "kitchen-utensil": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject => {
    const tongs = kitchenUtensilCases["kitchen-utensil-tongs"]!.create();
    return createStillArchetypeCaptureSubject(compiler, {
      peeler: kitchenUtensilCases["kitchen-utensil-peeler"]!.create(),
      grater: kitchenUtensilCases["kitchen-utensil-grater"]!.create(),
      rollingPin: kitchenUtensilCases["kitchen-utensil-rolling-pin"]!.create(),
      spatula: kitchenUtensilCases["kitchen-utensil-spatula"]!.create(),
      whisk: kitchenUtensilCases["kitchen-utensil-whisk"]!.create(),
      tongs,
      tongsClosed: atTravelEnd(tongs, "leftArm"),
    });
  },
  "hair-care": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject => {
    const dryer = hairCareCases["hair-care-dryer-off"]!.create();
    return createStillArchetypeCaptureSubject(compiler, {
      paddle: hairCareCases["hair-care-paddle"]!.create(),
      round: hairCareCases["hair-care-round"]!.create(),
      hairdryer: dryer,
      hairdryerOn: atTravelEnd(dryer, "powerSwitch"),
    });
  },
  "tissue-box": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject => {
    const rectangular = tissueBoxCases["tissue-box-rectangular"]!.create();
    const cube = tissueBoxCases["tissue-box-cube"]!.create();
    return createStillArchetypeCaptureSubject(compiler, {
      rectangular,
      rectangularDrawn: atTravelEnd(rectangular, "tissuePull"),
      cube,
      cubeDrawn: atTravelEnd(cube, "tissuePull"),
    });
  },
  handkerchief: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      folded: handkerchiefCases["handkerchief-folded"]!.create(),
      draped: handkerchiefCases["handkerchief-draped"]!.create(),
    }),
  "ironing-set": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject => {
    const iron = ironingSetCases["ironing-set-iron-resting"]!.create();
    const board = ironingSetCases["ironing-set-board"]!.create();
    return createStillArchetypeCaptureSubject(compiler, {
      clothesIron: iron,
      clothesIronPressed: atTravelEnds(iron, ["steamButton", "dial"]),
      ironingBoard: board,
      ironingBoardFolded: atTravelEnd(board, "boardHeight"),
    });
  },
  "vacuum-cleaner": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject => {
    const vacuum = vacuumCleanerCases["vacuum-cleaner-parked"]!.create();
    return createStillArchetypeCaptureSubject(compiler, {
      rest: vacuum,
      triggerPulled: atTravelEnd(vacuum, "powerTrigger"),
      leaning: atTravelEnds(vacuum, ["neckHinge", "powerTrigger", "wheelSpin"]),
    });
  },
  "desk-tools": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject => {
    const stapler = deskToolsCases["desk-tools-stapler"]!.create();
    const pad = deskToolsCases["desk-tools-ink-pad-shut"]!.create();
    const folder = deskToolsCases["desk-tools-folder-shut"]!.create();
    return createStillArchetypeCaptureSubject(compiler, {
      stapler,
      staplerPressed: atTravelEnd(stapler, "pressTop"),
      rubberStamp: deskToolsCases["desk-tools-stamp"]!.create(),
      inkPad: pad,
      inkPadOpen: atTravelEnd(pad, "lid"),
      fileFolder: folder,
      fileFolderOpen: atTravelEnd(folder, "frontCover"),
    });
  },
  "bar-hospitality": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject => {
    const espresso = barHospitalityCases["bar-hospitality-espresso"]!.create();
    return createStillArchetypeCaptureSubject(compiler, {
      cocktailShaker: barHospitalityCases["bar-hospitality-shaker"]!.create(),
      shakerCap: barHospitalityCases["bar-hospitality-shaker-cap"]!.create(),
      espressoMachine: espresso,
      espressoMachineUnlocked: atTravelEnds(espresso, ["portafilter", "steamWand", "brewButton", "tamperLift"]),
    });
  },
};
