import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeBunkBed } from "../../models/furniture/AutoMovieArchetypeBunkBed";
import { AutoMovieArchetypeCrib } from "../../models/furniture/AutoMovieArchetypeCrib";
import { AutoMovieArchetypeGurney } from "../../models/furniture/AutoMovieArchetypeGurney";
import { AutoMovieArchetypeHospitalBed } from "../../models/furniture/AutoMovieArchetypeHospitalBed";
import { AutoMovieArchetypeLoad } from "../../models/furniture/AutoMovieArchetypeLoad";
import { AutoMovieArchetypePlatformBed } from "../../models/furniture/AutoMovieArchetypePlatformBed";
import { AutoMovieArchetypeBeverageSingleUse } from "../../models/props/container/AutoMovieArchetypeBeverageSingleUse";
import { AutoMovieArchetypeDrinkware } from "../../models/props/container/AutoMovieArchetypeDrinkware";
import { AutoMovieArchetypeCameraStand } from "../../models/props/equipment/AutoMovieArchetypeCameraStand";
import { AutoMovieArchetypeCoin } from "../../models/props/equipment/AutoMovieArchetypeCoin";
import { AutoMovieArchetypeBarHospitality } from "../../models/props/household/AutoMovieArchetypeBarHospitality";
import { AutoMovieArchetypeCloth } from "../../models/props/household/AutoMovieArchetypeCloth";
import { AutoMovieArchetypeCompactMirror } from "../../models/props/household/AutoMovieArchetypeCompactMirror";
import { AutoMovieArchetypeDeskTools } from "../../models/props/household/AutoMovieArchetypeDeskTools";
import { AutoMovieArchetypeFryingPan } from "../../models/props/household/AutoMovieArchetypeFryingPan";
import { AutoMovieArchetypeHairCare } from "../../models/props/household/AutoMovieArchetypeHairCare";
import { AutoMovieArchetypeIroningSet } from "../../models/props/household/AutoMovieArchetypeIroningSet";
import { AutoMovieArchetypeTableware } from "../../models/props/household/AutoMovieArchetypeTableware";
import { AutoMovieArchetypeUmbrella } from "../../models/props/household/AutoMovieArchetypeUmbrella";
import { AutoMovieArchetypeVacuumCleaner } from "../../models/props/household/AutoMovieArchetypeVacuumCleaner";
import { AutoMovieArchetypeComputerMouse } from "../../models/props/instrument/AutoMovieArchetypeComputerMouse";
import { AutoMovieArchetypeDeskMonitor } from "../../models/props/instrument/AutoMovieArchetypeDeskMonitor";
import { AutoMovieArchetypeEarbuds } from "../../models/props/instrument/AutoMovieArchetypeEarbuds";
import { AutoMovieArchetypeGamepad } from "../../models/props/instrument/AutoMovieArchetypeGamepad";
import { AutoMovieArchetypePackingTools } from "../../models/props/tool/AutoMovieArchetypePackingTools";
import { ACCESSORY_INPUTS } from "./internal/ACCESSORY_INPUTS";
import { FURNITURE_INPUTS } from "./internal/FURNITURE_INPUTS";
import { LOAD_INPUTS } from "./internal/LOAD_INPUTS";
import { TEXTILE_INPUTS } from "./internal/TEXTILE_INPUTS";

const OWN = "#010203";

/** The author's one color for each name that has a color. */
const all = <Name extends string>(colors: Readonly<Record<Name, string>>): Record<Name, string> =>
  Object.fromEntries(Object.keys(colors).map((name) => [name, OWN])) as Record<Name, string>;

const painted = ({ parts }: IAutoMovieModelDeclaration<string, string>): (string | undefined)[] => [
  ...new Set(parts.map(({ color }) => color)),
];

