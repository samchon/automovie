import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeCrab } from "../../models/animals/aquatic/AutoMovieArchetypeCrab";
import { AutoMovieArchetypeFish } from "../../models/animals/aquatic/AutoMovieArchetypeFish";
import { AutoMovieArchetypeSquid } from "../../models/animals/aquatic/AutoMovieArchetypeSquid";
import { AutoMovieArchetypeQuadruped } from "../../models/animals/domestic/AutoMovieArchetypeQuadruped";
import { AutoMovieArchetypeEquid } from "../../models/animals/equid/AutoMovieArchetypeEquid";
import { AutoMovieArchetypeFoal } from "../../models/animals/equid/AutoMovieArchetypeFoal";
import { AutoMovieArchetypeBird } from "../../models/animals/wildlife/AutoMovieArchetypeBird";
import { AutoMovieArchetypeFrog } from "../../models/animals/wildlife/AutoMovieArchetypeFrog";
import { AutoMovieArchetypeMyriapod } from "../../models/animals/wildlife/AutoMovieArchetypeMyriapod";
import { AutoMovieArchetypeNematode } from "../../models/animals/wildlife/AutoMovieArchetypeNematode";
import { AutoMovieArchetypeSpider } from "../../models/animals/wildlife/AutoMovieArchetypeSpider";
import { AutoMovieArchetypeWall } from "../../models/architecture/building/AutoMovieArchetypeWall";
import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSeat } from "../../models/furniture/AutoMovieArchetypeSeat";
import { AutoMovieArchetypeTable } from "../../models/furniture/AutoMovieArchetypeTable";
import { AutoMovieArchetypeUprightPiano } from "../../models/music/AutoMovieArchetypeUprightPiano";
import { AutoMovieArchetypeTree } from "../../models/nature/AutoMovieArchetypeTree";
import { AutoMovieArchetypeBox } from "../../models/props/container/AutoMovieArchetypeBox";
import { AutoMovieArchetypeDrinkware } from "../../models/props/container/AutoMovieArchetypeDrinkware";
import { AutoMovieArchetypeFeedingBottle } from "../../models/props/container/AutoMovieArchetypeFeedingBottle";
import { AutoMovieArchetypeHammer } from "../../models/props/tool/AutoMovieArchetypeHammer";
import { AutoMovieArchetypeBicycle } from "../../models/vehicles/land/AutoMovieArchetypeBicycle";
import { AutoMovieArchetypeCanoePaddle } from "../../models/vehicles/water/AutoMovieArchetypeCanoePaddle";
import { AutoMovieArchetypeKayakPaddle } from "../../models/vehicles/water/AutoMovieArchetypeKayakPaddle";
import { AutoMovieArchetypeShield } from "../../models/weapons/AutoMovieArchetypeShield";
import type { IArchetypeCase } from "../cases/IArchetypeCase";
import { BICYCLE_INPUTS } from "../cases/internal/BICYCLE_INPUTS";
import { BLADE_PROP_INPUTS } from "../cases/internal/BLADE_PROP_INPUTS";
import { CHAIN_INPUTS } from "../cases/internal/CHAIN_INPUTS";
import { EQUID_INPUTS } from "../cases/internal/EQUID_INPUTS";
import type { IArchetypeFamily } from "../cases/internal/IArchetypeFamily";
import { INSTRUMENT_INPUTS } from "../cases/internal/INSTRUMENT_INPUTS";
import { QUADRUPED_INPUTS } from "../cases/internal/QUADRUPED_INPUTS";
import { TOOL_INPUTS } from "../cases/internal/TOOL_INPUTS";
import { landCaptureDetails } from "./landCaptureDetails";

interface ISpecimen {
  create: (options: AutoMovieArchetypeDetail.IOptions) => IAutoMovieModelDeclaration;
  state?: IArchetypeCase.IBase["state"];
}

