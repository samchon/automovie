import { CART_INPUTS, CART_SPECIMENS } from "../cases/internal/CART_INPUTS";
import { AutoMovieGeometryQuaternion, AutoMovieGeometryTransform } from "@automovie/geometry";
import type { IAutoMovieResult } from "@automovie/interface";

import { AutoMovieArchetypeFish } from "../../models/animals/aquatic/AutoMovieArchetypeFish";
import { AutoMovieArchetypeHorse } from "../../models/animals/equine/AutoMovieArchetypeHorse";
import { AutoMovieArchetypeBird } from "../../models/animals/wildlife/AutoMovieArchetypeBird";
import { AutoMovieArchetypeInsect } from "../../models/animals/wildlife/AutoMovieArchetypeInsect";
import { AutoMovieArchetypeSnake } from "../../models/animals/wildlife/AutoMovieArchetypeSnake";
import { AutoMovieArchetypeDoor } from "../../models/architecture/building/AutoMovieArchetypeDoor";
import { AutoMovieArchetypeWindow } from "../../models/architecture/building/AutoMovieArchetypeWindow";
import { AutoMovieArchetypeAppliance } from "../../models/architecture/interior/AutoMovieArchetypeAppliance";
import { AutoMovieArchetypeSanitary } from "../../models/architecture/interior/AutoMovieArchetypeSanitary";
import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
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
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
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
import { AutoMovieArchetypeStick } from "../../models/sport/equipment/AutoMovieArchetypeStick";
import { AutoMovieArchetypeSurfboard } from "../../models/sport/equipment/AutoMovieArchetypeSurfboard";
import { AutoMovieArchetypeGoal } from "../../models/sport/field/AutoMovieArchetypeGoal";
import { AutoMovieArchetypePoolEdge } from "../../models/sport/field/AutoMovieArchetypePoolEdge";
import { AutoMovieArchetypeAircraft } from "../../models/vehicles/air/AutoMovieArchetypeAircraft";
import { AutoMovieArchetypeHelicopter } from "../../models/vehicles/air/AutoMovieArchetypeHelicopter";
import { AutoMovieArchetypeBicycle } from "../../models/vehicles/land/AutoMovieArchetypeBicycle";
import { AutoMovieArchetypeCar } from "../../models/vehicles/land/AutoMovieArchetypeCar";
import { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { AutoMovieArchetypeMotorcycle } from "../../models/vehicles/land/AutoMovieArchetypeMotorcycle";
import { AutoMovieArchetypeWheelchair } from "../../models/vehicles/land/AutoMovieArchetypeWheelchair";
import { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";
import { AutoMovieArchetypeDeck } from "../../models/vehicles/water/AutoMovieArchetypeDeck";
import { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";
import { archetypeCaptureAnimals } from "./archetypeCaptureAnimals";
import { archetypeCaptureArmoury } from "./archetypeCaptureArmoury";
import { archetypeCaptureBreakage } from "./archetypeCaptureBreakage";
import { archetypeCaptureCarOpenings } from "./archetypeCaptureCarOpenings";
import { archetypeCaptureExtendedArmoury } from "./archetypeCaptureExtendedArmoury";
import { archetypeCaptureFixtures } from "./archetypeCaptureFixtures";
import { archetypeCaptureQuadrupeds } from "./archetypeCaptureQuadrupeds";
import { archetypeCaptureReferenceAnimals } from "./archetypeCaptureReferenceAnimals";
import type { ArchetypeCaptureSubjectFactory } from "./capture-subjects/ArchetypeCaptureSubjectFactory";
import type { IArchetypeCaptureSubject } from "./capture-subjects/IArchetypeCaptureSubject";
import { archetypeCaptureKinds } from "./capture-subjects/archetypeCaptureKinds";
import { createStillArchetypeCaptureSubject } from "./capture-subjects/createStillArchetypeCaptureSubject";

/**
 * The archetypes the capture subjects module draws, by subject name: subjects
 * that each hold every kind of a few related producers at the middle of their
 * bands (a family's props take three), and one holding the articulated states a
 * visual check has to see.
 *
 * This is an inspection list, not a registry: nothing in the package reads it
 * but `subjects.ts`, and a production calls the producers themselves.
 *
 * @returns The subjects by name.
 */
export function archetypeCaptureCatalog(): Readonly<
  Record<string, ArchetypeCaptureSubjectFactory>
> {
  return {
    drinkware: (): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject(
        archetypeCaptureKinds(
          "drinkware",
          AutoMovieArchetypeDrinkware.KINDS,
          (kind: AutoMovieArchetypeDrinkware.Kind): AutoMovieArchetype =>
            requireArchetypeFixture(AutoMovieArchetypeDrinkware.create({ kind })),
        ),
      ),
    "small-props": (): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject({
        ...archetypeCaptureKinds(
          "device",
          AutoMovieArchetypeDevice.KINDS,
          (kind: AutoMovieArchetypeDevice.Kind): AutoMovieArchetype =>
            requireArchetypeFixture(AutoMovieArchetypeDevice.create({ kind })),
        ),
        ...archetypeCaptureKinds(
          "smoking",
          AutoMovieArchetypeSmoking.KINDS,
          (kind: AutoMovieArchetypeSmoking.Kind): AutoMovieArchetype =>
            requireArchetypeFixture(AutoMovieArchetypeSmoking.create({ kind })),
        ),
        ...archetypeCaptureKinds(
          "stationery",
          AutoMovieArchetypeStationery.KINDS,
          (kind: AutoMovieArchetypeStationery.Kind): AutoMovieArchetype =>
            requireArchetypeFixture(AutoMovieArchetypeStationery.create({ kind })),
        ),
        ...archetypeCaptureKinds(
          "care",
          AutoMovieArchetypeCareItem.KINDS,
          (kind: AutoMovieArchetypeCareItem.Kind): AutoMovieArchetype =>
            requireArchetypeFixture(AutoMovieArchetypeCareItem.create({ kind })),
        ),
      }),
    "carried-props": (): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject({
        ...archetypeCaptureKinds(
          "bag",
          AutoMovieArchetypeBag.KINDS,
          (kind: AutoMovieArchetypeBag.Kind): AutoMovieArchetype =>
            requireArchetypeFixture(AutoMovieArchetypeBag.create({ kind })),
        ),
        box: requireArchetypeFixture(AutoMovieArchetypeBox.create()),
        ...archetypeCaptureKinds(
          "tool",
          AutoMovieArchetypeTool.KINDS,
          (kind: AutoMovieArchetypeTool.Kind): AutoMovieArchetype =>
            requireArchetypeFixture(AutoMovieArchetypeTool.create({ kind })),
        ),
        ...archetypeCaptureKinds(
          "longTool",
          AutoMovieArchetypeLongTool.KINDS,
          (kind: AutoMovieArchetypeLongTool.Kind): AutoMovieArchetype =>
            requireArchetypeFixture(AutoMovieArchetypeLongTool.create({ kind })),
        ),
        ...archetypeCaptureKinds(
          "handcuffs",
          Object.keys(AutoMovieArchetypeHandcuffs.MODELS).filter(
            (model: string): model is AutoMovieArchetypeHandcuffs.Model =>
              model in AutoMovieArchetypeHandcuffs.MODELS,
          ),
          (model: AutoMovieArchetypeHandcuffs.Model): AutoMovieArchetype =>
            requireArchetypeFixture(AutoMovieArchetypeHandcuffs.create({ model })),
        ),
      }),
    tableware: (): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject({
        ...archetypeCaptureKinds(
          "tableware",
          AutoMovieArchetypeTableware.KINDS,
          (kind: AutoMovieArchetypeTableware.Kind): AutoMovieArchetype =>
            requireArchetypeFixture(AutoMovieArchetypeTableware.create({ kind })),
        ),
        ...archetypeCaptureKinds(
          "food",
          AutoMovieArchetypeFood.KINDS,
          (kind: AutoMovieArchetypeFood.Kind): AutoMovieArchetype =>
            requireArchetypeFixture(AutoMovieArchetypeFood.create({ kind })),
        ),
        ...archetypeCaptureKinds(
          "light",
          AutoMovieArchetypeLight.KINDS,
          (kind: AutoMovieArchetypeLight.Kind): AutoMovieArchetype =>
            requireArchetypeFixture(AutoMovieArchetypeLight.create({ kind })),
        ),
        umbrella: requireArchetypeFixture(AutoMovieArchetypeUmbrella.create()),
        "umbrella-open": requireArchetypeFixture(AutoMovieArchetypeUmbrella.create({ open: true })),
        ...archetypeCaptureKinds(
          "mobilityAid",
          AutoMovieArchetypeMobilityAid.KINDS,
          (kind: AutoMovieArchetypeMobilityAid.Kind): AutoMovieArchetype =>
            requireArchetypeFixture(AutoMovieArchetypeMobilityAid.create({ kind })),
        ),
        ...archetypeCaptureKinds(
          "vessel",
          AutoMovieArchetypeVessel.KINDS,
          (kind: AutoMovieArchetypeVessel.Kind): AutoMovieArchetype =>
            requireArchetypeFixture(AutoMovieArchetypeVessel.create({ kind })),
        ),
      }, {
        // Inspection room ceiling height. The pendant originates at its
        // ceiling hook, above the hanging cord and shade.
        "light-pendant": AutoMovieGeometryTransform.of(
          { x: 0, y: 2.4, z: 0 },
          AutoMovieGeometryQuaternion.identity(),
        ),
      }),
    seats: (): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject(
        archetypeCaptureKinds(
          "seat",
          AutoMovieArchetypeSeat.KINDS,
          (kind: AutoMovieArchetypeSeat.Kind): AutoMovieArchetype =>
            requireArchetypeFixture(AutoMovieArchetypeSeat.create({ kind })),
        ),
      ),
    furniture: (): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject({
        ...archetypeCaptureKinds(
          "bed",
          AutoMovieArchetypeBed.KINDS,
          (kind: AutoMovieArchetypeBed.Kind): AutoMovieArchetype =>
            requireArchetypeFixture(AutoMovieArchetypeBed.create({ kind })),
        ),
        ...archetypeCaptureKinds(
          "table",
          AutoMovieArchetypeTable.KINDS,
          (kind: AutoMovieArchetypeTable.Kind): AutoMovieArchetype =>
            requireArchetypeFixture(AutoMovieArchetypeTable.create({ kind })),
        ),
        ...archetypeCaptureKinds(
          "storage",
          AutoMovieArchetypeStorage.KINDS,
          (kind: AutoMovieArchetypeStorage.Kind): AutoMovieArchetype =>
            requireArchetypeFixture(AutoMovieArchetypeStorage.create({ kind })),
        ),
        ...archetypeCaptureKinds(
          "load",
          AutoMovieArchetypeLoad.KINDS,
          (kind: AutoMovieArchetypeLoad.Kind): AutoMovieArchetype =>
            requireArchetypeFixture(AutoMovieArchetypeLoad.create({ kind })),
        ),
        ...archetypeCaptureKinds(
          "barrel",
          AutoMovieArchetypeBarrel.KINDS,
          (kind: AutoMovieArchetypeBarrel.Kind): AutoMovieArchetype =>
            requireArchetypeFixture(AutoMovieArchetypeBarrel.create({ kind })),
        ),
        highChair: requireArchetypeFixture(AutoMovieArchetypeHighChair.create()),
        lectern: requireArchetypeFixture(AutoMovieArchetypeLectern.create()),
        console: requireArchetypeFixture(AutoMovieArchetypeConsole.create()),
        safe: requireArchetypeFixture(AutoMovieArchetypeSafe.create()),
        showcase: requireArchetypeFixture(AutoMovieArchetypeShowcase.create()),
      }),
    ...archetypeCaptureFixtures(),
    vehicles: (): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject({
        ...archetypeCaptureKinds(
          "car",
          AutoMovieArchetypeCar.KINDS,
          (kind: AutoMovieArchetypeCar.Kind): AutoMovieArchetype =>
            requireArchetypeFixture(AutoMovieArchetypeCar.create({ kind })),
        ),
        bicycle: requireArchetypeFixture(AutoMovieArchetypeBicycle.create()),
        ...archetypeCaptureKinds(
          "motorcycle",
          AutoMovieArchetypeMotorcycle.KINDS,
          (kind: AutoMovieArchetypeMotorcycle.Kind): AutoMovieArchetype =>
            requireArchetypeFixture(AutoMovieArchetypeMotorcycle.create({ kind })),
        ),
        ...archetypeCaptureKinds(
          "cart",
          AutoMovieArchetypeCart.KINDS,
          (kind: AutoMovieArchetypeCart.Kind): AutoMovieArchetype =>
            AutoMovieArchetypeCart.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 284, column: 13 },  kind, ...CART_INPUTS[kind], measurements: CART_SPECIMENS }, 1),
        ),
        ...archetypeCaptureKinds(
          "wheelchair",
          AutoMovieArchetypeWheelchair.KINDS,
          (kind: AutoMovieArchetypeWheelchair.Kind): AutoMovieArchetype =>
            AutoMovieArchetypeWheelchair.create({ location: { file: "src/executable/internal/archetypeCaptureCatalog.ts", line: 289, column: 13 },  kind }, 1),
        ),
        ...archetypeCaptureKinds(
          "boat",
          AutoMovieArchetypeBoat.KINDS,
          (kind: AutoMovieArchetypeBoat.Kind): AutoMovieArchetype =>
            requireArchetypeFixture(AutoMovieArchetypeBoat.create({ kind })),
        ),
      }),
    deck: (): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject({
        deck: requireArchetypeFixture(AutoMovieArchetypeDeck.create(AutoMovieArchetypeDeck.REFERENCE)),
      }),
    horse: (): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject({ horse: requireArchetypeFixture(AutoMovieArchetypeHorse.create()) }),
      // The bird at rest, and with both wings raised 40 degrees and the hands
      // swept 60 degrees back, so a still shows each hinge's sense.
      bird: (): IArchetypeCaptureSubject => createStillArchetypeCaptureSubject({
        bird: requireArchetypeFixture(AutoMovieArchetypeBird.create()),
        "bird-raised": requireArchetypeFixture(requireArchetypeFixture(AutoMovieArchetypeBird.create()).articulate({
          leftShoulder: 40,
          rightShoulder: 40,
          leftWrist: 60,
          rightWrist: 60,
        })),
      }),
    // The snake straight, and bent 30 degrees at every third joint.
    snake: (): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject({
        snake: requireArchetypeFixture(AutoMovieArchetypeSnake.create()),
        "snake-bent": requireArchetypeFixture(requireArchetypeFixture(AutoMovieArchetypeSnake.create()).articulate({
          segment3: 30,
          segment6: -30,
          segment9: 30,
        })),
      }),
    // The fish straight, and curled toward a C-start.
    fish: (): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject({
        fish: requireArchetypeFixture(AutoMovieArchetypeFish.create()),
        "fish-curled": requireArchetypeFixture(requireArchetypeFixture(AutoMovieArchetypeFish.create()).articulate({
          segment2: 20,
          segment3: 30,
          segment4: 30,
          segment5: 20,
        })),
      }),
    // The daisy upright, and its stem bent 30 degrees toward +Z.
    flower: (): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject({
        flower: requireArchetypeFixture(AutoMovieArchetypeFlower.create()),
        "flower-bent": requireArchetypeFixture(requireArchetypeFixture(AutoMovieArchetypeFlower.create()).articulate({ stem: 30 })),
      }),
    // The bluestem clump, and its culms bent 30 degrees toward +Z.
    grass: (): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject({
        grass: requireArchetypeFixture(AutoMovieArchetypeGrass.create()),
        "grass-bent": requireArchetypeFixture(requireArchetypeFixture(AutoMovieArchetypeGrass.create()).articulate({
          culm0: 30,
          culm1: 30,
          culm2: 30,
          culm3: 30,
          culm4: 30,
        })),
      }),
    // The boxwood, and its stems bent 10 degrees toward +Z.
    shrub: (): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject({
        shrub: requireArchetypeFixture(AutoMovieArchetypeShrub.create()),
        "shrub-bent": requireArchetypeFixture(requireArchetypeFixture(AutoMovieArchetypeShrub.create()).articulate({
          stem0: 10,
          stem1: 10,
          stem2: 10,
        })),
      }),
    // The towel, the sheet and the flag on its staff, and the rope and the lace, each at rest.
    textiles: (): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject({
        ...archetypeCaptureKinds(
          "cloth",
          AutoMovieArchetypeCloth.MODELS,
          (model: AutoMovieArchetypeCloth.Model): AutoMovieArchetype =>
            requireArchetypeFixture(AutoMovieArchetypeCloth.create({ model })),
        ),
        ...archetypeCaptureKinds(
          "cord",
          AutoMovieArchetypeCord.MODELS,
          (model: AutoMovieArchetypeCord.Model): AutoMovieArchetype =>
            requireArchetypeFixture(AutoMovieArchetypeCord.create({ model })),
        ),
      }),
    // The honey bee at mid-stroke, and with its wings folded back.
    insect: (): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject({
        insect: requireArchetypeFixture(AutoMovieArchetypeInsect.create()),
        "insect-folded": requireArchetypeFixture(requireArchetypeFixture(AutoMovieArchetypeInsect.create()).articulate({
          leftWing: 90,
          rightWing: 90,
        })),
      }),
    // The aircraft at rest, and its propeller a quarter turn round.
    aircraft: (): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject({
        aircraft: requireArchetypeFixture(AutoMovieArchetypeAircraft.create()),
        "aircraft-turned": requireArchetypeFixture(requireArchetypeFixture(AutoMovieArchetypeAircraft.create()).articulate({
          propeller: 90,
        })),
      }),
    // The helicopter at rest, and both rotors turned 45 degrees.
    helicopter: (): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject({
        helicopter: requireArchetypeFixture(AutoMovieArchetypeHelicopter.create()),
        "helicopter-turned": requireArchetypeFixture(requireArchetypeFixture(AutoMovieArchetypeHelicopter.create()).articulate({
          mainRotor: 45,
          tailRotor: 45,
        })),
      }),
    "balance-beam": (): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject({
        beam: requireArchetypeFixture(AutoMovieArchetypeBalanceBeam.create()),
      }),
    "still-rings": (): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject({ rings: requireArchetypeFixture(AutoMovieArchetypeStillRings.create()) }),
      "still-rings-posed": (): IArchetypeCaptureSubject => createStillArchetypeCaptureSubject({
        rings: requireArchetypeFixture(requireArchetypeFixture(AutoMovieArchetypeStillRings.create()).articulate({ leftPivot: -15, rightPivot: 30 })),
      }),
    "uneven-bars": (): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject({
        bars: requireArchetypeFixture(AutoMovieArchetypeUnevenBars.create()),
      }),
    "wooden-dummy": (): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject({
        dummy: requireArchetypeFixture(AutoMovieArchetypeWoodenDummy.create()),
      }),
    "rhythmic-ball": (): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject({
        ball: requireArchetypeFixture(AutoMovieArchetypeRhythmicBall.create()),
      }),
    nature: (): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject({
        ...archetypeCaptureKinds(
          "rock",
          AutoMovieArchetypeRock.KINDS,
          (kind: AutoMovieArchetypeRock.Kind): AutoMovieArchetype =>
            requireArchetypeFixture(AutoMovieArchetypeRock.create({ kind })),
        ),
        ...archetypeCaptureKinds(
          "fireRing",
          AutoMovieArchetypeFireRing.KINDS,
          (kind: AutoMovieArchetypeFireRing.Kind): AutoMovieArchetype =>
            requireArchetypeFixture(AutoMovieArchetypeFireRing.create({ kind })),
        ),
        ...archetypeCaptureKinds(
          "tent",
          AutoMovieArchetypeTent.KINDS,
          (kind: AutoMovieArchetypeTent.Kind): AutoMovieArchetype =>
            requireArchetypeFixture(AutoMovieArchetypeTent.create({ kind })),
        ),
        ...archetypeCaptureKinds(
          "tree",
          AutoMovieArchetypeTree.KINDS,
          (kind: AutoMovieArchetypeTree.Kind): AutoMovieArchetype =>
            requireArchetypeFixture(AutoMovieArchetypeTree.create({ kind })),
        ),
      }),
    ...archetypeCaptureArmoury(),
    ...archetypeCaptureBreakage(),
    ...archetypeCaptureExtendedArmoury(),
    "car-rear-openings": archetypeCaptureCarOpenings,
    "animal-skeleton": archetypeCaptureAnimals,
    ...archetypeCaptureReferenceAnimals(),
    ...archetypeCaptureQuadrupeds(),
    articulated: (): IArchetypeCaptureSubject => {
      const suitcase: Extract<ReturnType<typeof AutoMovieArchetypeBag.create>, IAutoMovieResult.ISuccess<unknown>>["value"] =
        requireArchetypeFixture(AutoMovieArchetypeBag.create({ kind: "suitcase" }));
      const carbine: Extract<ReturnType<typeof AutoMovieArchetypeLongGun.create>, IAutoMovieResult.ISuccess<unknown>>["value"] =
        requireArchetypeFixture(AutoMovieArchetypeLongGun.create({ kind: "carbine" }));
      return createStillArchetypeCaptureSubject({
        "door-open": requireArchetypeFixture(requireArchetypeFixture(AutoMovieArchetypeDoor.create({ hardware: "lever" })).articulate({ hinge: 70, latch: 45 })),
        "door-sliding-open": requireArchetypeFixture(requireArchetypeFixture(AutoMovieArchetypeDoor.create({
          kind: "sliding",
        })).articulate({
          slide: 0.6,
        })),
        "chest-drawn": requireArchetypeFixture(requireArchetypeFixture(AutoMovieArchetypeStorage.create({ kind: "chest" })).articulate({ drawer2: 0.3, drawer3: 0.15 })),
        "wardrobe-open": requireArchetypeFixture(requireArchetypeFixture(AutoMovieArchetypeStorage.create({ kind: "wardrobe" })).articulate({ leftDoor: 95, rightDoor: 45 })),
        "suitcase-drawn": requireArchetypeFixture(suitcase.articulate({
          telescope: suitcase.affordance("telescope").travel!,
        })),
        "window-open": requireArchetypeFixture(requireArchetypeFixture(AutoMovieArchetypeWindow.create({
          kind: "casement",
        })).articulate({
          sash: 60,
        })),
        "book-open": requireArchetypeFixture(requireArchetypeFixture(AutoMovieArchetypeStationery.create({
          kind: "book",
        })).articulate({
          hinge: 150,
        })),
        "car-doors-open": requireArchetypeFixture(requireArchetypeFixture(AutoMovieArchetypeCar.create({ kind: "sedan" })).articulate({
          driverDoor: 65,
          passengerDoor: 30,
          wheel: 90,
        })),
        "bicycle-quarter": requireArchetypeFixture(requireArchetypeFixture(AutoMovieArchetypeBicycle.create()).articulate({ crank: 90 })),
        "toilet-lid-down": requireArchetypeFixture(requireArchetypeFixture(AutoMovieArchetypeSanitary.create({
          kind: "toilet",
        })).articulate({
          lid: AutoMovieArchetypeSanitary.LIFT,
        })),
        "fridge-open": requireArchetypeFixture(requireArchetypeFixture(AutoMovieArchetypeAppliance.create({
          kind: "refrigerator",
        })).articulate({
          fridgeDoor: 90,
        })),
        "carbine-extended": requireArchetypeFixture(carbine.articulate({
          stock: carbine.affordance("stock").travel!,
        })),
      });
    },
    "sport-venues": (): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject({
        "pole-vault": requireArchetypeFixture(AutoMovieArchetypeHighJump.create({ kind: "poleVault" })),
        ...archetypeCaptureKinds(
          "poolEdge",
          AutoMovieArchetypePoolEdge.KINDS,
          (kind: AutoMovieArchetypePoolEdge.Kind): AutoMovieArchetype =>
            requireArchetypeFixture(AutoMovieArchetypePoolEdge.create({ kind })),
        ),
        boxingGlove: requireArchetypeFixture(AutoMovieArchetypeBoxingGlove.create()),
        heavyBag: requireArchetypeFixture(AutoMovieArchetypeHeavyBag.create()),
        ...archetypeCaptureKinds(
          "goal",
          AutoMovieArchetypeGoal.KINDS,
          (kind: AutoMovieArchetypeGoal.Kind): AutoMovieArchetype =>
            requireArchetypeFixture(AutoMovieArchetypeGoal.create({ kind })),
        ),
        ...archetypeCaptureKinds(
          "stick",
          AutoMovieArchetypeStick.KINDS,
          (kind: AutoMovieArchetypeStick.Kind): AutoMovieArchetype =>
            requireArchetypeFixture(AutoMovieArchetypeStick.create({ kind })),
        ),
        cue: requireArchetypeFixture(AutoMovieArchetypeCue.create()),
        cueTable: requireArchetypeFixture(AutoMovieArchetypeCueTable.create()),
        skateboard: requireArchetypeFixture(AutoMovieArchetypeSkateboard.create()),
        ski: requireArchetypeFixture(AutoMovieArchetypeSki.create()),
        surfboard: requireArchetypeFixture(AutoMovieArchetypeSurfboard.create()),
      }),
    music: (): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject({
        ...archetypeCaptureKinds(
          "instrument",
          AutoMovieArchetypeInstrument.KINDS,
          (kind: AutoMovieArchetypeInstrument.Kind): AutoMovieArchetype =>
            requireArchetypeFixture(AutoMovieArchetypeInstrument.create({ kind })),
        ),
        ...archetypeCaptureKinds(
          "microphone",
          AutoMovieArchetypeMicrophone.KINDS,
          (kind: AutoMovieArchetypeMicrophone.Kind): AutoMovieArchetype =>
            requireArchetypeFixture(AutoMovieArchetypeMicrophone.create({ kind })),
        ),
      }),
  };
}
