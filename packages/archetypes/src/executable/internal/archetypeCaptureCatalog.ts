import { FURNITURE_INPUTS } from "../cases/internal/FURNITURE_INPUTS";
import type { AutoMovieCompilerModel } from "@automovie/compiler";
import { ACCESSORY_INPUTS } from "../cases/internal/ACCESSORY_INPUTS";
import { AIR_INPUTS } from "../cases/internal/AIR_INPUTS";
import { BUILDING_INPUTS } from "../cases/internal/BUILDING_INPUTS";
import { CONTAINER_INPUTS } from "../cases/internal/CONTAINER_INPUTS";
import { FIREARM_SIEGE_INPUTS } from "../cases/internal/FIREARM_SIEGE_INPUTS";
import { GYM_INPUTS } from "../cases/internal/GYM_INPUTS";
import { INSTRUMENT_INPUTS } from "../cases/internal/INSTRUMENT_INPUTS";
import { MICROPHONE_INPUTS } from "../cases/internal/MICROPHONE_INPUTS";
import { LIGHT_INPUTS } from "../cases/internal/LIGHT_INPUTS";
import { LOAD_INPUTS } from "../cases/internal/LOAD_INPUTS";
import { MOBILITY_INPUTS } from "../cases/internal/MOBILITY_INPUTS";
import { WRIST_INPUTS } from "../cases/internal/WRIST_INPUTS";
import { CARE_INPUTS } from "../cases/internal/CARE_INPUTS";
import { STATIONERY_INPUTS } from "../cases/internal/STATIONERY_INPUTS";
import { TEXTILE_INPUTS } from "../cases/internal/TEXTILE_INPUTS";
import { EQUID_INPUTS } from "../cases/internal/EQUID_INPUTS";
import { LONG_TOOL_INPUTS } from "../cases/internal/LONG_TOOL_INPUTS";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { BICYCLE_INPUTS } from "../cases/internal/BICYCLE_INPUTS";
import { CHAIN_INPUTS } from "../cases/internal/CHAIN_INPUTS";
import { CUP_INPUTS } from "../cases/internal/CUP_INPUTS";
import { MUG_INPUTS } from "../cases/internal/MUG_INPUTS";
import { impactBottle } from "../cases/internal/impactBottle";
import { MOTORCYCLE_INPUTS } from "../cases/internal/MOTORCYCLE_INPUTS";
import { SANITARY_INPUTS } from "../cases/internal/SANITARY_INPUTS";
import { SPORT_INPUTS } from "../cases/internal/SPORT_INPUTS";
import { TOOL_INPUTS } from "../cases/internal/TOOL_INPUTS";
import { CART_INPUTS } from "../cases/internal/CART_INPUTS";
import { CART_SPECIMENS } from "../cases/internal/CART_SPECIMENS";
import { WATERCRAFT_INPUTS } from "../cases/internal/WATERCRAFT_INPUTS";
import { AutoMovieGeometryQuaternion, AutoMovieGeometryTransform } from "@automovie/geometry";

