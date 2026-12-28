import { AutoMovieArchetypeEnvironmentRide } from "../../environments/AutoMovieArchetypeEnvironmentRide";
import { AutoMovieArchetypeSpace } from "../../environments/AutoMovieArchetypeSpace";
import { AutoMovieArchetypePanel } from "../../models/architecture/building/AutoMovieArchetypePanel";
import { AutoMovieArchetypeMixer } from "../../models/architecture/interior/AutoMovieArchetypeMixer";
import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import { AutoMovieArchetypeGarmentStorage } from "../../models/furniture/AutoMovieArchetypeGarmentStorage";
import { AutoMovieArchetypeFireRing } from "../../models/nature/AutoMovieArchetypeFireRing";
import { AutoMovieArchetypeFlower } from "../../models/nature/AutoMovieArchetypeFlower";
import { AutoMovieArchetypeGrass } from "../../models/nature/AutoMovieArchetypeGrass";
import { AutoMovieArchetypeRock } from "../../models/nature/AutoMovieArchetypeRock";
import { AutoMovieArchetypeShrub } from "../../models/nature/AutoMovieArchetypeShrub";
import { AutoMovieArchetypeTent } from "../../models/nature/AutoMovieArchetypeTent";
import { AutoMovieArchetypeTree } from "../../models/nature/AutoMovieArchetypeTree";
import { AutoMovieArchetypeWalker } from "../../models/props/equipment/AutoMovieArchetypeWalker";
import { AutoMovieArchetypeAircraft } from "../../models/vehicles/air/AutoMovieArchetypeAircraft";
import { AutoMovieArchetypeHelicopter } from "../../models/vehicles/air/AutoMovieArchetypeHelicopter";
import { AutoMovieArchetypeSpacecraft } from "../../models/vehicles/air/AutoMovieArchetypeSpacecraft";
import { AutoMovieArchetypeWheelHub } from "../../models/vehicles/land/AutoMovieArchetypeWheelHub";
import { AutoMovieArchetypeWheelModule } from "../../models/vehicles/land/AutoMovieArchetypeWheelModule";
import { AutoMovieArchetypeWheelService } from "../../models/vehicles/land/AutoMovieArchetypeWheelService";
import type { IArchetypeMigrationFixture } from "./IArchetypeMigrationFixture";

/**
 * Independent executable migration fixtures covering representative public
 * archetype producers directly through their public exports, without loading
 * any family registry.
 */
