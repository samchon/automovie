import type { AutoMovieCompilerModel } from "@automovie/compiler";

import { AutoMovieArchetypeBag } from "../../../models/props/container/AutoMovieArchetypeBag";
import { AutoMovieArchetypeBeverageSingleUse } from "../../../models/props/container/AutoMovieArchetypeBeverageSingleUse";
import { AutoMovieArchetypeBox } from "../../../models/props/container/AutoMovieArchetypeBox";
import { AutoMovieArchetypeWateringCan } from "../../../models/props/container/AutoMovieArchetypeWateringCan";
import { AutoMovieArchetypeBarHospitality } from "../../../models/props/household/AutoMovieArchetypeBarHospitality";
import { AutoMovieArchetypeCompactMirror } from "../../../models/props/household/AutoMovieArchetypeCompactMirror";
import { AutoMovieArchetypeDeskTools } from "../../../models/props/household/AutoMovieArchetypeDeskTools";
import { AutoMovieArchetypeFryingPan } from "../../../models/props/household/AutoMovieArchetypeFryingPan";
import { AutoMovieArchetypeHairCare } from "../../../models/props/household/AutoMovieArchetypeHairCare";
import { AutoMovieArchetypeHandkerchief } from "../../../models/props/household/AutoMovieArchetypeHandkerchief";
import { AutoMovieArchetypeIroningSet } from "../../../models/props/household/AutoMovieArchetypeIroningSet";
import { AutoMovieArchetypeKitchenUtensil } from "../../../models/props/household/AutoMovieArchetypeKitchenUtensil";
import { AutoMovieArchetypeMakeupItem } from "../../../models/props/household/AutoMovieArchetypeMakeupItem";
import { AutoMovieArchetypePetBowl } from "../../../models/props/household/AutoMovieArchetypePetBowl";
import { AutoMovieArchetypeTissueBox } from "../../../models/props/household/AutoMovieArchetypeTissueBox";
import { AutoMovieArchetypeVacuumCleaner } from "../../../models/props/household/AutoMovieArchetypeVacuumCleaner";
import { CONTAINER_INPUTS } from "../../cases/internal/CONTAINER_INPUTS";
import type { ArchetypeCaptureSubjectFactory } from "../capture-subjects/ArchetypeCaptureSubjectFactory";
import type { IArchetypeCaptureSubject } from "../capture-subjects/IArchetypeCaptureSubject";
import { createStillArchetypeCaptureSubject } from "../capture-subjects/createStillArchetypeCaptureSubject";

const BAG = CONTAINER_INPUTS.bag;
const BAR = AutoMovieArchetypeBarHospitality.REFERENCE;
const CUP = AutoMovieArchetypeBeverageSingleUse.REFERENCE;
const DESK = AutoMovieArchetypeDeskTools.REFERENCE;
const HAIR = AutoMovieArchetypeHairCare.REFERENCE;
const IRON = AutoMovieArchetypeIroningSet.REFERENCE;
const MAKEUP = AutoMovieArchetypeMakeupItem.REFERENCE;
const MIRROR = AutoMovieArchetypeCompactMirror.REFERENCE;
const TISSUE = AutoMovieArchetypeTissueBox.REFERENCE;
const UTENSIL = AutoMovieArchetypeKitchenUtensil.REFERENCE;
const CARTON = { width: 0.43, height: 0.33, depth: 0.36, mass: 0.6 };
const FLAPS = { board: 0.004, minorReach: 0.17 };

/** Kitchen, table and cleaning goods. */
export const householdTopicCaptures: Readonly<
  Record<string, ArchetypeCaptureSubjectFactory>
