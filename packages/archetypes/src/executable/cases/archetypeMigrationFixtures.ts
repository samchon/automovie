import { AutoMovieArchetypeEnvironmentRide } from "../../environments/AutoMovieArchetypeEnvironmentRide";
import { AutoMovieArchetypeSpace } from "../../environments/AutoMovieArchetypeSpace";
import { AutoMovieArchetypePanel } from "../../models/architecture/building/AutoMovieArchetypePanel";
import { AutoMovieArchetypeMixer } from "../../models/architecture/interior/AutoMovieArchetypeMixer";
import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import { AutoMovieArchetypeGarmentStorage } from "../../models/furniture/AutoMovieArchetypeGarmentStorage";
import { AutoMovieArchetypeWalker } from "../../models/props/equipment/AutoMovieArchetypeWalker";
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
      expectedBehavior:
        "Builds a carrier with turning flange and pilot exposing spin, mount, fastenerMount and liftMount.",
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
      expectedBehavior:
        "Grouped WheelService.createHub shares the underlying hub builder and exposes the same affordances as WheelHub.create.",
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
      expectedBehavior:
        "Storage furniture is counted separately from clothing construction and exposes rail and post contacts.",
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
      expectedBehavior:
        "Frameless double-swing opening declares empty installation mount, passage site and opposite-signed leaf hinges.",
    },
    {
      id: "mixer-composed",
      module: "models/architecture/interior/AutoMovieArchetypeMixer.ts",
      exportName: "AutoMovieArchetypeMixer",
      method: "compose",
      variant: "default",
      owner: "AC33",
      target: "AC33:Mixer.compose",
      sharedBuilder:
        "internal/part-templates/declareMixerPart.ts#declareMixerPart",
      create: () => AutoMovieArchetypeMixer.compose(),
      expectedAffordances: ["grip", "lift", "mount", "mouth", "tap"],
      expectedBehavior:
        "Deck mixer carries serial lift on an empty turning turret frame while keeping the spout mouth fixed.",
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
