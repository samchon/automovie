import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeEquineGait } from "../../animals/AutoMovieArchetypeEquineGait";
import { AutoMovieArchetypeHorse } from "../../animals/AutoMovieArchetypeHorse";
import { AutoMovieArchetypeHorseRide } from "../../animals/AutoMovieArchetypeHorseRide";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeAppliance } from "../../architecture/AutoMovieArchetypeAppliance";
import { AutoMovieArchetypeDoor } from "../../architecture/AutoMovieArchetypeDoor";
import { AutoMovieArchetypeSanitary } from "../../architecture/AutoMovieArchetypeSanitary";
import { AutoMovieArchetypeWindow } from "../../architecture/AutoMovieArchetypeWindow";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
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
import { AutoMovieArchetypeInstrument } from "../../music/AutoMovieArchetypeInstrument";
import { AutoMovieArchetypeMicrophone } from "../../music/AutoMovieArchetypeMicrophone";
import { AutoMovieArchetypeFireRing } from "../../nature/AutoMovieArchetypeFireRing";
import { AutoMovieArchetypeRock } from "../../nature/AutoMovieArchetypeRock";
import { AutoMovieArchetypeTent } from "../../nature/AutoMovieArchetypeTent";
import { AutoMovieArchetypeTree } from "../../nature/AutoMovieArchetypeTree";
import { AutoMovieArchetypeBag } from "../../props/AutoMovieArchetypeBag";
import { AutoMovieArchetypeBox } from "../../props/AutoMovieArchetypeBox";
import { AutoMovieArchetypeCareItem } from "../../props/AutoMovieArchetypeCareItem";
import { AutoMovieArchetypeDevice } from "../../props/AutoMovieArchetypeDevice";
import { AutoMovieArchetypeDrinkware } from "../../props/AutoMovieArchetypeDrinkware";
import { AutoMovieArchetypeFood } from "../../props/AutoMovieArchetypeFood";
import { AutoMovieArchetypeLight } from "../../props/AutoMovieArchetypeLight";
import { AutoMovieArchetypeLongTool } from "../../props/AutoMovieArchetypeLongTool";
import { AutoMovieArchetypeMobilityAid } from "../../props/AutoMovieArchetypeMobilityAid";
import { AutoMovieArchetypeSmoking } from "../../props/AutoMovieArchetypeSmoking";
import { AutoMovieArchetypeStationery } from "../../props/AutoMovieArchetypeStationery";
import { AutoMovieArchetypeTableware } from "../../props/AutoMovieArchetypeTableware";
import { AutoMovieArchetypeTool } from "../../props/AutoMovieArchetypeTool";
import { AutoMovieArchetypeUmbrella } from "../../props/AutoMovieArchetypeUmbrella";
import { AutoMovieArchetypeVessel } from "../../props/AutoMovieArchetypeVessel";
import { AutoMovieArchetypeCue } from "../../sport/AutoMovieArchetypeCue";
import { AutoMovieArchetypeCueTable } from "../../sport/AutoMovieArchetypeCueTable";
import { AutoMovieArchetypeGoal } from "../../sport/AutoMovieArchetypeGoal";
import { AutoMovieArchetypeHighJump } from "../../sport/AutoMovieArchetypeHighJump";
import { AutoMovieArchetypePoolEdge } from "../../sport/AutoMovieArchetypePoolEdge";
import { AutoMovieArchetypeSkateboard } from "../../sport/AutoMovieArchetypeSkateboard";
import { AutoMovieArchetypeSki } from "../../sport/AutoMovieArchetypeSki";
import { AutoMovieArchetypeStick } from "../../sport/AutoMovieArchetypeStick";
import { AutoMovieArchetypeSurfboard } from "../../sport/AutoMovieArchetypeSurfboard";
import { AutoMovieArchetypeBicycle } from "../../vehicles/AutoMovieArchetypeBicycle";
import { AutoMovieArchetypeBoat } from "../../vehicles/AutoMovieArchetypeBoat";
import { AutoMovieArchetypeCar } from "../../vehicles/AutoMovieArchetypeCar";
import { AutoMovieArchetypeCart } from "../../vehicles/AutoMovieArchetypeCart";
import { AutoMovieArchetypeDeck } from "../../vehicles/AutoMovieArchetypeDeck";
import { AutoMovieArchetypeMotorcycle } from "../../vehicles/AutoMovieArchetypeMotorcycle";
import { AutoMovieArchetypeWheelchair } from "../../vehicles/AutoMovieArchetypeWheelchair";
import { AutoMovieArchetypeLongGun } from "../../weapons/AutoMovieArchetypeLongGun";
import { archetypeCaptureAnimals } from "./archetypeCaptureAnimals";
import { archetypeCaptureArmoury } from "./archetypeCaptureArmoury";
import { archetypeCaptureBreakage } from "./archetypeCaptureBreakage";
import { archetypeCaptureCarOpenings } from "./archetypeCaptureCarOpenings";
import { archetypeCaptureTrajectory } from "./archetypeCaptureTrajectory";
import { archetypeCaptureDogGaits } from "./archetypeCaptureDogGaits";
import { archetypeCaptureExtendedArmoury } from "./archetypeCaptureExtendedArmoury";
import { archetypeCaptureFixtures } from "./archetypeCaptureFixtures";
import { archetypeCaptureQuadrupeds } from "./archetypeCaptureQuadrupeds";
import { archetypeCaptureReferenceAnimals } from "./archetypeCaptureReferenceAnimals";
import { archetypeCaptureRest } from "./archetypeCaptureRest";
import { archetypeCaptureSubject } from "./archetypeCaptureSubject";
import { archetypeCaptureSupportProps } from "./archetypeCaptureSupportProps";