> = {
  "frying-pan": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      rest: AutoMovieArchetypeFryingPan.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 43, column: 13 }, ...AutoMovieArchetypeFryingPan.REFERENCE }, 1),
      "helper-handle": AutoMovieArchetypeFryingPan.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 44, column: 24 }, ...AutoMovieArchetypeFryingPan.REFERENCE, helperHandle: { length: 0.08, width: 0.11, thickness: 0.01 } }, 1),
    }),
  "pet-bowl": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      bowl: AutoMovieArchetypePetBowl.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 48, column: 13 }, ...AutoMovieArchetypePetBowl.REFERENCE.bowl, kind: "bowl" }, 1),
      foodScoop: AutoMovieArchetypePetBowl.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 49, column: 18 }, ...AutoMovieArchetypePetBowl.REFERENCE.foodScoop, kind: "foodScoop" }, 1),
    }),
  "bag-luggage": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      suitcase: {
        declaration: AutoMovieArchetypeBag.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 54, column: 22 }, ...BAG.suitcase, model: "lufthansa", hoist: true, wheels: { diameter: 0.06, width: 0.04 }, zip: { pullLength: 0.03 } }),
        state: { zipSlide: [0.3] },
      },
      backpack: AutoMovieArchetypeBag.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 57, column: 17 }, ...BAG.backpack, wear: true, zip: { pullLength: 0.03 } }),
    }),
  "box-flaps": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      shut: AutoMovieArchetypeBox.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 61, column: 13 }, ...CARTON, flaps: FLAPS }, 1),
      open: {
        declaration: AutoMovieArchetypeBox.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 63, column: 22 }, ...CARTON, flaps: FLAPS }, 1),
        state: { flapFront: [180], flapBack: [180], flapLeft: [180], flapRight: [180] },
      },
    }),
  "beverage-single-use": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      takeawayCup: AutoMovieArchetypeBeverageSingleUse.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 69, column: 20 }, ...CUP.takeawayCup, kind: "takeawayCup", straw: { length: 0.2, diameter: 0.006 } }, 1),
      beverageCan: {
        declaration: AutoMovieArchetypeBeverageSingleUse.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 71, column: 22 }, ...CUP.beverageCan, kind: "beverageCan" }, 1),
        state: { pullTab: [35] },
      },
    }),
  "watering-can": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      rest: AutoMovieArchetypeWateringCan.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 77, column: 13 }, ...AutoMovieArchetypeWateringCan.REFERENCE }, 1),
    }),
  "compact-mirror": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      clamshellCompact: {
        declaration: AutoMovieArchetypeCompactMirror.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 82, column: 22 }, ...MIRROR.clamshellCompact, kind: "clamshellCompact" }, 1),
        state: { lidHinge: [150] },
      },
      handMirror: AutoMovieArchetypeCompactMirror.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 85, column: 19 }, ...MIRROR.handMirror, kind: "handMirror" }, 1),
    }),
  "makeup-item": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      compactMirror: {
        declaration: AutoMovieArchetypeMakeupItem.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 90, column: 22 }, ...MAKEUP.compactMirror, kind: "compactMirror" }, 1),
        state: { lid: [150] },
      },
      makeupBrush: AutoMovieArchetypeMakeupItem.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 93, column: 20 }, ...MAKEUP.makeupBrush, kind: "makeupBrush" }, 1),
      mascaraWand: AutoMovieArchetypeMakeupItem.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 94, column: 20 }, ...MAKEUP.mascaraWand, kind: "mascaraWand" }, 1),
    }),
  "kitchen-utensil": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      peeler: AutoMovieArchetypeKitchenUtensil.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 98, column: 15 }, ...UTENSIL.peeler, kind: "peeler" }, 1),
      grater: AutoMovieArchetypeKitchenUtensil.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 99, column: 15 }, ...UTENSIL.grater, kind: "grater" }, 1),
      rollingPin: AutoMovieArchetypeKitchenUtensil.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 100, column: 19 }, ...UTENSIL.rollingPin, kind: "rollingPin" }, 1),
      spatula: AutoMovieArchetypeKitchenUtensil.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 101, column: 16 }, ...UTENSIL.spatula, kind: "spatula" }, 1),
      whisk: AutoMovieArchetypeKitchenUtensil.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 102, column: 14 }, ...UTENSIL.whisk, kind: "whisk" }, 1),
      tongs: AutoMovieArchetypeKitchenUtensil.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 103, column: 14 }, ...UTENSIL.tongs, kind: "tongs" }, 1),
    }),
  "hair-care": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      paddle: AutoMovieArchetypeHairCare.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 107, column: 15 }, ...HAIR.hairbrush, kind: "hairbrush" }, 1),
      round: AutoMovieArchetypeHairCare.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 108, column: 14 }, ...HAIR.round, kind: "hairbrush", head: "round" }, 1),
      hairdryer: {
        declaration: AutoMovieArchetypeHairCare.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 110, column: 22 }, ...HAIR.hairdryer, kind: "hairdryer" }, 1),
        state: { powerSwitch: [HAIR.hairdryer.switchTravel] },
      },
    }),
  "tissue-box": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      rectangular: AutoMovieArchetypeTissueBox.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 116, column: 20 }, ...TISSUE.rectangular, kind: "rectangular" }, 1),
      cube: AutoMovieArchetypeTissueBox.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 117, column: 13 }, ...TISSUE.cube, kind: "cube" }, 1),
    }),
  handkerchief: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      folded: AutoMovieArchetypeHandkerchief.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 121, column: 15 }, ...AutoMovieArchetypeHandkerchief.REFERENCE, state: "folded" }, 1),
      draped: AutoMovieArchetypeHandkerchief.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 122, column: 15 }, ...AutoMovieArchetypeHandkerchief.REFERENCE, state: "draped" }, 1),
    }),
  "ironing-set": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      clothesIron: {
        declaration: AutoMovieArchetypeIroningSet.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 127, column: 22 }, ...IRON.clothesIron, kind: "clothesIron" }, 1),
        state: { dial: [270] },
      },
      ironingBoard: AutoMovieArchetypeIroningSet.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 130, column: 21 }, ...IRON.ironingBoard, kind: "ironingBoard" }, 1),
    }),
  "vacuum-cleaner": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      rest: AutoMovieArchetypeVacuumCleaner.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 134, column: 13 }, ...AutoMovieArchetypeVacuumCleaner.REFERENCE }, 1),
      leaning: {
        declaration: AutoMovieArchetypeVacuumCleaner.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 136, column: 22 }, ...AutoMovieArchetypeVacuumCleaner.REFERENCE }, 1),
        state: { neckHinge: [70] },
      },
    }),
  "desk-tools": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      stapler: AutoMovieArchetypeDeskTools.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 142, column: 16 }, ...DESK.stapler, kind: "stapler" }, 1),
      rubberStamp: AutoMovieArchetypeDeskTools.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 143, column: 20 }, ...DESK.rubberStamp, kind: "rubberStamp" }, 1),
      inkPad: {
        declaration: AutoMovieArchetypeDeskTools.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 145, column: 22 }, ...DESK.inkPad, kind: "inkPad" }, 1),
        state: { lid: [120] },
      },
      fileFolder: {
        declaration: AutoMovieArchetypeDeskTools.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 149, column: 22 }, ...DESK.fileFolder, kind: "fileFolder" }, 1),
        state: (contacts) => ({ frontCover: [contacts.find(({ id }) => id === "frontCover")!.travel!] }),
      },
    }),
  "bar-hospitality": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      cocktailShaker: {
        declaration: AutoMovieArchetypeBarHospitality.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 156, column: 22 }, ...BAR.cocktailShaker, kind: "cocktailShaker" }, 1),
        state: (contacts) => ({ cap: [contacts.find(({ id }) => id === "cap")!.travel!] }),
      },
      espressoMachine: {
        declaration: AutoMovieArchetypeBarHospitality.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 160, column: 22 }, ...BAR.espressoMachine, kind: "espressoMachine" }, 1),
        state: { portafilter: [45], steamWand: [60] },
      },
    }),
};