export const archetypeMigrationFixtures: readonly IArchetypeMigrationFixture[] =
  [
    {
      id: "wheel-hub-direct",
      module: "models/vehicles/land/AutoMovieArchetypeWheelHub.ts",
      exportName: "AutoMovieArchetypeWheelHub",
      method: "create",
      variant: "default",
      owner: "AC31",
      target: "AC31:WheelHub",
      sharedBuilder:
        "internal/wheel-service/createWheelServiceHub.ts#createWheelServiceHub",
      create: () =>
        AutoMovieArchetypeWheelHub.create({
          mass: AutoMovieArchetypeWheelHub.REFERENCE.mass,
        }),
      expectedAffordances: ["fastenerMount", "liftMount", "mount", "spin"],
      expectedContacts: ["fastenerMount", "liftMount", "mount"],
      expectedControls: ["spin"],
      expectedBehavior:
        "Builds a carrier with turning flange and pilot exposing spin, mount, fastenerMount and liftMount.",
    },
    {
      id: "wheel-hub-part",
      module: "models/vehicles/land/AutoMovieArchetypeWheelHub.ts",
      exportName: "AutoMovieArchetypeWheelHub",
      method: "part",
      variant: "default",
      owner: "AC31",
      target: "AC31:WheelHub",
      sharedBuilder:
        "internal/part-templates/wheel-service/declareServiceHubPart.ts#declareServiceHubPart",
      create: () =>
        AutoMovieArchetypeWheelHub.part({
          mass: AutoMovieArchetypeWheelHub.REFERENCE.mass,
        }),
      expectedAffordances: ["base", "fastenerMount", "liftMount", "mount", "spin"],
      expectedContacts: ["base", "fastenerMount", "liftMount", "mount"],
      expectedControls: ["spin"],
      expectedBehavior:
        "Part hub preserves mount, fastenerMount, liftMount contacts and endless spin control.",
    },
    {
      id: "wheel-service-grouped-hub",
      module: "models/vehicles/land/AutoMovieArchetypeWheelService.ts",
      exportName: "AutoMovieArchetypeWheelService",
      method: "createHub",
      variant: "default",
      owner: "AC31",
      target: "AC31:WheelHub",
      sharedBuilder:
        "internal/wheel-service/createWheelServiceHub.ts#createWheelServiceHub",
      create: () =>
        AutoMovieArchetypeWheelService.createHub({
          mass: AutoMovieArchetypeWheelHub.REFERENCE.mass,
        }),
      expectedAffordances: ["fastenerMount", "liftMount", "mount", "spin"],
      expectedContacts: ["fastenerMount", "liftMount", "mount"],
      expectedControls: ["spin"],
      expectedBehavior:
        "Grouped WheelService.createHub shares the underlying hub builder and exposes the same affordances as WheelHub.create.",
    },
    {
      id: "wheel-service-part-hub",
      module: "models/vehicles/land/AutoMovieArchetypeWheelService.ts",
      exportName: "AutoMovieArchetypeWheelService",
      method: "partHub",
      variant: "default",
      owner: "AC31",
      target: "AC31:WheelHub",
      sharedBuilder:
        "internal/part-templates/wheel-service/declareServiceHubPart.ts#declareServiceHubPart",
      create: () =>
        AutoMovieArchetypeWheelService.partHub({
          mass: AutoMovieArchetypeWheelHub.REFERENCE.mass,
        }),
      expectedAffordances: ["base", "fastenerMount", "liftMount", "mount", "spin"],
      expectedContacts: ["base", "fastenerMount", "liftMount", "mount"],
      expectedControls: ["spin"],
      expectedBehavior:
        "Grouped WheelService.partHub shares declareServiceHubPart and exposes the same contacts and spin control as WheelHub.part.",
    },
    {
      id: "garment-storage-rack",
      module: "models/furniture/AutoMovieArchetypeGarmentStorage.ts",
      exportName: "AutoMovieArchetypeGarmentStorage",
      method: "create",
      variant: "kind=garmentRack",
      owner: "AC33",
      target: "AC33:GarmentStorage",
      sharedBuilder:
        "internal/garment-storage/createGarmentStorageArchetype.ts#createGarmentStorageArchetype",
      create: () =>
        AutoMovieArchetypeGarmentStorage.create({
          kind: "garmentRack",
          ...AutoMovieArchetypeGarmentStorage.REFERENCE.garmentRack,
        }),
      expectedAffordances: ["leftPost", "rail", "rightPost"],
      expectedContacts: ["leftPost", "rail", "rightPost"],
      expectedControls: [],
      expectedBehavior:
        "Storage furniture is counted separately from clothing construction and exposes rail and post contacts.",
    },
    {
      id: "garment-storage-rack-part",
      module: "models/furniture/AutoMovieArchetypeGarmentStorage.ts",
      exportName: "AutoMovieArchetypeGarmentStorage",
      method: "part",
      variant: "kind=garmentRack",
      owner: "AC33",
      target: "AC33:GarmentStorage",
      sharedBuilder:
        "internal/part-templates/furniture/declareGarmentStoragePart.ts#declareGarmentStoragePart",
      create: () =>
        AutoMovieArchetypeGarmentStorage.part({ kind: "garmentRack" }),
      expectedAffordances: ["base", "leftPost", "rail", "rightPost"],
      expectedContacts: ["base", "leftPost", "rail", "rightPost"],
      expectedControls: [],
      expectedBehavior:
        "Part garment rack preserves rail and post contacts separately from clothing construction.",
    },
    {
      id: "walker-standard",
      module: "models/props/equipment/AutoMovieArchetypeWalker.ts",
      exportName: "AutoMovieArchetypeWalker",
      method: "create",
      variant: "variant=standard",
      owner: "AC37",
      target: "AC37:Walker",
      sharedBuilder: null,
      create: () =>
        AutoMovieArchetypeWalker.create(
          {
            variant: "standard",
            ...AutoMovieArchetypeWalker.REFERENCE.standard,
          },
          7,
        ),
      expectedAffordances: [
        "leftFold",
        "leftGrip",
        "leftWheelSpin",
        "rightFold",
        "rightGrip",
        "rightWheelSpin",
        "tip",
      ],
      expectedContacts: ["leftGrip", "rightGrip", "tip"],
      expectedControls: [
        "leftFold",
        "leftWheelSpin",
        "rightFold",
        "rightWheelSpin",
      ],
      expectedBehavior:
        "Standard folding walker exposes grips, tip, side fold hinges and front wheel spin joints.",
    },
    {
      id: "walker-rollator",
      module: "models/props/equipment/AutoMovieArchetypeWalker.ts",
      exportName: "AutoMovieArchetypeWalker",
      method: "create",
      variant: "variant=rollator",
      owner: "AC37",
      target: "AC37:Walker",
      sharedBuilder: null,
      create: () =>
        AutoMovieArchetypeWalker.create({
          variant: "rollator",
          ...AutoMovieArchetypeWalker.REFERENCE.rollator,
        }),
      expectedAffordances: [
        "frontLeftSwivel",
        "frontLeftWheelSpin",
        "frontRightSwivel",
        "frontRightWheelSpin",
        "leftBrakeLever",
        "leftGrip",
        "rearLeftWheelSpin",
        "rearRightWheelSpin",
        "rightBrakeLever",
        "rightGrip",
        "seat",
        "seatFold",
        "tip",
      ],
      expectedContacts: ["leftGrip", "rightGrip", "seat", "tip"],
      expectedControls: [
        "frontLeftSwivel",
        "frontLeftWheelSpin",
        "frontRightSwivel",
        "frontRightWheelSpin",
        "leftBrakeLever",
        "rearLeftWheelSpin",
        "rearRightWheelSpin",
        "rightBrakeLever",
        "seatFold",
      ],
      expectedBehavior:
        "Rollator variant exposes seat, seatFold, brake levers, front swivels and four wheel spin joints.",
    },
    {
      id: "part-leaf-new-export",
      module: "models/core/AutoMovieArchetypePart.ts",
      exportName: "AutoMovieArchetypePart",
      method: "leaf",
      variant: "default",
      owner: "AC12",
      target: "AC12:Part.leaf",
      sharedBuilder: null,
      create: () =>
        AutoMovieArchetypePart.leaf({
          element: {
            shape: { type: "box", width: 0.2, height: 0.1, depth: 0.1 },
            weight: { type: "density", kgPerM3: 500 },
          },
          ports: {
            base: {
              frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
              accepts: "base",
            },
          },
        }),
      expectedAffordances: ["base"],
      expectedBehavior:
        "Newly introduced composable part leaf declaration exposes its authored ports directly.",
    },
    {
      id: "wheel-module-composed",
      module: "models/vehicles/land/AutoMovieArchetypeWheelModule.ts",
      exportName: "AutoMovieArchetypeWheelModule",
      method: "compose",
      variant: "wheelDetail=low",
      owner: "AC31",
      target: "AC31:WheelModule.compose",
      sharedBuilder:
        "internal/part-templates/declareWheelModulePart.ts#declareWheelModulePart",
      create: () => AutoMovieArchetypeWheelModule.compose(),
      expectedAffordances: ["base", "mark", "road", "spin"],
      expectedContacts: ["base", "mark", "road"],
      expectedControls: ["spin"],
      expectedBehavior:
        "Composable wheel module mounts wheel on rotating hub flange with single spin coordinate and rolling band.",
    },
    {
      id: "panel-double-swing",
      module: "models/architecture/building/AutoMovieArchetypePanel.ts",
      exportName: "AutoMovieArchetypePanel",
      method: "doubleSwing",
      variant: "default",
      owner: "AC32",
      target: "AC32:Panel.doubleSwing",
      sharedBuilder:
        "internal/part-templates/declareDoubleSwingPanelPart.ts#declareDoubleSwingPanelPart",
      create: () => AutoMovieArchetypePanel.doubleSwing(),
      expectedAffordances: [
        "leftPush",
        "leftSwing",
        "mount",
        "passage",
        "rightPush",
        "rightSwing",
      ],
      expectedContacts: ["leftPush", "mount", "passage", "rightPush"],
      expectedControls: ["leftSwing", "rightSwing"],
      expectedBehavior:
        "Frameless double-swing opening declares empty installation mount, passage site and opposite-signed leaf hinges.",
    },
    {
      id: "mixer-composed",
      module: "models/architecture/interior/AutoMovieArchetypeMixer.ts",
      exportName: "AutoMovieArchetypeMixer",
      method: "compose",
      variant: "material=brass",
      owner: "AC33",
      target: "AC33:Mixer.compose",
      sharedBuilder:
        "internal/part-templates/declareMixerPart.ts#declareMixerPart",
      create: () => AutoMovieArchetypeMixer.compose(),
      expectedAffordances: ["base", "grip", "lift", "mount", "mouth", "tap"],
      expectedContacts: ["base", "grip", "mount", "mouth"],
      expectedControls: ["lift", "tap"],
      expectedBehavior:
        "Deck mixer carries serial lift on an empty turning turret frame while keeping the spout mouth fixed.",
    },
    {
      id: "fire-ring-part",
      module: "models/nature/AutoMovieArchetypeFireRing.ts",
      exportName: "AutoMovieArchetypeFireRing",
      method: "part",
      variant: "kind=campground",
      owner: "AC34",
      target: "AC34:FireRing",
      sharedBuilder:
        "internal/nature-parts/declareFireRingPart.ts#declareFireRingPart",
      create: () => AutoMovieArchetypeFireRing.part(),
      expectedAffordances: ["base", "edge", "fire"],
      expectedBehavior:
        "A fire ring part keeps the edge and the fire of the created ring.",
    },
    {
      id: "flower-part",
      module: "models/nature/AutoMovieArchetypeFlower.ts",
      exportName: "AutoMovieArchetypeFlower",
      method: "part",
      variant: "default",
      owner: "AC34",
      target: "AC34:Flower",
      sharedBuilder:
        "internal/nature-parts/declareFlowerPart.ts#declareFlowerPart",
      create: () => AutoMovieArchetypeFlower.part(),
      expectedAffordances: [
        "base",
        "bloom",
        "stem",
        "stemBend",
        "stemBend2",
        "stemBend3",
      ],
      expectedBehavior:
        "A flower part leans on its stem, bows on its stem bend with two followers and names its bloom.",
    },
    {
      id: "grass-part",
      module: "models/nature/AutoMovieArchetypeGrass.ts",
      exportName: "AutoMovieArchetypeGrass",
      method: "part",
      variant: "default",
      owner: "AC34",
      target: "AC34:Grass",
      sharedBuilder:
        "internal/nature-parts/declareGrassPart.ts#declareGrassPart",
      create: () =>
        AutoMovieArchetypeGrass.part({ form: { blades: 2, culms: 1 } }),
      expectedAffordances: ["base", "blade0", "blade1", "culm0", "culm0Tip"],
      expectedBehavior:
        "A clump of grass leans each blade and each culm on a control of its own.",
    },
    {
      id: "rock-part",
      module: "models/nature/AutoMovieArchetypeRock.ts",
      exportName: "AutoMovieArchetypeRock",
      method: "part",
      variant: "kind=cobble",
      owner: "AC34",
      target: "AC34:Rock",
      sharedBuilder:
        "internal/nature-parts/declareRockPart.ts#declareRockPart",
      create: () => AutoMovieArchetypeRock.part(),
      expectedAffordances: ["base", "grip", "side", "top"],
      expectedBehavior:
        "A stone part keeps the grip, the side and the top of the created stone.",
    },
    {
      id: "shrub-part",
      module: "models/nature/AutoMovieArchetypeShrub.ts",
      exportName: "AutoMovieArchetypeShrub",
      method: "part",
      variant: "default",
      owner: "AC34",
      target: "AC34:Shrub",
      sharedBuilder:
        "internal/nature-parts/declareShrubPart.ts#declareShrubPart",
      create: () => AutoMovieArchetypeShrub.part({ form: { stems: 2 } }),
      expectedAffordances: [
        "base",
        "stem0",
        "stem0Heart",
        "stem1",
        "stem1Heart",
      ],
      expectedBehavior:
        "A shrub part leans each stem with its sector of the crown.",
    },
    {
      id: "tent-part",
      module: "models/nature/AutoMovieArchetypeTent.ts",
      exportName: "AutoMovieArchetypeTent",
      method: "part",
      variant: "kind=reliefFamily",
      owner: "AC34",
      target: "AC34:Tent",
      sharedBuilder:
        "internal/nature-parts/declareTentPart.ts#declareTentPart",
      create: () => AutoMovieArchetypeTent.part(),
      expectedAffordances: [
        "backDoor",
        "backInnerDoor",
        "backLeftFlap",
        "backLeftFlapEdge",
        "backLeftFlapSeam",
        "backRightFlap",
        "backRightFlapEdge",
        "backRightFlapSeam",
        "base",
        "frontDoor",
        "frontInnerDoor",
        "frontLeftFlap",
        "frontLeftFlapEdge",
        "frontLeftFlapSeam",
        "frontRightFlap",
        "frontRightFlapEdge",
        "frontRightFlapSeam",
        "inside",
      ],
      expectedBehavior:
        "A tent part opens four rigid flaps on hinges, each with a seam at its jamb and a free edge.",
    },
    {
      id: "tree-part",
      module: "models/nature/AutoMovieArchetypeTree.ts",
      exportName: "AutoMovieArchetypeTree",
      method: "part",
      variant: "kind=whiteOak",
      owner: "AC34",
      target: "AC34:Tree",
      sharedBuilder:
        "internal/nature-parts/declareTreePart.ts#declareTreePart",
      create: () => AutoMovieArchetypeTree.part({ branches: 1 }),
      expectedAffordances: [
        "base",
        "bole",
        "branch0",
        "branch0Bend",
        "branch0Tip",
        "crownTop",
        "seat0",
        "trunk",
      ],
      expectedBehavior:
        "A tree part keeps its trunk and its bole, and each lower branch its bar and its seat.",
    },
    {
      id: "aircraft-part",
      module: "models/vehicles/air/AutoMovieArchetypeAircraft.ts",
      exportName: "AutoMovieArchetypeAircraft",
      method: "part",
      variant: "default",
      owner: "AC31",
      target: "AC31:Aircraft",
      sharedBuilder:
        "internal/part-templates/air/declareAircraftPart.ts#declareAircraftPart",
      create: () => AutoMovieArchetypeAircraft.part(),
      expectedAffordances: [
        "base",
        "elevator",
        "elevatorEdge",
        "flapKnob",
        "flapLever",
        "leftAileron",
        "leftAileronEdge",
        "leftColumn",
        "leftDoor",
        "leftDoorGrip",
        "leftDoorPull",
        "leftDoorRelease",
        "leftFlap",
        "leftFlapEdge",
        "leftPedal",
        "leftSeat",
        "leftSeatLeftPedal",
        "leftSeatRightPedal",
        "leftSillEdge",
        "leftWheel",
        "leftWheelMark",
        "leftWheelRoad",
        "leftYoke",
        "leftYokeLeftGrip",
        "leftYokeRightGrip",
        "noseSteer",
        "noseWheel",
        "noseWheelMark",
        "noseWheelRoad",
        "propeller",
        "propellerTip",
        "rightAileron",
        "rightAileronEdge",
        "rightColumn",
        "rightDoor",
        "rightDoorGrip",
        "rightDoorPull",
        "rightDoorRelease",
        "rightFlap",
        "rightFlapEdge",
        "rightPedal",
        "rightSeat",
        "rightSeatLeftPedal",
        "rightSeatRightPedal",
        "rightSillEdge",
        "rightWheel",
        "rightWheelMark",
        "rightWheelRoad",
        "rightYoke",
        "rightYokeLeftGrip",
        "rightYokeRightGrip",
        "rudder",
        "rudderEdge",
        "throttle",
        "throttleKnob",
      ],
      expectedBehavior:
        "An aircraft part keeps every contact and control of the created aircraft and names the edge of each flight surface.",
    },
    {
      id: "helicopter-part",
      module: "models/vehicles/air/AutoMovieArchetypeHelicopter.ts",
      exportName: "AutoMovieArchetypeHelicopter",
      method: "part",
      variant: "default",
      owner: "AC31",
      target: "AC31:Helicopter",
      sharedBuilder:
        "internal/part-templates/air/declareHelicopterPart.ts#declareHelicopterPart",
      create: () => AutoMovieArchetypeHelicopter.part(),
      expectedAffordances: [
        "base",
        "cyclicPitch",
        "cyclicRoll",
        "leftCollective",
        "leftCollectiveGrip",
        "leftCyclicGrip",
        "leftFrontDoor",
        "leftFrontDoorGrip",
        "leftFrontDoorPull",
        "leftFrontDoorRelease",
        "leftFrontSeat",
        "leftFrontSillEdge",
        "leftPedal",
        "leftRearDoor",
        "leftRearDoorGrip",
        "leftRearDoorPull",
        "leftRearDoorRelease",
        "leftRearSeat",
        "leftRearSillEdge",
        "leftSeatLeftPedal",
        "leftSeatRightPedal",
        "mainBlade0",
        "mainBlade0Edge",
        "mainBlade0Tip",
        "mainBlade1",
        "mainBlade1Edge",
        "mainBlade1Tip",
        "mainRotor",
        "rightCollective",
        "rightCollectiveGrip",
        "rightCyclicGrip",
        "rightFrontDoor",
        "rightFrontDoorGrip",
        "rightFrontDoorPull",
        "rightFrontDoorRelease",
        "rightFrontSeat",
        "rightFrontSillEdge",
        "rightPedal",
        "rightRearDoor",
        "rightRearDoorGrip",
        "rightRearDoorPull",
        "rightRearDoorRelease",
        "rightRearSeat",
        "rightRearSillEdge",
        "rightSeatLeftPedal",
        "rightSeatRightPedal",
        "tailBlade0",
        "tailBlade0Edge",
        "tailBlade0Tip",
        "tailBlade1",
        "tailBlade1Edge",
        "tailBlade1Tip",
        "tailRotor",
      ],
      expectedBehavior:
        "A helicopter part keeps every contact and control of the created helicopter and gives each blade a control, a tip and an edge.",
    },
    {
      id: "spacecraft-part",
      module: "models/vehicles/air/AutoMovieArchetypeSpacecraft.ts",
      exportName: "AutoMovieArchetypeSpacecraft",
      method: "part",
      variant: "walkway=true",
      owner: "AC31",
      target: "AC31:Spacecraft",
      sharedBuilder:
        "internal/part-templates/air/declareSpacecraftPart.ts#declareSpacecraftPart",
      create: () => AutoMovieArchetypeSpacecraft.part({ walkway: true }),
      expectedAffordances: [
        "aftHandrail",
        "attitudeGrip",
        "attitudePitch",
        "attitudeRoll",
        "base",
        "boardingGrip",
        "boardingHatch",
        "boardingMouth",
        "boardingWalkway",
        "cabinTop",
        "controlConsole",
        "crewSeat",
        "forwardHandrail",
        "hatchEdge",
        "thrust",
        "thrustGrip",
      ],
      expectedBehavior:
        "A spacecraft part keeps every contact and control of the created craft and names the free edge of its hatch.",
    },
    {
      id: "coaster-car-part",
      module: "environments/AutoMovieArchetypeEnvironmentRide.ts",
      exportName: "AutoMovieArchetypeEnvironmentRide",
      method: "coasterCarPart",
      variant: "restraint=true",
      owner: "AC39",
      target: "AC39:EnvironmentRide.coasterCarPart",
      sharedBuilder:
        "internal/space-templates/declareCoasterCarPart.ts#declareCoasterCarPart",
      create: () =>
        AutoMovieArchetypeEnvironmentRide.coasterCarPart({
          mass: 320,
          restraint: true,
        }),
      expectedAffordances: [
        "base",
        "boarding",
        "floorCenter",
        "frontLeftRail",
        "frontLeftSpin",
        "frontRightRail",
        "frontRightSpin",
        "rearLeftRail",
        "rearLeftSpin",
        "rearRightRail",
        "rearRightSpin",
        "restraint",
        "restraintBar",
        "restraintRelease",
        "seat",
      ],
      expectedBehavior:
        "Composable coaster car assembly exposes base, seat, boarding, four wheel hinges/bands and latched lap-bar restraint.",
    },
    {
      id: "tracked-ride-space",
      module: "environments/AutoMovieArchetypeEnvironmentRide.ts",
      exportName: "AutoMovieArchetypeEnvironmentRide",
      method: "trackedRideSpace",
      variant: "default",
      owner: "AC39",
      target: "AC39:EnvironmentRide.trackedRideSpace",
      sharedBuilder:
        "internal/space-templates/declareTrackedRideSpace.ts#declareTrackedRideSpace",
      create: () =>
        AutoMovieArchetypeEnvironmentRide.trackedRideSpace({
          id: "coaster",
          path: {
            points: [
              { x: 0, y: 0, z: 0 },
              { x: 0, y: 0, z: 20 },
            ],
            join: "straight",
          },
          rail: { gauge: 1.2, width: 0.1, height: 0.12 },
          platform: { length: 3, width: 1.5, thickness: 0.18 },
          cars: [
            {
              id: "carrier",
              frame: { xyz: [0, 0, 4], xyzw: [0, 0, 0, 1] },
              rest: 4,
            },
          ],
          stations: [
            {
              id: "platform",
              frame: { xyz: [1.4, 0, 5], xyzw: [0, 0, 0, 1] },
            },
          ],
        }),
      expectedAffordances: ["carrier", "stops/platform"],
      expectedBehavior:
        "Tracked ride space places each ride car once by literal id for single-ownership staging replacement.",
    },
    {
      id: "space-compose-building",
      module: "environments/AutoMovieArchetypeSpace.ts",
      exportName: "AutoMovieArchetypeSpace",
      method: "compose",
      variant: "default",
      owner: "AC15",
      target: "AC15:Space.compose",
      sharedBuilder:
        "internal/space-templates/composeSpace.ts#composeSpace",
      create: () =>
        AutoMovieArchetypeSpace.compose({
          id: "room",
          places: [
            AutoMovieArchetypeSpace.placement(
              "door",
              AutoMovieArchetypePanel.doubleSwing(),
              { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
            ),
          ],
        }),
      expectedAffordances: ["door"],
      expectedBehavior:
        "Reusable space composition accepts part placements and nested child spaces independently of part slots.",
    },
  ];