/*
 * The archetypes the capture subjects module draws, by subject name: subjects
 * that each hold every kind of a few related producers at the middle of their
 * bands (a family's props take three), one holding the articulated states a
 * visual check has to see, and one per ride.
 *
 * This is an inspection list, not a registry: nothing in the package reads it
 * but `subjects.ts`, and a production calls the producers themselves.
 * Returns: The subjects by name.
 */
export function archetypeCaptureCatalog(): Readonly<
  Record<string, archetypeCaptureCatalog.ISubject>
> {
  const door: ReturnType<typeof AutoMovieArchetypeDoor.create> =
    AutoMovieArchetypeDoor.create({ hardware: "lever" });
  const chest: ReturnType<typeof AutoMovieArchetypeStorage.create> =
    AutoMovieArchetypeStorage.create({
      kind: "chest",
    });
  const wardrobe: ReturnType<typeof AutoMovieArchetypeStorage.create> =
    AutoMovieArchetypeStorage.create({
      kind: "wardrobe",
    });
  const suitcase: ReturnType<typeof AutoMovieArchetypeBag.create> =
    AutoMovieArchetypeBag.create({
      kind: "suitcase",
    });
  const car: ReturnType<typeof AutoMovieArchetypeCar.create> =
    AutoMovieArchetypeCar.create({
      kind: "sedan",
    });
  const bicycle: ReturnType<typeof AutoMovieArchetypeBicycle.create> =
    AutoMovieArchetypeBicycle.create();
  const horse: ReturnType<typeof AutoMovieArchetypeHorse.create> =
    AutoMovieArchetypeHorse.create();
  const rings: ReturnType<typeof AutoMovieArchetypeStillRings.create> =
    AutoMovieArchetypeStillRings.create();
  const carbine: ReturnType<typeof AutoMovieArchetypeLongGun.create> =
    AutoMovieArchetypeLongGun.create({
      kind: "carbine",
    });

  // Each gait goes down one long straight, so a fixed side camera sees whole strides at the cruising speed.
  const gaits: Record<string, archetypeCaptureCatalog.ISubject> = {};
  for (const gait of AutoMovieArchetypeEquineGait.GAITS)
    gaits[`ride-horse-${gait}`] = archetypeCaptureSubject.moving(
      "horse",
      AutoMovieArchetypeHorseRide.ride(
        horse,
        {
          ...archetypeCaptureTrajectory,
          legs: [{ kind: "straight", length: 40 }],
          cruise: gait === "walk" ? 1.5 : gait === "trot" ? 4 : 6,
        },
        gait,
      ),
      horse,
    );
  return {
    drinkware: archetypeCaptureSubject.still(
      archetypeCaptureSubject.kinds(
        "drinkware",
        AutoMovieArchetypeDrinkware.KINDS,
        (kind: AutoMovieArchetypeDrinkware.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeDrinkware.create({ kind }),
      ),
    ),
    "small-props": archetypeCaptureSubject.still({
      ...archetypeCaptureSubject.kinds(
        "device",
        AutoMovieArchetypeDevice.KINDS,
        (kind: AutoMovieArchetypeDevice.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeDevice.create({ kind }),
      ),
      ...archetypeCaptureSubject.kinds(
        "smoking",
        AutoMovieArchetypeSmoking.KINDS,
        (kind: AutoMovieArchetypeSmoking.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeSmoking.create({ kind }),
      ),
      ...archetypeCaptureSubject.kinds(
        "stationery",
        AutoMovieArchetypeStationery.KINDS,
        (kind: AutoMovieArchetypeStationery.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeStationery.create({ kind }),
      ),
      ...archetypeCaptureSubject.kinds(
        "care",
        AutoMovieArchetypeCareItem.KINDS,
        (kind: AutoMovieArchetypeCareItem.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeCareItem.create({ kind }),
      ),
    }),
    "carried-props": archetypeCaptureSubject.still({
      ...archetypeCaptureSubject.kinds(
        "bag",
        AutoMovieArchetypeBag.KINDS,
        (kind: AutoMovieArchetypeBag.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeBag.create({ kind }),
      ),
      box: AutoMovieArchetypeBox.create(),
      ...archetypeCaptureSubject.kinds(
        "tool",
        AutoMovieArchetypeTool.KINDS,
        (kind: AutoMovieArchetypeTool.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeTool.create({ kind }),
      ),
      ...archetypeCaptureSubject.kinds(
        "longTool",
        AutoMovieArchetypeLongTool.KINDS,
        (kind: AutoMovieArchetypeLongTool.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeLongTool.create({ kind }),
      ),
    }),
    tableware: archetypeCaptureSubject.still({
      ...archetypeCaptureSubject.kinds(
        "tableware",
        AutoMovieArchetypeTableware.KINDS,
        (kind: AutoMovieArchetypeTableware.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeTableware.create({ kind }),
      ),
      ...archetypeCaptureSubject.kinds(
        "food",
        AutoMovieArchetypeFood.KINDS,
        (kind: AutoMovieArchetypeFood.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeFood.create({ kind }),
      ),
      ...archetypeCaptureSubject.kinds(
        "light",
        AutoMovieArchetypeLight.KINDS,
        (kind: AutoMovieArchetypeLight.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeLight.create({ kind }),
      ),
      umbrella: AutoMovieArchetypeUmbrella.create(),
      "umbrella-open": AutoMovieArchetypeUmbrella.create({ open: true }),
      ...archetypeCaptureSubject.kinds(
        "mobilityAid",
        AutoMovieArchetypeMobilityAid.KINDS,
        (kind: AutoMovieArchetypeMobilityAid.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeMobilityAid.create({ kind }),
      ),
      ...archetypeCaptureSubject.kinds(
        "vessel",
        AutoMovieArchetypeVessel.KINDS,
        (kind: AutoMovieArchetypeVessel.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeVessel.create({ kind }),
      ),
    }),
    seats: archetypeCaptureSubject.still(
      archetypeCaptureSubject.kinds(
        "seat",
        AutoMovieArchetypeSeat.KINDS,
        (kind: AutoMovieArchetypeSeat.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeSeat.create({ kind }),
      ),
    ),
    furniture: archetypeCaptureSubject.still({
      ...archetypeCaptureSubject.kinds(
        "bed",
        AutoMovieArchetypeBed.KINDS,
        (kind: AutoMovieArchetypeBed.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeBed.create({ kind }),
      ),
      ...archetypeCaptureSubject.kinds(
        "table",
        AutoMovieArchetypeTable.KINDS,
        (kind: AutoMovieArchetypeTable.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeTable.create({ kind }),
      ),
      ...archetypeCaptureSubject.kinds(
        "storage",
        AutoMovieArchetypeStorage.KINDS,
        (kind: AutoMovieArchetypeStorage.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeStorage.create({ kind }),
      ),
      ...archetypeCaptureSubject.kinds(
        "load",
        AutoMovieArchetypeLoad.KINDS,
        (kind: AutoMovieArchetypeLoad.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeLoad.create({ kind }),
      ),
      ...archetypeCaptureSubject.kinds(
        "barrel",
        AutoMovieArchetypeBarrel.KINDS,
        (kind: AutoMovieArchetypeBarrel.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeBarrel.create({ kind }),
      ),
      highChair: AutoMovieArchetypeHighChair.create(),
      lectern: AutoMovieArchetypeLectern.create(),
      console: AutoMovieArchetypeConsole.create(),
      safe: AutoMovieArchetypeSafe.create(),
      showcase: AutoMovieArchetypeShowcase.create(),
    }),
    ...archetypeCaptureFixtures(door),
    vehicles: archetypeCaptureSubject.still({
      ...archetypeCaptureSubject.kinds(
        "car",
        AutoMovieArchetypeCar.KINDS,
        (kind: AutoMovieArchetypeCar.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeCar.create({ kind }),
      ),
      bicycle,
      ...archetypeCaptureSubject.kinds(
        "motorcycle",
        AutoMovieArchetypeMotorcycle.KINDS,
        (kind: AutoMovieArchetypeMotorcycle.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeMotorcycle.create({ kind }),
      ),
      ...archetypeCaptureSubject.kinds(
        "cart",
        AutoMovieArchetypeCart.KINDS,
        (kind: AutoMovieArchetypeCart.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeCart.create({ kind }),
      ),
      ...archetypeCaptureSubject.kinds(
        "wheelchair",
        AutoMovieArchetypeWheelchair.KINDS,
        (kind: AutoMovieArchetypeWheelchair.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeWheelchair.create({ kind }),
      ),
      ...archetypeCaptureSubject.kinds(
        "boat",
        AutoMovieArchetypeBoat.KINDS,
        (kind: AutoMovieArchetypeBoat.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeBoat.create({ kind }),
      ),
      deck: AutoMovieArchetypeDeck.create(AutoMovieArchetypeDeck.REFERENCE),
    }),
    horse: archetypeCaptureSubject.still({ horse }),
    "balance-beam": archetypeCaptureSubject.still({
      beam: AutoMovieArchetypeBalanceBeam.create(),
    }),
    "still-rings": archetypeCaptureSubject.still({ rings }),
    "still-rings-posed": archetypeCaptureSubject.still({
      rings: rings.articulate({ leftPivot: -15, rightPivot: 30 }),
    }),
    "uneven-bars": archetypeCaptureSubject.still({
      bars: AutoMovieArchetypeUnevenBars.create(),
    }),
    "wooden-dummy": archetypeCaptureSubject.still({
      dummy: AutoMovieArchetypeWoodenDummy.create(),
    }),
    "rhythmic-ball": archetypeCaptureSubject.still({
      ball: AutoMovieArchetypeRhythmicBall.create(),
    }),
    nature: archetypeCaptureSubject.still({
      ...archetypeCaptureSubject.kinds(
        "rock",
        AutoMovieArchetypeRock.KINDS,
        (kind: AutoMovieArchetypeRock.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeRock.create({ kind }),
      ),
      ...archetypeCaptureSubject.kinds(
        "fireRing",
        AutoMovieArchetypeFireRing.KINDS,
        (kind: AutoMovieArchetypeFireRing.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeFireRing.create({ kind }),
      ),
      ...archetypeCaptureSubject.kinds(
        "tent",
        AutoMovieArchetypeTent.KINDS,
        (kind: AutoMovieArchetypeTent.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeTent.create({ kind }),
      ),
      ...archetypeCaptureSubject.kinds(
        "tree",
        AutoMovieArchetypeTree.KINDS,
        (kind: AutoMovieArchetypeTree.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeTree.create({ kind }),
      ),
    }),
    ...archetypeCaptureArmoury(),
    ...archetypeCaptureSupportProps(),
    ...archetypeCaptureBreakage(),
    ...archetypeCaptureExtendedArmoury(),
    ...archetypeCaptureCarOpenings(),
    ...archetypeCaptureAnimals(),
    ...archetypeCaptureDogGaits(),
    ...archetypeCaptureReferenceAnimals(),
    ...archetypeCaptureQuadrupeds(),
    ...archetypeCaptureRest(),
    articulated: archetypeCaptureSubject.still({
      "door-open": door.articulate({ hinge: 70, latch: 45 }),
      "door-sliding-open": AutoMovieArchetypeDoor.create({
        kind: "sliding",
      }).articulate({
        slide: 0.6,
      }),
      "chest-drawn": chest.articulate({ drawer2: 0.3, drawer3: 0.15 }),
      "wardrobe-open": wardrobe.articulate({ leftDoor: 95, rightDoor: 45 }),
      "suitcase-drawn": suitcase.articulate({
        telescope: suitcase.affordance("telescope").travel!,
      }),
      "window-open": AutoMovieArchetypeWindow.create({
        kind: "casement",
      }).articulate({
        sash: 60,
      }),
      "book-open": AutoMovieArchetypeStationery.create({
        kind: "book",
      }).articulate({
        hinge: 150,
      }),
      "car-doors-open": car.articulate({
        driverDoor: 65,
        passengerDoor: 30,
        wheel: 90,
      }),
      "bicycle-quarter": bicycle.articulate({ crank: 90 }),
      "toilet-lid-down": AutoMovieArchetypeSanitary.create({
        kind: "toilet",
      }).articulate({
        lid: AutoMovieArchetypeSanitary.LIFT,
      }),
      "fridge-open": AutoMovieArchetypeAppliance.create({
        kind: "refrigerator",
      }).articulate({
        fridgeDoor: 90,
      }),
      "carbine-extended": carbine.articulate({
        stock: carbine.affordance("stock").travel!,
      }),
    }),
    "sport-venues": archetypeCaptureSubject.still({
      "pole-vault": AutoMovieArchetypeHighJump.create({ kind: "poleVault" }),
      ...archetypeCaptureSubject.kinds(
        "poolEdge",
        AutoMovieArchetypePoolEdge.KINDS,
        (kind: AutoMovieArchetypePoolEdge.Kind): AutoMovieArchetype =>
          AutoMovieArchetypePoolEdge.create({ kind }),
      ),
      boxingGlove: AutoMovieArchetypeBoxingGlove.create(),
      heavyBag: AutoMovieArchetypeHeavyBag.create(),
      ...archetypeCaptureSubject.kinds(
        "goal",
        AutoMovieArchetypeGoal.KINDS,
        (kind: AutoMovieArchetypeGoal.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeGoal.create({ kind }),
      ),
      ...archetypeCaptureSubject.kinds(
        "stick",
        AutoMovieArchetypeStick.KINDS,
        (kind: AutoMovieArchetypeStick.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeStick.create({ kind }),
      ),
      cue: AutoMovieArchetypeCue.create(),
      cueTable: AutoMovieArchetypeCueTable.create(),
      skateboard: AutoMovieArchetypeSkateboard.create(),
      ski: AutoMovieArchetypeSki.create(),
      surfboard: AutoMovieArchetypeSurfboard.create(),
    }),
    music: archetypeCaptureSubject.still({
      ...archetypeCaptureSubject.kinds(
        "instrument",
        AutoMovieArchetypeInstrument.KINDS,
        (kind: AutoMovieArchetypeInstrument.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeInstrument.create({ kind }),
      ),
      ...archetypeCaptureSubject.kinds(
        "microphone",
        AutoMovieArchetypeMicrophone.KINDS,
        (kind: AutoMovieArchetypeMicrophone.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeMicrophone.create({ kind }),
      ),
    }),
    "ride-trolley": archetypeCaptureSubject.moving(
      "trolley",
      AutoMovieArchetypeRide.along(
        AutoMovieArchetypeCart.create({ kind: "trolley" }),
        {
          ...archetypeCaptureTrajectory,
          cruise: 1.3,
        },
      ),
    ),
    ...gaits,
  };
}

/*
 * Companion types of archetypeCaptureCatalog.
 */
export namespace archetypeCaptureCatalog {
  /*
   * One archetype drawn in a subject, under its own object name.
   */
  export interface IMember {
    /*
     * The object's name in the scene, the first segment of its parts' and
     * marks' paths.
     */
    name: string;

    /*
     * Immutable neutral model; quadruped sources enable independent rig
     * observations.
     */
    reference?: AutoMovieArchetype;

    /*
     * The archetype at a second of the subject's clock, and its root's
     * placement in the world when it moves.
     */
    at(seconds: number): IMemberAtResult;
  }

  /*
   * One drawn subject: its members, which the subjects module sets apart along
   * a diagonal when there are several.
   */
  export interface ISubject {
    /*
     * The archetypes drawn.
     */
    members: readonly IMember[];

    /*
     * Running time in seconds of a moving subject; absent for a still one.
     */
    duration?: number;

    /*
     * Named instants of a moving subject.
     */
    instants?: readonly ISubjectInstant[];
  }

  /** The result of `IMember.at`. */
  export interface IMemberAtResult {
    archetype: AutoMovieArchetype;
    placement?: IAutoMovieTransform;
    /*
     * Authored/solved terminal axis goals from this same sample, model
     * metres; absent when the consumer exposes none.
     */
    goals?: ReadonlyMap<
      AutoMovieArchetypeQuadrupedBody.Bone,
      IAutoMovieVector3
    >;
  }

  /** One element of `instants` of `ISubject`. */
  export interface ISubjectInstant {
    seconds: number;
    label: string;
  }
}