/** Families, or kinds of them, whose high detail draws nothing that the plain form does not show. */
const PLAIN: ReadonlySet<string> = new Set([
  "AccessHardware", "Armour", "Atm", "Bag", "Ball/bowling", "Ball/fieldHockey", "Ball/golf", "Ball/lacrosse", "Ball/pool",
  "Ball/squash", "Ball/tableTennis", "Bar", "Barrel", "Bathtub", "BeerTap", "BeverageSingleUse", "Blanket", "Board", "Bollard",
  "CellFront", "ClayWorkpiece", "Cleaning", "ClinicalMedical/bandageRoll", "Cloth", "CompactMirror", "ComputerMouse",
  "Control", "Cord", "DeskMonitor", "DesktopKeyboard", "DressGlove", "Earbuds", "Elevator", "Escalator", "FaceMask",
  "FingerRing", "FireHydrant", "FloorCushion", "FloorHazardPatch", "Food", "FootballFlag", "Gamepad", "GarmentStorage",
  "Gate", "HairClip/bobbyPin", "HairClip/headband", "HairTie", "Handcuffs", "Handgun", "Handhold",
  "Handkerchief", "Hat", "Hatch", "Headphones", "Holster", "JerseyBarrier", "JewelrySmall/bracelet", "Kerb", "KitchenSink",
  "Ladder", "LampPost", "Laptop", "LiddedCase", "Light/candle", "Light/fireTorch", "Light/lantern", "Light/pendant", "Load",
  "LongGun", "Medal", "Microwave", "Mirror", "MoldedCrate", "MovingWalkway", "Necktie", "OverheadBin", "Paper",
  "PayStation", "PaymentHardware", "PetBowl/foodBag", "Pillow", "PresentationTools", "ProductionGear", "Ramp", "Range",
  "Refrigerator", "ResistanceBand/loop", "ResistanceBand/mini", "RetailCheckout", "RhythmicBall", "RitualProps",
  "SaloonDoor", "Sandbag", "Scarf", "Shower", "SignPost", "Spectacles", "StageAtlatl", "StagePrimingWire", "StageSling",
  "StageSpongeRammer", "StageTrailHandspike", "StageWorm", "Stairs", "Stylus", "Switch", "Tap", "ThrowingCircle/javelin",
  "TissueBox", "Toilet", "Turnstile", "VacuumCleaner", "VaultingPole", "VendingMachine", "Wallet", "Washbasin",
  "WashingMachine", "Watch", "WateringCan", "WeaponLoop", "Window", "WindowCovering",
].map((name) => `AutoMovieArchetype${name}`));

/**
 * Pair the same specimen, seed and pose at both levels of detail. Families
 * without dimension bands need their own inputs. Keep every declaration lazy
 * so that listing the available pictures never builds any of the models.
 */