import { AutoMovieArchetypeFish } from "../../models/animals/aquatic/AutoMovieArchetypeFish";
import { AutoMovieArchetypeHorse } from "../../models/animals/equine/AutoMovieArchetypeHorse";
import { AutoMovieArchetypeBird } from "../../models/animals/wildlife/AutoMovieArchetypeBird";
import { AutoMovieArchetypeInsect } from "../../models/animals/wildlife/AutoMovieArchetypeInsect";
import { AutoMovieArchetypeSnake } from "../../models/animals/wildlife/AutoMovieArchetypeSnake";
import { AutoMovieArchetypeDoor } from "../../models/architecture/building/AutoMovieArchetypeDoor";
import { AutoMovieArchetypeWindow } from "../../models/architecture/building/AutoMovieArchetypeWindow";
import { AutoMovieArchetypeAppliance } from "../../models/architecture/interior/AutoMovieArchetypeAppliance";
import { AutoMovieArchetypeSanitary } from "../../models/architecture/interior/AutoMovieArchetypeSanitary";
import { AutoMovieArchetypeBarrel } from "../../models/furniture/AutoMovieArchetypeBarrel";
import { AutoMovieArchetypeBed } from "../../models/furniture/AutoMovieArchetypeBed";
import { AutoMovieArchetypeConsole } from "../../models/furniture/AutoMovieArchetypeConsole";
import { AutoMovieArchetypeHighChair } from "../../models/furniture/AutoMovieArchetypeHighChair";
import { AutoMovieArchetypeLectern } from "../../models/furniture/AutoMovieArchetypeLectern";
import { AutoMovieArchetypeLoad } from "../../models/furniture/AutoMovieArchetypeLoad";
import { AutoMovieArchetypeSafe } from "../../models/furniture/AutoMovieArchetypeSafe";
import { AutoMovieArchetypeSeat } from "../../models/furniture/AutoMovieArchetypeSeat";
import { AutoMovieArchetypeShowcase } from "../../models/furniture/AutoMovieArchetypeShowcase";
import { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";
import { AutoMovieArchetypeTable } from "../../models/furniture/AutoMovieArchetypeTable";
import { AutoMovieArchetypeBalanceBeam } from "../../models/gym/AutoMovieArchetypeBalanceBeam";
import { AutoMovieArchetypeBoxingGlove } from "../../models/gym/AutoMovieArchetypeBoxingGlove";
import { AutoMovieArchetypeHeavyBag } from "../../models/gym/AutoMovieArchetypeHeavyBag";
import { AutoMovieArchetypeRhythmicBall } from "../../models/gym/AutoMovieArchetypeRhythmicBall";
import { AutoMovieArchetypeStillRings } from "../../models/gym/AutoMovieArchetypeStillRings";
import { AutoMovieArchetypeUnevenBars } from "../../models/gym/AutoMovieArchetypeUnevenBars";
import { AutoMovieArchetypeWoodenDummy } from "../../models/gym/AutoMovieArchetypeWoodenDummy";
import { AutoMovieArchetypeInstrument } from "../../models/music/AutoMovieArchetypeInstrument";
import { AutoMovieArchetypeMicrophone } from "../../models/music/AutoMovieArchetypeMicrophone";
import { AutoMovieArchetypeFireRing } from "../../models/nature/AutoMovieArchetypeFireRing";
import { AutoMovieArchetypeFlower } from "../../models/nature/AutoMovieArchetypeFlower";
import { AutoMovieArchetypeGrass } from "../../models/nature/AutoMovieArchetypeGrass";
import { AutoMovieArchetypeRock } from "../../models/nature/AutoMovieArchetypeRock";
import { AutoMovieArchetypeShrub } from "../../models/nature/AutoMovieArchetypeShrub";
import { AutoMovieArchetypeTent } from "../../models/nature/AutoMovieArchetypeTent";
import { AutoMovieArchetypeTree } from "../../models/nature/AutoMovieArchetypeTree";
import { AutoMovieArchetypeBag } from "../../models/props/container/AutoMovieArchetypeBag";
import { AutoMovieArchetypeBox } from "../../models/props/container/AutoMovieArchetypeBox";
import { AutoMovieArchetypeDrinkware } from "../../models/props/container/AutoMovieArchetypeDrinkware";
import { AutoMovieArchetypeVessel } from "../../models/props/container/AutoMovieArchetypeVessel";
import { AutoMovieArchetypeCareItem } from "../../models/props/equipment/AutoMovieArchetypeCareItem";
import { AutoMovieArchetypeCord } from "../../models/props/equipment/AutoMovieArchetypeCord";
import { AutoMovieArchetypeHandcuffs } from "../../models/props/equipment/AutoMovieArchetypeHandcuffs";
import { AutoMovieArchetypeMobilityAid } from "../../models/props/equipment/AutoMovieArchetypeMobilityAid";
import { AutoMovieArchetypeSmoking } from "../../models/props/equipment/AutoMovieArchetypeSmoking";
import { AutoMovieArchetypeStationery } from "../../models/props/equipment/AutoMovieArchetypeStationery";
import { AutoMovieArchetypeCloth } from "../../models/props/household/AutoMovieArchetypeCloth";
import { AutoMovieArchetypeFood } from "../../models/props/household/AutoMovieArchetypeFood";
import { AutoMovieArchetypeLight } from "../../models/props/household/AutoMovieArchetypeLight";
import { AutoMovieArchetypeTableware } from "../../models/props/household/AutoMovieArchetypeTableware";
import { AutoMovieArchetypeUmbrella } from "../../models/props/household/AutoMovieArchetypeUmbrella";
import { AutoMovieArchetypeDevice } from "../../models/props/instrument/AutoMovieArchetypeDevice";
import { AutoMovieArchetypeLongTool } from "../../models/props/tool/AutoMovieArchetypeLongTool";
import { AutoMovieArchetypeTool } from "../../models/props/tool/AutoMovieArchetypeTool";
import { AutoMovieArchetypeCueTable } from "../../models/sport/court/AutoMovieArchetypeCueTable";
import { AutoMovieArchetypeCue } from "../../models/sport/equipment/AutoMovieArchetypeCue";
import { AutoMovieArchetypeHighJump } from "../../models/sport/equipment/AutoMovieArchetypeHighJump";
import { AutoMovieArchetypeSkateboard } from "../../models/sport/equipment/AutoMovieArchetypeSkateboard";
import { AutoMovieArchetypeSki } from "../../models/sport/equipment/AutoMovieArchetypeSki";
import { AutoMovieArchetypeCricketBat } from "../../models/sport/equipment/AutoMovieArchetypeCricketBat";
import { AutoMovieArchetypeFieldHockeyStick } from "../../models/sport/equipment/AutoMovieArchetypeFieldHockeyStick";
import { AutoMovieArchetypeIceHockeyStick } from "../../models/sport/equipment/AutoMovieArchetypeIceHockeyStick";
import { AutoMovieArchetypeLacrosseCrosse } from "../../models/sport/equipment/AutoMovieArchetypeLacrosseCrosse";
import { AutoMovieArchetypeBasketballHoop } from "../../models/sport/court/AutoMovieArchetypeBasketballHoop";
import { AutoMovieArchetypeTennisNet } from "../../models/sport/court/AutoMovieArchetypeTennisNet";
import { AutoMovieArchetypeVolleyballNet } from "../../models/sport/court/AutoMovieArchetypeVolleyballNet";
import { AutoMovieArchetypeSurfboard } from "../../models/sport/equipment/AutoMovieArchetypeSurfboard";
import { AutoMovieArchetypeFieldGoal } from "../../models/sport/field/AutoMovieArchetypeFieldGoal";
import { AutoMovieArchetypePoolEdge } from "../../models/sport/field/AutoMovieArchetypePoolEdge";
import { AutoMovieArchetypeAircraft } from "../../models/vehicles/air/AutoMovieArchetypeAircraft";
import { AutoMovieArchetypeHelicopter } from "../../models/vehicles/air/AutoMovieArchetypeHelicopter";
import { AutoMovieArchetypeBicycle } from "../../models/vehicles/land/AutoMovieArchetypeBicycle";
import { AutoMovieArchetypeCar } from "../../models/vehicles/land/AutoMovieArchetypeCar";
import { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { AutoMovieArchetypeMotorcycle } from "../../models/vehicles/land/AutoMovieArchetypeMotorcycle";
import { AutoMovieArchetypeWheelchair } from "../../models/vehicles/land/AutoMovieArchetypeWheelchair";
import { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";
import { AutoMovieArchetypeDinghy } from "../../models/vehicles/water/AutoMovieArchetypeDinghy";
import { AutoMovieArchetypeDoubleScull } from "../../models/vehicles/water/AutoMovieArchetypeDoubleScull";
import { AutoMovieArchetypeKayak } from "../../models/vehicles/water/AutoMovieArchetypeKayak";
import { AutoMovieArchetypeDeck } from "../../models/vehicles/water/AutoMovieArchetypeDeck";
import { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";
import { archetypeCaptureAnimals } from "./archetypeCaptureAnimals";
import { archetypeCaptureArmoury } from "./archetypeCaptureArmoury";
import { archetypeCaptureBreakage } from "./archetypeCaptureBreakage";
import { archetypeCaptureCarOpenings } from "./archetypeCaptureCarOpenings";
import { captureCar } from "./captureCar";
import { archetypeCaptureExtendedArmoury } from "./archetypeCaptureExtendedArmoury";
import { archetypeCaptureFixtures } from "./archetypeCaptureFixtures";
import { archetypeCaptureQuadrupeds } from "./archetypeCaptureQuadrupeds";
import { archetypeCaptureReferenceAnimals } from "./archetypeCaptureReferenceAnimals";
import type { ArchetypeCaptureSubjectFactory } from "./capture-subjects/ArchetypeCaptureSubjectFactory";
import type { IArchetypeCaptureSubject } from "./capture-subjects/IArchetypeCaptureSubject";
import { archetypeCaptureKinds } from "./capture-subjects/archetypeCaptureKinds";
import { createStillArchetypeCaptureSubject } from "./capture-subjects/createStillArchetypeCaptureSubject";
import { openCaptureJoints } from "./capture-subjects/openCaptureJoints";
import { buildingTopicCaptures } from "./topics/buildingTopicCaptures";
import { devicesTopicCaptures } from "./topics/devicesTopicCaptures";
import { furnishingTopicCaptures } from "./topics/furnishingTopicCaptures";
import { hobbyTopicCaptures } from "./topics/hobbyTopicCaptures";
import { creatureTopicCaptures } from "./topics/creatureTopicCaptures";
import { mechanismTopicCaptures } from "./topics/mechanismTopicCaptures";
import { householdTopicCaptures } from "./topics/householdTopicCaptures";
import { wornTopicCaptures } from "./topics/wornTopicCaptures";

/**
 * The archetypes the capture subjects module draws, by subject name: subjects
 * that each hold every kind of a few related producers at the middle of their
 * bands (a family's props take three), and one holding the articulated states a
 * visual check has to see.
 *
 * This is an inspection list, not a registry: nothing in the package reads it
 * but `subjects.ts`, and a production calls the producers themselves.
 *
 * A new family adds its subject to the file of its topic in `topics`.
 *
 * @returns The subjects by name.
 */
export function archetypeCaptureCatalog(): Readonly<
  Record<string, ArchetypeCaptureSubjectFactory>
> {
  return {
    ...buildingTopicCaptures,
    ...devicesTopicCaptures,
    ...furnishingTopicCaptures,
    ...hobbyTopicCaptures,
    ...creatureTopicCaptures,
    ...mechanismTopicCaptures,
    ...householdTopicCaptures,
    ...wornTopicCaptures,
    drinkware: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject(compiler,
        archetypeCaptureKinds(
          "drinkware",
          AutoMovieArchetypeDrinkware.KINDS,
          (kind: AutoMovieArchetypeDrinkware.Kind): IAutoMovieModelDeclaration =>
            AutoMovieArchetypeDrinkware.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 119, column: 13 },  ...DRINKS[kind] }, 17),
        ),
      ),
    "small-props": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject(compiler, {
        ...archetypeCaptureKinds(
          "device",
          AutoMovieArchetypeDevice.KINDS,
          (kind: AutoMovieArchetypeDevice.Kind): IAutoMovieModelDeclaration =>
            AutoMovieArchetypeDevice.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 132, column: 13 },  kind }, 1),
        ),
        ...archetypeCaptureKinds(
          "smoking",
          AutoMovieArchetypeSmoking.KINDS,
          (kind: AutoMovieArchetypeSmoking.Kind): IAutoMovieModelDeclaration =>
            kind === "cigarette"
              ? AutoMovieArchetypeSmoking.create({
                  location: {
                    file: "src/executable/internal/archetypeCaptureCatalog.ts",
                    line: 138,
                    column: 15,
                  },
                  kind,
                  ...ACCESSORY_INPUTS.smoking.cigarette,
                })
              : AutoMovieArchetypeSmoking.create({
                  location: {
                    file: "src/executable/internal/archetypeCaptureCatalog.ts",
                    line: 147,
                    column: 15,
                  },
                  kind,
                  model: "J26",
                }),
        ),
        ...archetypeCaptureKinds(
          "stationery",
          AutoMovieArchetypeStationery.KINDS,
          (kind: AutoMovieArchetypeStationery.Kind): IAutoMovieModelDeclaration =>
            AutoMovieArchetypeStationery.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 144, column: 13 },  ...STATIONERY_INPUTS[kind] }, 1),
        ),
        ...archetypeCaptureKinds(
          "care",
          AutoMovieArchetypeCareItem.KINDS,
          (kind: AutoMovieArchetypeCareItem.Kind): IAutoMovieModelDeclaration =>
            AutoMovieArchetypeCareItem.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 151, column: 13 }, ...CARE_INPUTS[kind] }, 1),
        ),
      }),
    "carried-props": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject(compiler, {
        ...archetypeCaptureKinds(
          "bag",
          AutoMovieArchetypeBag.KINDS,
          (kind: AutoMovieArchetypeBag.Kind): IAutoMovieModelDeclaration =>
            AutoMovieArchetypeBag.create({
              location: {
                file: "src/executable/internal/archetypeCaptureCatalog.ts",
                line: 169,
                column: 13,
              },
              ...BAGS[kind],
            }),
        ),
        box: AutoMovieArchetypeBox.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 157, column: 14 },  width: 0.43, height: 0.33, depth: 0.36, mass: 0.65 }),
        ...archetypeCaptureKinds(
          "tool",
          AutoMovieArchetypeTool.KINDS,
          (kind: AutoMovieArchetypeTool.Kind): IAutoMovieModelDeclaration =>
            AutoMovieArchetypeTool.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 162, column: 13 },  ...TOOL_INPUTS[kind] }, 17),
        ),
        ...archetypeCaptureKinds(
          "longTool",
          AutoMovieArchetypeLongTool.KINDS,
          (kind: AutoMovieArchetypeLongTool.Kind): IAutoMovieModelDeclaration =>
            AutoMovieArchetypeLongTool.create(LONG_TOOL_INPUTS[kind], 1),
        ),
        ...archetypeCaptureKinds(
          "handcuffs",
          Object.keys(AutoMovieArchetypeHandcuffs.MODELS).filter(
            (model: string): model is AutoMovieArchetypeHandcuffs.Model =>
              model in AutoMovieArchetypeHandcuffs.MODELS,
          ),
          (model: AutoMovieArchetypeHandcuffs.Model): IAutoMovieModelDeclaration =>
            AutoMovieArchetypeHandcuffs.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 183, column: 13 },  ...WRIST_INPUTS[model] }),
        ),
      }),
    tableware: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject(compiler, {
        ...archetypeCaptureKinds(
          "tableware",
          AutoMovieArchetypeTableware.KINDS,
          (kind: AutoMovieArchetypeTableware.Kind): IAutoMovieModelDeclaration =>
            AutoMovieArchetypeTableware.create(
              {
                location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 199, column: 13 },
                kind,
              },
              1,
            ),
        ),
        ...archetypeCaptureKinds(
          "food",
          AutoMovieArchetypeFood.KINDS,
          (kind: AutoMovieArchetypeFood.Kind): IAutoMovieModelDeclaration =>
            kind === "apple"
              ? AutoMovieArchetypeFood.create({
                  location: {
                    file: "src/executable/internal/archetypeCaptureCatalog.ts",
                    line: 265,
                    column: 17,
                  },
                  kind,
                  model: "extraSmall",
                })
              : AutoMovieArchetypeFood.create({
                  location: {
                    file: "src/executable/internal/archetypeCaptureCatalog.ts",
                    line: 227,
                    column: 15,
                  },
                  ...ACCESSORY_INPUTS.food[kind],
                }),
        ),
        ...archetypeCaptureKinds(
          "light",
          AutoMovieArchetypeLight.KINDS,
          (kind: AutoMovieArchetypeLight.Kind): IAutoMovieModelDeclaration =>
            AutoMovieArchetypeLight.create(
              {
                location: {
                  file: "src/executable/internal/archetypeCaptureCatalog.ts",
                  line: 218,
                  column: 13,
                },
                ...LIGHT_INPUTS[kind],
              },
              1,
            ),
        ),
        umbrella: AutoMovieArchetypeUmbrella.create({
          location: {
            file: "src/executable/internal/archetypeCaptureCatalog.ts",
            line: 256,
            column: 19,
          },
          open: false,
          model: "classic",
          ...ACCESSORY_INPUTS.umbrella,
        }),
        "umbrella-open": AutoMovieArchetypeUmbrella.create({
          location: {
            file: "src/executable/internal/archetypeCaptureCatalog.ts",
            line: 264,
            column: 26,
          },
          open: true,
          model: "classic",
          ...ACCESSORY_INPUTS.umbrella,
        }),
        ...archetypeCaptureKinds(
          "mobilityAid",
          AutoMovieArchetypeMobilityAid.KINDS,
          (kind: AutoMovieArchetypeMobilityAid.Kind): IAutoMovieModelDeclaration =>
            AutoMovieArchetypeMobilityAid.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 213, column: 13 }, ...MOBILITY_INPUTS[kind] }, 1),
        ),
        ...archetypeCaptureKinds(
          "vessel",
          AutoMovieArchetypeVessel.KINDS,
          (kind: AutoMovieArchetypeVessel.Kind): IAutoMovieModelDeclaration =>
            AutoMovieArchetypeVessel.create({
              location: {
                file: "src/executable/internal/archetypeCaptureCatalog.ts",
                line: 237,
                column: 13,
              },
              ...VESSELS[kind],
            }),
        ),
      }, {
        // Inspection room ceiling height. The pendant originates at its
        // ceiling hook, above the hanging cord and shade.
        "light-pendant": AutoMovieGeometryTransform.of(
          { x: 0, y: 2.4, z: 0 },
          AutoMovieGeometryQuaternion.identity(),
        ),
      }),
    seats: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject(compiler,
        archetypeCaptureKinds(
          "seat",
          AutoMovieArchetypeSeat.KINDS,
          (kind: AutoMovieArchetypeSeat.Kind): IAutoMovieModelDeclaration =>
            // Only a bench or a sofa states places, so each branch keeps its own row type.
            kind === "bench" || kind === "backlessBench" || kind === "sofa"
              ? AutoMovieArchetypeSeat.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 228, column: 13 },  kind, ...FURNITURE_INPUTS.seat[kind] }, 31)
              : AutoMovieArchetypeSeat.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 228, column: 13 },  kind, ...FURNITURE_INPUTS.seat[kind] }, 31),
        ),
      ),
    furniture: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject(compiler, {
        ...archetypeCaptureKinds(
          "bed",
          AutoMovieArchetypeBed.KINDS,
          (kind: AutoMovieArchetypeBed.Kind): IAutoMovieModelDeclaration =>
            AutoMovieArchetypeBed.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 237, column: 13 },  kind, ...FURNITURE_INPUTS.bed[kind] }, 31),
        ),
        ...archetypeCaptureKinds(
          "table",
          AutoMovieArchetypeTable.KINDS,
          (kind: AutoMovieArchetypeTable.Kind): IAutoMovieModelDeclaration =>
            AutoMovieArchetypeTable.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 243, column: 13 },  ...TABLES[kind] }, 17),
        ),
        ...archetypeCaptureKinds(
          "storage",
          AutoMovieArchetypeStorage.KINDS,
          (kind: AutoMovieArchetypeStorage.Kind): IAutoMovieModelDeclaration =>
            AutoMovieArchetypeStorage.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 249, column: 13 },  kind, ...FURNITURE_INPUTS.storage[kind] }, 31),
        ),
        ...archetypeCaptureKinds(
          "load",
          AutoMovieArchetypeLoad.KINDS,
          (kind: AutoMovieArchetypeLoad.Kind): IAutoMovieModelDeclaration =>
            AutoMovieArchetypeLoad.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 263, column: 13 },  ...LOAD_INPUTS[kind] }),
        ),
        ...archetypeCaptureKinds(
          "barrel",
          AutoMovieArchetypeBarrel.KINDS,
          (kind: AutoMovieArchetypeBarrel.Kind): IAutoMovieModelDeclaration =>
            AutoMovieArchetypeBarrel.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 269, column: 13 },  ...LOAD_INPUTS[kind] }, 31),
        ),
        highChair: AutoMovieArchetypeHighChair.create({
          location: {
            file: "src/executable/internal/archetypeCaptureCatalog.ts",
            line: 292,
            column: 20,
          },
          mass: 3.25,
        }),
        lectern: AutoMovieArchetypeLectern.create({
          location: {
            file: "src/executable/internal/archetypeCaptureCatalog.ts",
            line: 300,
            column: 18,
          },
          mass: 22.5,
        }),
        console: AutoMovieArchetypeConsole.create(
          {
            location: {
              file: "src/executable/internal/archetypeCaptureCatalog.ts",
              line: 309,
              column: 18,
            },
            mass: 85,
          },
          1,
        ),
        safe: AutoMovieArchetypeSafe.create({
          location: {
            file: "src/executable/internal/archetypeCaptureCatalog.ts",
            line: 320,
            column: 15,
          },
          hinge: "right",
        }),
        showcase: AutoMovieArchetypeShowcase.create({
          location: {
            file: "src/executable/internal/archetypeCaptureCatalog.ts",
            line: 327,
            column: 19,
          },
          model: "PW/SC482",
        }),
      }),
    ...archetypeCaptureFixtures(),
    vehicles: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject(compiler, {
        ...archetypeCaptureKinds(
          "car",
          AutoMovieArchetypeCar.KINDS,
          (kind: AutoMovieArchetypeCar.Kind): IAutoMovieModelDeclaration =>
            captureCar(kind, { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 275, column: 13 }),
        ),
        bicycle: AutoMovieArchetypeBicycle.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 278, column: 18 },  ...BICYCLE_INPUTS }, 17),
        ...archetypeCaptureKinds(
          "motorcycle",
          AutoMovieArchetypeMotorcycle.KINDS,
          (kind: AutoMovieArchetypeMotorcycle.Kind): IAutoMovieModelDeclaration =>
            AutoMovieArchetypeMotorcycle.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 283, column: 13 },  ...MOTORCYCLE_INPUTS[kind] }, 17),
        ),
        ...Object.fromEntries(AutoMovieArchetypeMotorcycle.KINDS.map((kind) => [
          `${kind}-full-lock`,
          {
            declaration: AutoMovieArchetypeMotorcycle.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 458, column: 26 }, ...MOTORCYCLE_INPUTS[kind] }, 17),
            state: openCaptureJoints(["steering"]),
          },
        ] as const)),
        ...archetypeCaptureKinds(
          "cart",
          AutoMovieArchetypeCart.KINDS,
          (kind: AutoMovieArchetypeCart.Kind): IAutoMovieModelDeclaration =>
            AutoMovieArchetypeCart.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 289, column: 13 },  kind, ...CART_INPUTS[kind], measurements: CART_SPECIMENS }, 1),
        ),
        ...archetypeCaptureKinds(
          "wheelchair",
          AutoMovieArchetypeWheelchair.KINDS,
          (kind: AutoMovieArchetypeWheelchair.Kind): IAutoMovieModelDeclaration =>
            AutoMovieArchetypeWheelchair.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 295, column: 13 },  kind }, 1),
        ),
        ...archetypeCaptureKinds(
          "boat",
          AutoMovieArchetypeBoat.KINDS,
          (kind: AutoMovieArchetypeBoat.Kind): IAutoMovieModelDeclaration =>
            AutoMovieArchetypeBoat.create(
              {
                location: {
                  file: "src/executable/internal/archetypeCaptureCatalog.ts",
                  line: 320,
                  column: 13,
                },
                kind,
                measurements: WATERCRAFT_INPUTS.boatMeasurements,
              },
              1,
            ),
        ),
      }),
    "open-hulls": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject(compiler, {
        dinghy: AutoMovieArchetypeDinghy.create({
          location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 469, column: 17 },
          ...WATERCRAFT_INPUTS.dinghy,
        }),
        kayak: AutoMovieArchetypeKayak.create({
          location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 473, column: 16 },
        }),
        "double-scull": AutoMovieArchetypeDoubleScull.create({
          location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 476, column: 25 },
        }),
      }),
    deck: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject(compiler, {
        deck: AutoMovieArchetypeDeck.create({
          location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 312, column: 15 },
          ...AutoMovieArchetypeDeck.REFERENCE,
        }),
      }),
    horse: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject(compiler, { horse: AutoMovieArchetypeHorse.create(EQUID_INPUTS.horse) }),
      // The bird at rest, and with both wings raised 40 degrees and the hands
      // swept 60 degrees back, so a still shows each hinge's sense.
      bird: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject => createStillArchetypeCaptureSubject(compiler, {
        bird: AutoMovieArchetypeBird.create(
          { location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 325, column: 15 } },
          1,
        ),
        "bird-raised": {
          declaration: AutoMovieArchetypeBird.create(
            { location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 330, column: 24 } },
            1,
          ),
          state: {
            leftShoulder: [40],
            rightShoulder: [40],
            leftWrist: [60],
            rightWrist: [60],
          },
        },
      }),
    // The snake straight, and bent 30 degrees at every third joint.
    snake: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject(compiler, {
        snake: AutoMovieArchetypeSnake.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 324, column: 16 },  ...CHAIN_INPUTS.snake }, 17),
        "snake-bent": { declaration: AutoMovieArchetypeSnake.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 325, column: 38 },  ...CHAIN_INPUTS.snake }, 17), state: {
          segment3: [30],
          segment6: [-30],
          segment9: [30],
        } },
      }),
    // The fish straight, and curled toward a C-start.
    fish: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject(compiler, {
        fish: AutoMovieArchetypeFish.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 334, column: 15 },  ...CHAIN_INPUTS.fish }, 17),
        "fish-curled": { declaration: AutoMovieArchetypeFish.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 335, column: 39 },  ...CHAIN_INPUTS.fish }, 17), state: {
          segment2: [20],
          segment3: [30],
          segment4: [30],
          segment5: [20],
        } },
      }),
    // The daisy upright, and its stem bent 30 degrees toward +Z.
    flower: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject(compiler, {
        flower: AutoMovieArchetypeFlower.create(
          {
            location: {
              file: "src/executable/internal/archetypeCaptureCatalog.ts",
              line: 382,
              column: 17,
            },
            mass: 0.00213,
          },
          1,
        ),
        "flower-bent": {
          declaration: AutoMovieArchetypeFlower.create(
            {
              location: {
                file: "src/executable/internal/archetypeCaptureCatalog.ts",
                line: 394,
                column: 24,
              },
              mass: 0.00213,
            },
            1,
          ),
          state: { stem: [30] },
        },
      }),
    // The bluestem clump, and its culms bent 30 degrees toward +Z.
    grass: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject(compiler, {
        grass: AutoMovieArchetypeGrass.create(
          {
            location: {
              file: "src/executable/internal/archetypeCaptureCatalog.ts",
              line: 410,
              column: 16,
            },
          },
          1,
        ),
        "grass-bent": {
          declaration: AutoMovieArchetypeGrass.create(
            {
              location: {
                file: "src/executable/internal/archetypeCaptureCatalog.ts",
                line: 421,
                column: 24,
              },
            },
            1,
          ),
          state: {
            culm0: [30],
            culm1: [30],
            culm2: [30],
            culm3: [30],
            culm4: [30],
          },
        },
      }),
    // The boxwood, and its stems bent 10 degrees toward +Z.
    shrub: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject(compiler, {
        shrub: AutoMovieArchetypeShrub.create(
          {
            location: {
              file: "src/executable/internal/archetypeCaptureCatalog.ts",
              line: 441,
              column: 16,
            },
          },
          1,
        ),
        "shrub-bent": {
          declaration: AutoMovieArchetypeShrub.create(
            {
              location: {
                file: "src/executable/internal/archetypeCaptureCatalog.ts",
                line: 452,
                column: 24,
              },
            },
            1,
          ),
          state: {
            stem0: [10],
            stem1: [10],
            stem2: [10],
          },
        },
      }),
    // The towel, the sheet and the flag on its staff, and the rope and the lace, each at rest.
    textiles: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject(compiler, {
        ...archetypeCaptureKinds(
          "cloth",
          AutoMovieArchetypeCloth.MODELS,
          (model: AutoMovieArchetypeCloth.Model): IAutoMovieModelDeclaration =>
            AutoMovieArchetypeCloth.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 380, column: 13 },  ...TEXTILE_INPUTS.cloth[model] }),
        ),
        ...archetypeCaptureKinds(
          "cord",
          AutoMovieArchetypeCord.MODELS,
          (model: AutoMovieArchetypeCord.Model): IAutoMovieModelDeclaration =>
            AutoMovieArchetypeCord.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 386, column: 13 },  ...TEXTILE_INPUTS.cord[model] }),
        ),
      }),
    // The honey bee at mid-stroke, and with its wings folded back.
    insect: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject(compiler, {
        insect: AutoMovieArchetypeInsect.create(
          { location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 405, column: 17 } },
          1,
        ),
        "insect-folded": {
          declaration: AutoMovieArchetypeInsect.create(
            { location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 410, column: 24 } },
            1,
          ),
          state: {
            leftWing: [90],
            rightWing: [90],
          },
        },
      }),
    // The aircraft at rest, and its propeller a quarter turn round.
    aircraft: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject(compiler, {
        aircraft: AutoMovieArchetypeAircraft.create(
          {
            location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 405, column: 19 },
            ...AIR_INPUTS.aircraft,
          },
          1,
        ),
        "aircraft-turned": {
          declaration: AutoMovieArchetypeAircraft.create(
            {
              location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 413, column: 24 },
              ...AIR_INPUTS.aircraft,
            },
            1,
          ),
          state: { propeller: [90] },
        },
      }),
    // The helicopter at rest, and both rotors turned 45 degrees.
    helicopter: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject(compiler, {
        helicopter: AutoMovieArchetypeHelicopter.create(
          {
            location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 425, column: 21 },
            ...AIR_INPUTS.helicopter,
          },
          1,
        ),
        "helicopter-turned": {
          declaration: AutoMovieArchetypeHelicopter.create(
            {
              location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 433, column: 24 },
              ...AIR_INPUTS.helicopter,
            },
            1,
          ),
          state: { mainRotor: [45] },
        },
      }),
    "balance-beam": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject(compiler, {
        beam: AutoMovieArchetypeBalanceBeam.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 418, column: 15 },  ...GYM_INPUTS.balanceBeam }, 1),
      }),
    "still-rings": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject(compiler, { rings: AutoMovieArchetypeStillRings.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 420, column: 51 },  ...GYM_INPUTS.rings }, 1) }),
      "still-rings-posed": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject => createStillArchetypeCaptureSubject(compiler, {
        rings: { declaration: AutoMovieArchetypeStillRings.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 422, column: 31 },  ...GYM_INPUTS.rings }, 1), state: { leftPivot: [-15], rightPivot: [30] } },
      }),
    "uneven-bars": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject(compiler, {
        bars: AutoMovieArchetypeUnevenBars.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 427, column: 15 },  ...GYM_INPUTS.unevenBars }, 1),
      }),
    "wooden-dummy": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject(compiler, {
        dummy: AutoMovieArchetypeWoodenDummy.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 431, column: 16 },  ...GYM_INPUTS.woodenDummy }, 1),
      }),
    "rhythmic-ball": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject(compiler, {
        ball: AutoMovieArchetypeRhythmicBall.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 435, column: 15 },  ...GYM_INPUTS.rhythmic }, 1),
      }),
    nature: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject(compiler, {
        ...archetypeCaptureKinds(
          "rock",
          AutoMovieArchetypeRock.KINDS,
          (kind: AutoMovieArchetypeRock.Kind): IAutoMovieModelDeclaration =>
            AutoMovieArchetypeRock.create({
              location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 441, column: 13 },
              kind, form: "irregular", outline: "0000000000000001",
            }, 1),
        ),
        ...archetypeCaptureKinds(
          "fireRing",
          AutoMovieArchetypeFireRing.KINDS,
          (kind: AutoMovieArchetypeFireRing.Kind): IAutoMovieModelDeclaration =>
            AutoMovieArchetypeFireRing.create({
              location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 492, column: 13 },
              kind,
            }),
        ),
        ...archetypeCaptureKinds(
          "tent",
          AutoMovieArchetypeTent.KINDS,
          (kind: AutoMovieArchetypeTent.Kind): IAutoMovieModelDeclaration =>
            AutoMovieArchetypeTent.create(
              {
                location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 500, column: 13 },
                kind,
              },
              1,
            ),
        ),
        ...archetypeCaptureKinds(
          "tree",
          AutoMovieArchetypeTree.KINDS,
          (kind: AutoMovieArchetypeTree.Kind): IAutoMovieModelDeclaration =>
            AutoMovieArchetypeTree.create(
              {
                location: {
                  file: "src/executable/internal/archetypeCaptureCatalog.ts",
                  line: 580,
                  column: 13,
                },
                kind,
              },
              1,
            ),
        ),
      }),
    ...archetypeCaptureArmoury(),
    ...archetypeCaptureBreakage(),
    ...archetypeCaptureExtendedArmoury(),
    "car-rear-openings": archetypeCaptureCarOpenings,
    "animal-skeleton": archetypeCaptureAnimals,
    ...archetypeCaptureReferenceAnimals(),
    ...archetypeCaptureQuadrupeds(),
    articulated: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject => {
      const suitcase = AutoMovieArchetypeBag.create({
        location: {
          file: "src/executable/internal/archetypeCaptureCatalog.ts",
          line: 678,
          column: 9,
        },
        ...BAGS.suitcase,
      });
      const carbine = AutoMovieArchetypeLongGun.create(
        {
          location: {
            file: "src/executable/internal/archetypeCaptureCatalog.ts",
            line: 689,
            column: 9,
          },
          ...FIREARM_SIEGE_INPUTS.longGun.carbine,
        },
        1,
      );
      return createStillArchetypeCaptureSubject(compiler, {
        "door-open": { declaration: AutoMovieArchetypeDoor.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 473, column: 37 },  kind: "hinged", hinge: "right", hardware: "lever" }, 31), state: { hinge: [70], latch: [45] } },
        "door-sliding-open": { declaration: AutoMovieArchetypeDoor.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 474, column: 45 },  hinge: "right", kind: "sliding",
        }, 31), state: {
          slide: [0.6],
        } },
        "chest-drawn": { declaration: AutoMovieArchetypeStorage.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 478, column: 39 },  kind: "chest", ...FURNITURE_INPUTS.storage.chest }, 31), state: { drawer2: [0.3], drawer3: [0.15] } },
        "wardrobe-open": { declaration: AutoMovieArchetypeStorage.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 479, column: 41 },  kind: "wardrobe", ...FURNITURE_INPUTS.storage.wardrobe }, 31), state: { leftDoor: [95], rightDoor: [45] } },
        "suitcase-drawn": { declaration: suitcase, state: openCaptureJoints(["telescope"]) },
        "window-open": {
          declaration: AutoMovieArchetypeWindow.create(
            {
              location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 545, column: 13 },
              ...BUILDING_INPUTS.casement,
            },
            1,
          ),
          state: {
            sash: [60],
          },
        },
        "book-open": { declaration: AutoMovieArchetypeStationery.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 493, column: 37 },
          ...STATIONERY_INPUTS.book,
        }), state: {
          hinge: [150],
        } },
        "car-doors-open": { declaration: captureCar("sedan", { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 491, column: 42 }), state: (contacts) => ({
          ...openCaptureJoints(["driverDoor"])(contacts),
          passengerDoor: [30],
          wheel: [90],
        }) },
        "bicycle-quarter": { declaration: AutoMovieArchetypeBicycle.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 496, column: 43 },  ...BICYCLE_INPUTS }, 17), state: { crank: [90] } },
        "toilet-lid-down": { declaration: AutoMovieArchetypeSanitary.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 497, column: 43 },  ...SANITARY_INPUTS.toilet,
        }, 7), state: {
          lid: [AutoMovieArchetypeSanitary.LIFT],
        } },
        "fridge-open": { declaration: AutoMovieArchetypeAppliance.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 501, column: 39 },  kind: "refrigerator",
        }, 31), state: {
          fridgeDoor: [90],
        } },
        "carbine-extended": { declaration: carbine, state: openCaptureJoints(["stock"]) },
      });
    },
    "sport-venues": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject(compiler, {
        "pole-vault": AutoMovieArchetypeHighJump.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 510, column: 23 },  kind: "poleVault", ...SPORT_INPUTS.poleVault }, 17),
        ...archetypeCaptureKinds(
          "poolEdge",
          AutoMovieArchetypePoolEdge.KINDS,
          (kind: AutoMovieArchetypePoolEdge.Kind): IAutoMovieModelDeclaration =>
            AutoMovieArchetypePoolEdge.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 515, column: 13 },  kind, ...SPORT_INPUTS.poolEdge, ...(kind === "startingPlatform" ? { gripHeight: 0.35, grip: 0.03, handRoom: 0.07 } : {}) }, 17),
        ),
        boxingGlove: AutoMovieArchetypeBoxingGlove.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 524, column: 22 },  ...GYM_INPUTS.boxing }, 1),
        heavyBag: AutoMovieArchetypeHeavyBag.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 525, column: 19 },  ...GYM_INPUTS.heavyBag }, 1),
        ...archetypeCaptureKinds(
          "goal",
          AutoMovieArchetypeFieldGoal.KINDS,
          (kind: AutoMovieArchetypeFieldGoal.Kind): IAutoMovieModelDeclaration =>
            AutoMovieArchetypeFieldGoal.create({ kind, ...SPORT_INPUTS[kind] }, 17),
        ),
        basketballHoop: AutoMovieArchetypeBasketballHoop.create({ ...SPORT_INPUTS.basketballHoop }, 17),
        volleyballNet: AutoMovieArchetypeVolleyballNet.create({ ...SPORT_INPUTS.volleyballNet }, 17),
        tennisNet: AutoMovieArchetypeTennisNet.create({ ...SPORT_INPUTS.tennisNet }, 17),
        iceHockeyStick: AutoMovieArchetypeIceHockeyStick.create({ ...SPORT_INPUTS.iceHockey }, 17),
        fieldHockeyStick: AutoMovieArchetypeFieldHockeyStick.create({ ...SPORT_INPUTS.fieldHockey }, 17),
        lacrosseCrosse: AutoMovieArchetypeLacrosseCrosse.create({ ...SPORT_INPUTS.lacrosse }, 17),
        cricketBat: AutoMovieArchetypeCricketBat.create({ ...SPORT_INPUTS.cricketBat }, 17),
        cue: AutoMovieArchetypeCue.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 531, column: 14 },  }, 17),
        cueTable: AutoMovieArchetypeCueTable.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 532, column: 19 },  ...SPORT_INPUTS.cueTable }, 17),
        skateboard: AutoMovieArchetypeSkateboard.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 533, column: 21 },  ...SPORT_INPUTS.skateboard }, 17),
        ski: AutoMovieArchetypeSki.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 534, column: 14 },  }, 17),
        surfboard: AutoMovieArchetypeSurfboard.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 535, column: 20 },  ...SPORT_INPUTS.surfboard }, 17),
      }),
    music: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject(compiler, {
        ...archetypeCaptureKinds(
          "instrument",
          AutoMovieArchetypeInstrument.KINDS,
          (kind: AutoMovieArchetypeInstrument.Kind): IAutoMovieModelDeclaration =>
            AutoMovieArchetypeInstrument.create(
              {
                location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 575, column: 13 },
                ...INSTRUMENT_INPUTS[kind],
              },
              1,
            ),
        ),
        ...archetypeCaptureKinds(
          "microphone",
          AutoMovieArchetypeMicrophone.KINDS,
          (kind: AutoMovieArchetypeMicrophone.Kind): IAutoMovieModelDeclaration =>
            AutoMovieArchetypeMicrophone.create(
              {
                location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 587, column: 13 },
                ...MICROPHONE_INPUTS[kind],
              },
              1,
            ),
        ),
      }),
  };
}

