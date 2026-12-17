import type { IAutoMovieResult } from "@automovie/interface";

import { AutoMovieArchetypeFish } from "../../animals/aquatic/AutoMovieArchetypeFish";
import { AutoMovieArchetypeQuadruped } from "../../animals/domestic/AutoMovieArchetypeQuadruped";
import { AutoMovieArchetypeEquineGait } from "../../animals/equine/AutoMovieArchetypeEquineGait";
import { AutoMovieArchetypeHorse } from "../../animals/equine/AutoMovieArchetypeHorse";
import { AutoMovieArchetypeBird } from "../../animals/wildlife/AutoMovieArchetypeBird";
import { AutoMovieArchetypeInsect } from "../../animals/wildlife/AutoMovieArchetypeInsect";
import { AutoMovieArchetypeSnake } from "../../animals/wildlife/AutoMovieArchetypeSnake";
import { AutoMovieArchetypeDoor } from "../../architecture/building/AutoMovieArchetypeDoor";
import { AutoMovieArchetypeWindow } from "../../architecture/building/AutoMovieArchetypeWindow";
import { AutoMovieArchetypeAppliance } from "../../architecture/interior/AutoMovieArchetypeAppliance";
import { AutoMovieArchetypeSanitary } from "../../architecture/interior/AutoMovieArchetypeSanitary";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";
import { AutoMovieArchetypeBarrel } from "../../furniture/AutoMovieArchetypeBarrel";
import { AutoMovieArchetypeBed } from "../../furniture/AutoMovieArchetypeBed";
import { AutoMovieArchetypeConsole } from "../../furniture/AutoMovieArchetypeConsole";
import { AutoMovieArchetypeHighChair } from "../../furniture/AutoMovieArchetypeHighChair";
import { AutoMovieArchetypeLectern } from "../../furniture/AutoMovieArchetypeLectern";
import { AutoMovieArchetypeLoad } from "../../furniture/AutoMovieArchetypeLoad";
import { AutoMovieArchetypeSafe } from "../../furniture/AutoMovieArchetypeSafe";
import { AutoMovieArchetypeSeat } from "../../furniture/AutoMovieArchetypeSeat";
import { AutoMovieArchetypeShowcase } from "../../furniture/AutoMovieArchetypeShowcase";
import { AutoMovieArchetypeStorage } from "../../furniture/AutoMovieArchetypeStorage";
import { AutoMovieArchetypeTable } from "../../furniture/AutoMovieArchetypeTable";
import { AutoMovieArchetypeBalanceBeam } from "../../gym/AutoMovieArchetypeBalanceBeam";
import { AutoMovieArchetypeBoxingGlove } from "../../gym/AutoMovieArchetypeBoxingGlove";
import { AutoMovieArchetypeHeavyBag } from "../../gym/AutoMovieArchetypeHeavyBag";
import { AutoMovieArchetypeRhythmicBall } from "../../gym/AutoMovieArchetypeRhythmicBall";
import { AutoMovieArchetypeStillRings } from "../../gym/AutoMovieArchetypeStillRings";
import { AutoMovieArchetypeUnevenBars } from "../../gym/AutoMovieArchetypeUnevenBars";
import { AutoMovieArchetypeWoodenDummy } from "../../gym/AutoMovieArchetypeWoodenDummy";
import { readArchetypeOperation } from "../../internal/seeded-parameters/readArchetypeOperation";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeInstrument } from "../../music/AutoMovieArchetypeInstrument";
import { AutoMovieArchetypeMicrophone } from "../../music/AutoMovieArchetypeMicrophone";
import { AutoMovieArchetypeFireRing } from "../../nature/AutoMovieArchetypeFireRing";
import { AutoMovieArchetypeFlower } from "../../nature/AutoMovieArchetypeFlower";
import { AutoMovieArchetypeGrass } from "../../nature/AutoMovieArchetypeGrass";
import { AutoMovieArchetypeRock } from "../../nature/AutoMovieArchetypeRock";
import { AutoMovieArchetypeShrub } from "../../nature/AutoMovieArchetypeShrub";
import { AutoMovieArchetypeTent } from "../../nature/AutoMovieArchetypeTent";
import { AutoMovieArchetypeTree } from "../../nature/AutoMovieArchetypeTree";
import { AutoMovieArchetypeBag } from "../../props/container/AutoMovieArchetypeBag";
import { AutoMovieArchetypeBox } from "../../props/container/AutoMovieArchetypeBox";
import { AutoMovieArchetypeDrinkware } from "../../props/container/AutoMovieArchetypeDrinkware";
import { AutoMovieArchetypeVessel } from "../../props/container/AutoMovieArchetypeVessel";
import { AutoMovieArchetypeCareItem } from "../../props/equipment/AutoMovieArchetypeCareItem";
import { AutoMovieArchetypeCord } from "../../props/equipment/AutoMovieArchetypeCord";
import { AutoMovieArchetypeHandcuffs } from "../../props/equipment/AutoMovieArchetypeHandcuffs";
import { AutoMovieArchetypeMobilityAid } from "../../props/equipment/AutoMovieArchetypeMobilityAid";
import { AutoMovieArchetypeSmoking } from "../../props/equipment/AutoMovieArchetypeSmoking";
import { AutoMovieArchetypeStationery } from "../../props/equipment/AutoMovieArchetypeStationery";
import { AutoMovieArchetypeCloth } from "../../props/household/AutoMovieArchetypeCloth";
import { AutoMovieArchetypeFood } from "../../props/household/AutoMovieArchetypeFood";
import { AutoMovieArchetypeLight } from "../../props/household/AutoMovieArchetypeLight";
import { AutoMovieArchetypeTableware } from "../../props/household/AutoMovieArchetypeTableware";
import { AutoMovieArchetypeUmbrella } from "../../props/household/AutoMovieArchetypeUmbrella";
import { AutoMovieArchetypeDevice } from "../../props/instrument/AutoMovieArchetypeDevice";
import { AutoMovieArchetypeLongTool } from "../../props/tool/AutoMovieArchetypeLongTool";
import { AutoMovieArchetypeTool } from "../../props/tool/AutoMovieArchetypeTool";
import { AutoMovieArchetypeCueTable } from "../../sport/court/AutoMovieArchetypeCueTable";
import { AutoMovieArchetypeCue } from "../../sport/equipment/AutoMovieArchetypeCue";
import { AutoMovieArchetypeHighJump } from "../../sport/equipment/AutoMovieArchetypeHighJump";
import { AutoMovieArchetypeSkateboard } from "../../sport/equipment/AutoMovieArchetypeSkateboard";
import { AutoMovieArchetypeSki } from "../../sport/equipment/AutoMovieArchetypeSki";
import { AutoMovieArchetypeStick } from "../../sport/equipment/AutoMovieArchetypeStick";
import { AutoMovieArchetypeSurfboard } from "../../sport/equipment/AutoMovieArchetypeSurfboard";
import { AutoMovieArchetypeGoal } from "../../sport/field/AutoMovieArchetypeGoal";
import { AutoMovieArchetypePoolEdge } from "../../sport/field/AutoMovieArchetypePoolEdge";
import { AutoMovieArchetypeAircraft } from "../../vehicles/air/AutoMovieArchetypeAircraft";
import { AutoMovieArchetypeHelicopter } from "../../vehicles/air/AutoMovieArchetypeHelicopter";
import { AutoMovieArchetypeBicycle } from "../../vehicles/land/AutoMovieArchetypeBicycle";
import { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";
import { AutoMovieArchetypeCart } from "../../vehicles/land/AutoMovieArchetypeCart";
import { AutoMovieArchetypeMotorcycle } from "../../vehicles/land/AutoMovieArchetypeMotorcycle";
import { AutoMovieArchetypeWheelchair } from "../../vehicles/land/AutoMovieArchetypeWheelchair";
import { AutoMovieArchetypeBoat } from "../../vehicles/water/AutoMovieArchetypeBoat";
import { AutoMovieArchetypeDeck } from "../../vehicles/water/AutoMovieArchetypeDeck";
import { AutoMovieArchetypeLongGun } from "../../weapons/AutoMovieArchetypeLongGun";
import { PLANT_FOCUS_READERS } from "./PLANT_FOCUS_READERS";
import { archetypeCaptureAnimals } from "./archetypeCaptureAnimals";
import { archetypeCaptureArmoury } from "./archetypeCaptureArmoury";
import { archetypeCaptureBreakage } from "./archetypeCaptureBreakage";
import { archetypeCaptureCarOpenings } from "./archetypeCaptureCarOpenings";
import { archetypeCaptureDogGaits } from "./archetypeCaptureDogGaits";
import { archetypeCaptureExtendedArmoury } from "./archetypeCaptureExtendedArmoury";
import { archetypeCaptureFixtures } from "./archetypeCaptureFixtures";
import { archetypeCaptureQuadrupeds } from "./archetypeCaptureQuadrupeds";
import { archetypeCaptureReferenceAnimals } from "./archetypeCaptureReferenceAnimals";
import { archetypeCaptureRest } from "./archetypeCaptureRest";
import { archetypeCaptureSupportProps } from "./archetypeCaptureSupportProps";
import { archetypeCaptureTrajectory } from "./archetypeCaptureTrajectory";
import type { ArchetypeCaptureSubjectFactory } from "./capture-subjects/ArchetypeCaptureSubjectFactory";
import type { IArchetypeCaptureSubject } from "./capture-subjects/IArchetypeCaptureSubject";
import { archetypeCaptureKinds } from "./capture-subjects/archetypeCaptureKinds";
import { createMovingArchetypeCaptureSubject } from "./capture-subjects/createMovingArchetypeCaptureSubject";
import { createStillArchetypeCaptureSubject } from "./capture-subjects/createStillArchetypeCaptureSubject";

/**
 * The archetypes the capture subjects module draws, by subject name: subjects
 * that each hold every kind of a few related producers at the middle of their
 * bands (a family's props take three), one holding the articulated states a
 * visual check has to see, and one per ride.
 *
 * This is an inspection list, not a registry: nothing in the package reads it
 * but `subjects.ts`, and a production calls the producers themselves.
 *
 * @returns The subjects by name.
 */
export function archetypeCaptureCatalog(): Readonly<
  Record<string, ArchetypeCaptureSubjectFactory>
> {
  // Each gait goes down one long straight, so a fixed side camera sees whole strides at the cruising speed.
  const gaits: Record<string, ArchetypeCaptureSubjectFactory> = {};
  for (const gait of AutoMovieArchetypeEquineGait.GAITS)
    gaits[`ride-horse-${gait}`] = (): IArchetypeCaptureSubject => {
    const horse: Extract<ReturnType<typeof AutoMovieArchetypeHorse.create>, IAutoMovieResult.ISuccess<unknown>>["value"] =
        requireArchetypeFixture(AutoMovieArchetypeHorse.create());
    return createMovingArchetypeCaptureSubject(
        "horse",
        readArchetypeOperation(AutoMovieArchetypeQuadruped.ride(
          horse,
          {
            ...archetypeCaptureTrajectory,
            legs: [{ kind: "straight", length: 40 }],
            cruise: gait === "walk" ? 1.5 : gait === "trot" ? 4 : 6,
          },
          gait,
        )),
        horse,
      );
  };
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
        "light-pendant": AutoMovieArchetypeFrame.upright({ x: 0, y: 2.4, z: 0 }),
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
            requireArchetypeFixture(AutoMovieArchetypeCart.create({ kind })),
        ),
        ...archetypeCaptureKinds(
          "wheelchair",
          AutoMovieArchetypeWheelchair.KINDS,
          (kind: AutoMovieArchetypeWheelchair.Kind): AutoMovieArchetype =>
            requireArchetypeFixture(AutoMovieArchetypeWheelchair.create({ kind })),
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
      }, {}, PLANT_FOCUS_READERS.flower),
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
      }, {}, PLANT_FOCUS_READERS.grass),
    // The boxwood, and its stems bent 10 degrees toward +Z.
    shrub: (): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject({
        shrub: requireArchetypeFixture(AutoMovieArchetypeShrub.create()),
        "shrub-bent": requireArchetypeFixture(requireArchetypeFixture(AutoMovieArchetypeShrub.create()).articulate({
          stem0: 10,
          stem1: 10,
          stem2: 10,
        })),
      }, {}, PLANT_FOCUS_READERS.shrub),
    // Every tree as it stands, and the oak with the lower branches that give it forks.
    trees: (): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject({
        ...archetypeCaptureKinds(
          "tree",
          AutoMovieArchetypeTree.KINDS,
          (kind: AutoMovieArchetypeTree.Kind): AutoMovieArchetype =>
            requireArchetypeFixture(AutoMovieArchetypeTree.create({ kind })),
        ),
        "tree-branched": requireArchetypeFixture(AutoMovieArchetypeTree.create({ kind: "whiteOak", branches: 3 })),
      }, {}, PLANT_FOCUS_READERS.tree),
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
    ...archetypeCaptureSupportProps(),
    ...archetypeCaptureBreakage(),
    ...archetypeCaptureExtendedArmoury(),
    "car-rear-openings": archetypeCaptureCarOpenings,
    "animal-skeleton": archetypeCaptureAnimals,
    ...archetypeCaptureDogGaits(),
    ...archetypeCaptureReferenceAnimals(),
    ...archetypeCaptureQuadrupeds(),
    ...archetypeCaptureRest(),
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
    "ride-trolley": (): IArchetypeCaptureSubject => createMovingArchetypeCaptureSubject(
      "trolley",
      readArchetypeOperation(AutoMovieArchetypeRide.along(
        requireArchetypeFixture(AutoMovieArchetypeCart.create({ kind: "trolley" })),
        {
          ...archetypeCaptureTrajectory,
          cruise: 1.3,
        },
      )),
    ),
    ...gaits,
  };
}