describe("colors of beds and of what a household holds", () => {
  const made: Readonly<Record<string, IAutoMovieModelDeclaration<string, string>>> = {
    single: AutoMovieArchetypePlatformBed.create({ kind: "single", ...FURNITURE_INPUTS.bed.single, colors: all(AutoMovieArchetypePlatformBed.COLORS) }, 1),
    double: AutoMovieArchetypePlatformBed.create({ kind: "double", ...FURNITURE_INPUTS.bed.double, colors: all(AutoMovieArchetypePlatformBed.COLORS) }, 1),
    hospital: AutoMovieArchetypeHospitalBed.create({ ...FURNITURE_INPUTS.bed.hospital, colors: all(AutoMovieArchetypeHospitalBed.COLORS) }, 1),
    gurney: AutoMovieArchetypeGurney.create({ ...FURNITURE_INPUTS.bed.gurney, colors: all(AutoMovieArchetypeGurney.COLORS) }, 1),
    crib: AutoMovieArchetypeCrib.create({ ...FURNITURE_INPUTS.bed.crib, colors: all(AutoMovieArchetypeCrib.COLORS) }, 1),
    bunk: AutoMovieArchetypeBunkBed.create({ ...FURNITURE_INPUTS.bed.bunk, colors: all(AutoMovieArchetypeBunkBed.COLORS) }, 1),
    raisedBed: AutoMovieArchetypePlatformBed.create({ kind: "single", ...FURNITURE_INPUTS.bed.single, footHeight: 0.1, colors: all(AutoMovieArchetypePlatformBed.COLORS) }, 1),
    crate: AutoMovieArchetypeLoad.create({ ...LOAD_INPUTS.crate, load: 20, color: OWN }, 1),
    sack: AutoMovieArchetypeLoad.create({ ...LOAD_INPUTS.sack, color: OWN }, 1),
    beverageCan: AutoMovieArchetypeBeverageSingleUse.create({ kind: "beverageCan", ...AutoMovieArchetypeBeverageSingleUse.REFERENCE.beverageCan, colors: all(AutoMovieArchetypeBeverageSingleUse.CAN_COLORS) }, 1),
    takeawayCup: AutoMovieArchetypeBeverageSingleUse.create({ kind: "takeawayCup", ...AutoMovieArchetypeBeverageSingleUse.REFERENCE.takeawayCup, straw: { length: 0.2, diameter: 0.006 }, colors: all(AutoMovieArchetypeBeverageSingleUse.COLORS) }, 1),
    takeawayLid: AutoMovieArchetypeBeverageSingleUse.create({ kind: "takeawayLid", ...AutoMovieArchetypeBeverageSingleUse.REFERENCE.takeawayLid, color: OWN }, 1),
    mug: AutoMovieArchetypeDrinkware.create({ kind: "mug", fill: 0.5, colors: { vessel: OWN, drink: OWN } }, 1),
    plate: AutoMovieArchetypeTableware.create({ kind: "plate", color: OWN }, 1),
    tripod: AutoMovieArchetypeCameraStand.create({ kind: "tripod", ...AutoMovieArchetypeCameraStand.REFERENCE.tripod, colors: all(AutoMovieArchetypeCameraStand.COLORS) }, 1),
    ringLightStand: AutoMovieArchetypeCameraStand.create({ kind: "ringLightStand", ...AutoMovieArchetypeCameraStand.REFERENCE.ringLightStand, colors: all(AutoMovieArchetypeCameraStand.COLORS) }, 1),
    towel: AutoMovieArchetypeCloth.create({ ...TEXTILE_INPUTS.cloth.towel, color: OWN }),
    flag: AutoMovieArchetypeCloth.create({ ...TEXTILE_INPUTS.cloth.flag, colors: all(AutoMovieArchetypeCloth.COLORS) }),
    coin: AutoMovieArchetypeCoin.create({ ...AutoMovieArchetypeCoin.REFERENCE, colors: all(AutoMovieArchetypeCoin.COLORS) }, 1),
    cocktailShaker: AutoMovieArchetypeBarHospitality.create({ kind: "cocktailShaker", ...AutoMovieArchetypeBarHospitality.REFERENCE.cocktailShaker, color: OWN }, 1),
    shakerCap: AutoMovieArchetypeBarHospitality.create({ kind: "shakerCap", ...AutoMovieArchetypeBarHospitality.REFERENCE.shakerCap, color: OWN }, 1),
    tamper: AutoMovieArchetypeBarHospitality.create({ kind: "tamper", ...AutoMovieArchetypeBarHospitality.REFERENCE.tamper, colors: all(AutoMovieArchetypeBarHospitality.COLORS.tamper) }, 1),
    espressoMachine: AutoMovieArchetypeBarHospitality.create({ kind: "espressoMachine", ...AutoMovieArchetypeBarHospitality.REFERENCE.espressoMachine, colors: all(AutoMovieArchetypeBarHospitality.COLORS.espressoMachine) }, 1),
    clamshellCompact: AutoMovieArchetypeCompactMirror.create({ kind: "clamshellCompact", ...AutoMovieArchetypeCompactMirror.REFERENCE.clamshellCompact, colors: all(AutoMovieArchetypeCompactMirror.COLORS.clamshellCompact) }, 1),
    handMirror: AutoMovieArchetypeCompactMirror.create({ kind: "handMirror", ...AutoMovieArchetypeCompactMirror.REFERENCE.handMirror, colors: all(AutoMovieArchetypeCompactMirror.COLORS.handMirror) }, 1),
    stapler: AutoMovieArchetypeDeskTools.create({ kind: "stapler", ...AutoMovieArchetypeDeskTools.REFERENCE.stapler, colors: all(AutoMovieArchetypeDeskTools.COLORS.stapler) }, 1),
    rubberStamp: AutoMovieArchetypeDeskTools.create({ kind: "rubberStamp", ...AutoMovieArchetypeDeskTools.REFERENCE.rubberStamp, colors: all(AutoMovieArchetypeDeskTools.COLORS.rubberStamp) }, 1),
    inkPad: AutoMovieArchetypeDeskTools.create({ kind: "inkPad", ...AutoMovieArchetypeDeskTools.REFERENCE.inkPad, colors: all(AutoMovieArchetypeDeskTools.COLORS.inkPad) }, 1),
    fryingPan: AutoMovieArchetypeFryingPan.create({ ...AutoMovieArchetypeFryingPan.REFERENCE, colors: all(AutoMovieArchetypeFryingPan.COLORS) }, 1),
    paddleBrush: AutoMovieArchetypeHairCare.create({ kind: "hairbrush", ...AutoMovieArchetypeHairCare.REFERENCE.hairbrush, colors: all(AutoMovieArchetypeHairCare.COLORS.paddle) }, 1),
    roundBrush: AutoMovieArchetypeHairCare.create({ kind: "hairbrush", ...AutoMovieArchetypeHairCare.REFERENCE.round, colors: all(AutoMovieArchetypeHairCare.COLORS.round) }, 1),
    hairdryer: AutoMovieArchetypeHairCare.create({ kind: "hairdryer", ...AutoMovieArchetypeHairCare.REFERENCE.hairdryer, colors: all(AutoMovieArchetypeHairCare.COLORS.hairdryer) }, 1),
    clothesIron: AutoMovieArchetypeIroningSet.create({ kind: "clothesIron", ...AutoMovieArchetypeIroningSet.REFERENCE.clothesIron, colors: all(AutoMovieArchetypeIroningSet.COLORS.clothesIron) }, 1),
    ironingBoard: AutoMovieArchetypeIroningSet.create({ kind: "ironingBoard", ...AutoMovieArchetypeIroningSet.REFERENCE.ironingBoard, colors: all(AutoMovieArchetypeIroningSet.COLORS.ironingBoard) }, 1),
    openUmbrella: AutoMovieArchetypeUmbrella.create({ open: true, model: "classic", ...ACCESSORY_INPUTS.umbrella, colors: all(AutoMovieArchetypeUmbrella.COLORS) }, 1),
    shutUmbrella: AutoMovieArchetypeUmbrella.create({ open: false, model: "classic", ...ACCESSORY_INPUTS.umbrella, colors: all(AutoMovieArchetypeUmbrella.COLORS) }, 1),
    vacuumCleaner: AutoMovieArchetypeVacuumCleaner.create({ ...AutoMovieArchetypeVacuumCleaner.REFERENCE, colors: all(AutoMovieArchetypeVacuumCleaner.COLORS) }, 1),
    mouse: AutoMovieArchetypeComputerMouse.create({ kind: "mouse", ...AutoMovieArchetypeComputerMouse.REFERENCE.mouse, colors: all(AutoMovieArchetypeComputerMouse.COLORS) }, 1),
    mousepad: AutoMovieArchetypeComputerMouse.create({ kind: "mousepad", ...AutoMovieArchetypeComputerMouse.REFERENCE.mousepad, colors: all(AutoMovieArchetypeComputerMouse.COLORS) }, 1),
    deskMonitor: AutoMovieArchetypeDeskMonitor.create({ kind: "single", ...AutoMovieArchetypeDeskMonitor.REFERENCE.single, colors: all(AutoMovieArchetypeDeskMonitor.COLORS) }, 1),
    dualStand: AutoMovieArchetypeDeskMonitor.create({ kind: "dualStand", ...AutoMovieArchetypeDeskMonitor.REFERENCE.dualStand, colors: all(AutoMovieArchetypeDeskMonitor.COLORS) }, 1),
    earbud: AutoMovieArchetypeEarbuds.create({ kind: "earbud", side: "left", ...AutoMovieArchetypeEarbuds.REFERENCE.earbud, colors: all(AutoMovieArchetypeEarbuds.COLORS.earbud) }, 1),
    chargingCase: AutoMovieArchetypeEarbuds.create({ kind: "chargingCase", ...AutoMovieArchetypeEarbuds.REFERENCE.chargingCase, colors: all(AutoMovieArchetypeEarbuds.COLORS.chargingCase) }, 1),
    gamepad: AutoMovieArchetypeGamepad.create({ ...AutoMovieArchetypeGamepad.REFERENCE, colors: all(AutoMovieArchetypeGamepad.COLORS) }, 1),
    boxCutter: AutoMovieArchetypePackingTools.create({ kind: "boxCutter", ...AutoMovieArchetypePackingTools.REFERENCE.boxCutter, colors: all(AutoMovieArchetypePackingTools.COLORS.boxCutter) }, 1),
    packingTapeDispenser: AutoMovieArchetypePackingTools.create({ kind: "packingTapeDispenser", ...AutoMovieArchetypePackingTools.REFERENCE.packingTapeDispenser, colors: all(AutoMovieArchetypePackingTools.COLORS.packingTapeDispenser) }, 1),
  };
  for (const [name, declaration] of Object.entries(made))
    test(`${name} leaves no part in a color that its author replaced`, () => {
      assert.deepEqual(painted(declaration), [OWN]);
    });
});