const BAGS = {
  ...CONTAINER_INPUTS.bag,
  suitcase: { ...CONTAINER_INPUTS.bag.suitcase, model: "lufthansa", pull: "pull100" },
} as const;

const VESSELS = {
  ...CONTAINER_INPUTS.vessel,
  bowl: { ...CONTAINER_INPUTS.vessel.bowl, model: "ikea365" },
  ashtray: { ...CONTAINER_INPUTS.vessel.ashtray, model: "nachtmann" },
} as const;

const DRINKS = {
  mug: MUG_INPUTS,
  cup: CUP_INPUTS,
  beerBottle: impactBottle(0),
  glass: { kind: "glass", wall: 0.003, height: 0.12, diameter: 0.075, mass: 0.23 },
  wineGlass: { kind: "wineGlass", wall: 0.002, mass: 0.19 },
  waterBottle: { kind: "waterBottle", wall: 0.001, height: 0.22, diameter: 0.065, neckDiameter: 0.028, neckHeight: 0.04, mass: 0.023 },
  wineBottle: { kind: "wineBottle", wall: 0.003, height: 0.3, diameter: 0.075, neckDiameter: 0.03, neckHeight: 0.08, mass: 0.48 },
} as const;

const TABLES = {
  dining: { kind: "dining", mass: 34 },
  desk: { kind: "desk", length: 1.4, mass: 39 },
  coffee: { kind: "coffee", height: 0.45, mass: 19 },
  counter: { kind: "counter", mass: 65, length: 1.8 },
  altar: { kind: "altar", mass: 145 },
  pupilDesk: { kind: "pupilDesk" },
  workbench: { kind: "workbench", mass: 85 },
  bar: { kind: "bar", length: 1.8, mass: 79 },
  serviceCounter: { kind: "serviceCounter", size: "length30", mass: 62 },
} as const;

