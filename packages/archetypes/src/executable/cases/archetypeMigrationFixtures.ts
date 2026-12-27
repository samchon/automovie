import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import { AutoMovieArchetypeGarmentStorage } from "../../models/furniture/AutoMovieArchetypeGarmentStorage";
import { AutoMovieArchetypeWalker } from "../../models/props/equipment/AutoMovieArchetypeWalker";
import { AutoMovieArchetypeWheelHub } from "../../models/vehicles/land/AutoMovieArchetypeWheelHub";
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
  ];