export function archetypeCaptureDetails(
  families: Readonly<Record<string, IArchetypeFamily>>,
): Readonly<Record<string, ISpecimen>> {
  const paired: Record<string, ISpecimen> = {
    ...landCaptureDetails(families),
    AutoMovieArchetypeCrab: {
      create: (options) => AutoMovieArchetypeCrab.create({
        ...AutoMovieArchetypeCrab.REFERENCE, ...options,
      }, 1),
    },
    AutoMovieArchetypeSquid: {
      create: (options) => AutoMovieArchetypeSquid.create({
        ...AutoMovieArchetypeSquid.REFERENCE, ...options,
      }, 1),
    },
    AutoMovieArchetypeFrog: {
      create: (options) => AutoMovieArchetypeFrog.create({
        ...AutoMovieArchetypeFrog.REFERENCE, ...options,
      }, 1),
    },
    AutoMovieArchetypeMyriapod: {
      create: (options) => AutoMovieArchetypeMyriapod.create({
        ...AutoMovieArchetypeMyriapod.REFERENCE, ...options,
      }, 1),
    },
    AutoMovieArchetypeNematode: {
      create: (options) => AutoMovieArchetypeNematode.create({
        ...AutoMovieArchetypeNematode.REFERENCE, ...options,
      }, 1),
    },
    AutoMovieArchetypeSpider: {
      create: (options) => AutoMovieArchetypeSpider.create({
        ...AutoMovieArchetypeSpider.REFERENCE, ...options,
      }, 1),
    },
    AutoMovieArchetypeEquid: {
      create: (options) => AutoMovieArchetypeEquid.equid("equid", {
        ...EQUID_INPUTS.horse, tack: EQUID_INPUTS.equipment.saddle, ...options,
      }, 17),
    },
    AutoMovieArchetypeFoal: {
      create: (options) => {
        const { age, body, saddleBehind } = AutoMovieArchetypeFoal.REFERENCE;
        return AutoMovieArchetypeFoal.create({ age, body, saddleBehind, ...options }, 11);
      },
    },
    "AutoMovieArchetypeTree-whiteOak-branched": {
      create: (options) => AutoMovieArchetypeTree.create({
        kind: "whiteOak", branches: 2, branchHeight: 2, branchGap: 0.75,
        branchLength: 2, branchDiameter: 0.14, divergence: 137.5,
        seatOut: 0.45, rupture: 57e6, ...options,
      }, 5),
    },
    AutoMovieArchetypeBicycle: {
      create: (options) => AutoMovieArchetypeBicycle.create({ ...BICYCLE_INPUTS, stem: 0.105, ...options }, 5),
    },
    AutoMovieArchetypeUprightPiano: {
      create: (options) => AutoMovieArchetypeUprightPiano.create({ ...INSTRUMENT_INPUTS.uprightPiano, ...options }, 1),
    },
    AutoMovieArchetypeBox: {
      create: (options) => AutoMovieArchetypeBox.create({
        width: 0.62, height: 0.26, depth: 0.3, mass: 0.8,
        flaps: { board: 0.005, minorReach: 0.12 }, ...options,
      }, 5),
    },
    AutoMovieArchetypeHammer: {
      create: (options) => AutoMovieArchetypeHammer.create({ ...TOOL_INPUTS.hammer, ...options }, 3),
    },
    AutoMovieArchetypeCanoePaddle: {
      create: (options) => AutoMovieArchetypeCanoePaddle.create({ gripSetback: 0.24, ...options }, 1),
    },
    "AutoMovieArchetypeKayakPaddle-feathered": {
      create: (options) => AutoMovieArchetypeKayakPaddle.create({ length: 2.4, gripSpacing: 0.54, ...options }, 1),
      state: { feather: [AutoMovieArchetypeKayakPaddle.REFERENCE.featherTurn!] },
    },
    "AutoMovieArchetypeWall-low": {
      create: (options) => AutoMovieArchetypeWall.create({ ...AutoMovieArchetypeWall.REFERENCE.low, kind: "low", ...options }, 11),
    },
    AutoMovieArchetypeFeedingBottle: {
      create: (options) => AutoMovieArchetypeFeedingBottle.create({
        height: 0.18, diameter: 0.06, teatLength: 0.03, teatDiameter: 0.016,
        mass: 0.22, teatMass: 0.012, ...options,
      }, 29),
    },
  };
  for (const [pose, fold, stroke] of [
    ["spread", 0, 0], ["folding", 45, 0], ["folded", 90, 0], ["downstroke", 90, -90],
  ] as const)
    paired[`AutoMovieArchetypeBird-${pose}`] = {
      create: (options) => AutoMovieArchetypeBird.create({ length: 0.3, span: 0.67, ...options }, 13),
      state: { leftWrist: [fold], rightWrist: [fold], leftShoulder: [stroke], rightShoulder: [stroke] },
    };
  for (const [pose, turn] of [["straight", 0], ["turn", 45]] as const)
    paired[`AutoMovieArchetypeFish-${pose}`] = {
      create: (options) => AutoMovieArchetypeFish.create({ ...CHAIN_INPUTS.fish, ...options }, 13),
      state: { segment1: [turn], leftPectoral: [turn], rightPectoral: [-turn] },
    };
  for (const [pose, tilt] of [["raised", -30], ["lowered", 15]] as const)
    paired[`AutoMovieArchetypeEquid-${pose}`] = {
      create: paired.AutoMovieArchetypeEquid!.create,
      state: { head: [tilt, 0, 0] },
    };
  for (const size of ["horse", "pony"] as const)
    for (const [pose, flexion] of [["extended", -20], ["flexed", 20]] as const)
      paired[`AutoMovieArchetypeEquid-${size}-${pose}`] = {
        create: (options) => AutoMovieArchetypeEquid.equid("equid", {
          ...EQUID_INPUTS[size], tack: EQUID_INPUTS.equipment.saddle, ...options,
        }, 17),
        state: {
          leftForePastern: [flexion, 0, 0], rightForePastern: [flexion, 0, 0],
          leftHindPastern: [flexion, 0, 0], rightHindPastern: [flexion, 0, 0],
        },
      };
  for (const [seed, params] of Object.values(QUADRUPED_INPUTS).entries())
    paired[`AutoMovieArchetypeQuadruped-${params.kind}`] = {
      create: (options) => AutoMovieArchetypeQuadruped.create({ ...params, ...options }, seed),
    };
  for (const params of Object.values(BLADE_PROP_INPUTS.shield))
    paired[`AutoMovieArchetypeShield-${params.kind}`] = {
      create: (options) => AutoMovieArchetypeShield.create({ ...params, ...options }, 1),
    };
  for (const params of [
    { kind: "dining", mass: 5, seatWidth: 0.39 },
    { kind: "office", mass: 15, seatWidth: 0.48, recline: 25 },
    { kind: "sofa", places: 3, mass: 20, seatWidth: 0.63 },
    { kind: "stool", mass: 3, seatWidth: 0.32 },
  ] as const)
    paired[`AutoMovieArchetypeSeat-${params.kind}`] = {
      create: (options) => AutoMovieArchetypeSeat.create({ ...params, ...options }, 17),
    };
  for (const params of [
    { kind: "dining", length: 1.1, depth: 0.74, mass: 32 },
    { kind: "counter", length: 2.4, depth: 0.65, mass: 70 },
    { kind: "altar", length: 1.8, depth: 0.83, mass: 145 },
  ] as const)
    paired[`AutoMovieArchetypeTable-${params.kind}`] = {
      create: (options) => AutoMovieArchetypeTable.create({ ...params, ...options }, 21),
    };
  for (const params of [
    { kind: "mug", mass: 0.31, diameter: 0.09 },
    { kind: "wineGlass", mass: 0.19, baseDiameter: 0.07 },
    { kind: "waterBottle", mass: 0.024, diameter: 0.068, fill: 0.5, fullContents: 0.5 },
  ] as const)
    paired[`AutoMovieArchetypeDrinkware-${params.kind}`] = {
      create: (options) => AutoMovieArchetypeDrinkware.create({ ...params, ...options }, 33),
    };
  for (const [name, family] of Object.entries(families))
    if (!PLAIN.has(name) && !PLAIN.has(name.split("/")[0]!))
      paired[name.replace("/", "-")] ??= {
        create: (options) => family.create({ ...options }, 1),
      };
  return paired;
}
