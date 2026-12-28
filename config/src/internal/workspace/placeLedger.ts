/** Destination of each part of the place API until the move out of Archetypes. */
export const placeLedger = [
  ...calls("AutoMovieArchetypeEnvironment", "environments", "primitive", [
    "model", "passage", "terrain", "tree",
  ]),
  ...calls("AutoMovieArchetypeEnvironment", "environments", "template", [
    "building", "create", "lift",
  ]),
  ...calls("AutoMovieArchetypeEnvironmentFurnishing", "environments", "primitive", [
    "placementSet", "prop",
  ]),
  ...calls("AutoMovieArchetypeEnvironmentFurnishing", "environments", "template", [
    "furnishedRoom", "plannedRoom", "roomSpace",
  ]),
  ...calls("AutoMovieArchetypeEnvironmentFurnishing", "delete", "neither", [
    "bedroomKit", "bedroomSpace", "cafeKit", "cafeSpace", "gymKit", "gymSpace",
    "kitchenKit", "kitchenSpace", "livingRoomKit", "livingRoomSpace", "officeKit", "officeSpace",
  ]),
  ...calls("AutoMovieArchetypeEnvironmentRide", "archetypes", "neither", [
    "coasterCar", "coasterCarPart",
  ]),
  ...calls("AutoMovieArchetypeEnvironmentRide", "environments", "template", [
    "trackedRide", "trackedRideSpace",
  ]),
  ...calls("AutoMovieArchetypeSpace", "environments", "primitive", [
    "opening", "passage", "placement", "terrain",
  ]),
  ...calls("AutoMovieArchetypeSpace", "environments", "template", [
    "building", "compose", "lift",
  ]),
  ...calls("IAutoMovieArchetypeEnvironmentBuildingFootprint", "environments", "neither", [null]),
  ...calls("IAutoMovieArchetypeEnvironmentBuildingPoint", "environments", "neither", [null]),
  // The track takes a car from the caller. Its present built-in car becomes a separate filling.
  ...["trackedRide", "trackedRideSpace"].map((method) => ({
    key: "AutoMovieArchetypeEnvironmentRide." + method + "#car",
    owner: "archetypes", layer: "neither",
  } as const)),
  ...files("src/environments", "environments", "neither", [
    "index", "IAutoMovieArchetypeEnvironmentBuildingFootprint", "IAutoMovieArchetypeEnvironmentBuildingPoint",
    "AutoMovieArchetypeEnvironment", "AutoMovieArchetypeEnvironmentFurnishing",
    "AutoMovieArchetypeEnvironmentRide", "AutoMovieArchetypeSpace",
    "AutoMovieArchetypeEnvironment.building.test", "AutoMovieArchetypeEnvironment.create.test",
    "AutoMovieArchetypeEnvironment.model.test", "AutoMovieArchetypeEnvironment.passage.test",
    "AutoMovieArchetypeEnvironment.support.test", "AutoMovieArchetypeEnvironment.test",
    "AutoMovieArchetypeEnvironmentFurnishing.rooms.test", "AutoMovieArchetypeEnvironmentFurnishing.test",
    "AutoMovieArchetypeEnvironmentLift.test", "AutoMovieArchetypeEnvironmentRide.test",
    "AutoMovieArchetypeEnvironmentTerrain.test", "AutoMovieArchetypeSpace.test",
  ]),
  ...files("src/internal/environment-declaration", "environments", "primitive", [
    "BUILDING_FLOOR", "LIFT_FINISHES", "RIDE_PLATFORM", "RIDE_RAIL", "declareEnvironmentModel",
    "declareEnvironmentPassage", "declareRideSection", "finishOf", "finishOf.test",
  ]),
  ...files("src/internal/environment-declaration", "environments", "template", [
    "declareEnvironment", "declareEnvironmentBuilding", "declareEnvironmentLift",
    "declareEnvironmentRide", "shareModels", "shareModels.test",
  ]),
  ...files("src/internal/environment-declaration", "delete", "neither", [
    "declareBuildingDoor", "declareBuildingWindow", "declareTreeSpecies",
  ]),
  ...files("src/internal/ride-vehicles", "archetypes", "neither", [
    "COASTER_CAR_BUILD", "COASTER_CAR_COLORS", "COASTER_CAR_REFERENCE",
    "COASTER_CAR_UNITS", "coasterCarEnvironmentRideArchetype",
  ]),
  ...files("src/internal/room-furnishing", "delete", "neither", [
    "BEDROOM", "CAFE_ROOM", "GYM_ROOM", "KITCHEN", "LIVING_ROOM", "OFFICE_ROOM",
  ]),
  ...files("src/internal/room-furnishing", "environments", "neither", [
    "IRoomClearance", "ROOM_CLEARANCES",
  ]),
  ...files("src/internal/room-furnishing", "environments", "primitive", ["createEnvironmentProp"]),
  ...files("src/internal/room-furnishing", "environments", "template", ["declareFurnishing", "furnishPlan"]),
  ...files("src/internal/space-templates", "archetypes", "neither", ["declareCoasterCarPart"]),
  ...files("src/internal/space-templates", "delete", "neither", [
    "declareBedroomSpace", "declareCafeSpace", "declareGymSpace", "declareKitchenSpace",
    "declareLivingRoomSpace", "declareOfficeSpace", "refuseRoomGroup",
  ]),
  ...files("src/internal/space-templates", "environments", "template", [
    "composeSpace", "declareBuildingSpace", "declareLiftSpace", "declareRoomSpace", "declareTrackedRideSpace",
  ]),
  ...files("src/internal/space-templates", "environments", "primitive", [
    "SPACE_QUATERNIONS", "asPartUse", "declarePassageSpace", "declareRoomPlacementSet",
    "declareSpaceOpening", "declareSpacePlacement", "declareTerrainSpace", "spaceFrame", "spacePort",
  ]),
  ...files("src", "archetypes", "neither", [
    "index", "executable/subjects", "executable/cases/archetypeMigrationFixtures",
    "executable/cases/vehicleColors.test", "executable/cases/internal/collectCommittedPartFamilies",
    "models/vehicles/land/AutoMovieArchetypeWheelModule.test",
    "models/architecture/building/AutoMovieArchetypePanel.test",
    "internal/test/equipment-parts/assertPlantedOnGround",
  ]),
  ...files("src", "environments", "neither", [
    "executable/cases/modelWays.test", "executable/cases/internal/ROOM_INPUTS",
    "executable/internal/environmentCaptureSubjects", "executable/internal/environmentCaptureSubjects.test",
    "executable/internal/ENVIRONMENT_LAND_RECIPES", "internal/test/archetypes/compileEnvironment",
  ]),
  ...files("../motions/src/executable/cases/staged", "environments", "neither", [
    "composedPanel.test", "conveyanceCases",
  ]),
  ...statements("AutoMovieArchetypeEnvironment", [
    "create", "building", "lift", "passage", "model", "terrain", "tree",
  ]),
  ...statements("AutoMovieArchetypeEnvironmentFurnishing", [
    "IPlanModel.create", "prop", "cafeKit", "officeKit", "bedroomKit", "furnishedRoom",
    "plannedRoom", "gymKit", "kitchenKit", "livingRoomKit",
  ]),
  ...statements("AutoMovieArchetypeEnvironmentRide", ["coasterCar", "trackedRide"]),
];

type Owner = "archetypes" | "environments" | "delete";
type Layer = "primitive" | "template" | "neither";

function files(folder: string, owner: Owner, layer: Layer, names: string[]) {
  return names.map((name) => ({ key: folder + "/" + name + ".ts", owner, layer }));
}

function calls(name: string, owner: Owner, layer: Layer, methods: (string | null)[]) {
  return methods.map((method) => ({
    key: name + (method === null ? "" : "." + method), owner, layer,
  }));
}

function statements(name: string, methods: string[]) {
  const file = "predicate/environments/" + name + ".md";
  const clauses = ["environment-compiler-boundary", "no-hidden-calculation", "feature-promise-test"];
  return [file, ...methods.flatMap((method) => clauses.map((clause) =>
    file + "#src/environments/" + name + ".ts#" + name + "." + method + "#" + clause,
  ))].map((key) => ({ key, owner: "delete", layer: "neither" } as const));
}
