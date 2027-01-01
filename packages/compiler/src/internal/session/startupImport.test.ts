import type { IAutoMovieDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import type { IAutoMovieCompilerGenerator } from "../../session";
import { AutoMovieCompiler } from "../../AutoMovieCompiler";

const state = vi.hoisted(() => {
  const loaded: string[] = [];
  const installs: string[] = [];
  let stub: unknown;
  stub = new Proxy(function () {}, {
    get: (_target, property) => {
      if (property === Symbol.toPrimitive) return () => "";
      if (property === "then") return undefined;
      return stub;
    },
    apply: () => stub,
    construct: () => stub,
  });
  const moduleStub = (names: readonly string[]) =>
    Object.fromEntries(names.map((name) => [name, stub]));
  return { loaded, installs, moduleStub };
});

vi.mock("@automovie/geometry", () => {
  state.loaded.push("@automovie/geometry");
  return state.moduleStub([
    "AutoMovieGeometryCanonicalJson", "AutoMovieGeometryCaptureRecord", "AutoMovieGeometryCubicPieceOperations", "AutoMovieGeometryEnvironment", "AutoMovieGeometryGarment", "AutoMovieGeometryGravity", "AutoMovieGeometryMath", "AutoMovieGeometryMeshBuildingOperations", "AutoMovieGeometryMeshReduction", "AutoMovieGeometryMeshTopologyOperations", "AutoMovieGeometryModel", "AutoMovieGeometryPartLaws", "AutoMovieGeometryPartTolerance", "AutoMovieGeometryPhysics", "AutoMovieGeometryPicture", "AutoMovieGeometryPlainContentOperations", "AutoMovieGeometryPrimitiveMeshingOperations", "AutoMovieGeometryQuaternion", "AutoMovieGeometryRandom", "AutoMovieGeometryRigPoseOperations", "AutoMovieGeometryRigidTransform", "AutoMovieGeometrySkinKeys", "AutoMovieGeometrySkinning", "AutoMovieGeometryText", "AutoMovieGeometryTextDigest", "AutoMovieGeometryTransform", "AutoMovieGeometryValidationDiagnosticsOperations", "AutoMovieGeometryViolationCollector",
  ]);
});
vi.mock("@automovie/film", () => {
  state.loaded.push("@automovie/film");
  return state.moduleStub([
    "AutoMovieFilmCheckJudging", "AutoMovieFilmOperations", "AutoMovieFilmPresentation",
  ]);
});
vi.mock("@automovie/human", () => {
  state.loaded.push("@automovie/human");
  return state.moduleStub([
    "AutoMovieHumanModel",
  ]);
});
vi.mock("@automovie/kinematics", () => {
  state.loaded.push("@automovie/kinematics");
  return state.moduleStub([
    "AutoMovieKinematicsApproachLaying", "AutoMovieKinematicsBaseChecking", "AutoMovieKinematicsBaseLaying", "AutoMovieKinematicsClearanceMeasuring", "AutoMovieKinematicsClipFitting", "AutoMovieKinematicsContactPlacing", "AutoMovieKinematicsContactReading", "AutoMovieKinematicsControlLimits", "AutoMovieKinematicsCoordinateTolerance", "AutoMovieKinematicsEasedStep", "AutoMovieKinematicsFindingPlacing", "AutoMovieKinematicsFrameReading", "AutoMovieKinematicsHolderReading", "AutoMovieKinematicsLoadReading", "AutoMovieKinematicsLooseStopping", "AutoMovieKinematicsMassMovement", "AutoMovieKinematicsMassSupport", "AutoMovieKinematicsMomentTimes", "AutoMovieKinematicsMotion", "AutoMovieKinematicsMotionBounding", "AutoMovieKinematicsMotionFolding", "AutoMovieKinematicsMotionPlaying", "AutoMovieKinematicsMotionWriting", "AutoMovieKinematicsOpeningClearance", "AutoMovieKinematicsPathLaying", "AutoMovieKinematicsPathPlaying", "AutoMovieKinematicsPathTiming", "AutoMovieKinematicsPhaseCut", "AutoMovieKinematicsPoseJoining", "AutoMovieKinematicsPoseSolve", "AutoMovieKinematicsReach", "AutoMovieKinematicsReportLocating", "AutoMovieKinematicsRigAdmission", "AutoMovieKinematicsRigMaking", "AutoMovieKinematicsSkinKeys", "AutoMovieKinematicsSolveOrder", "AutoMovieKinematicsStagedNaming", "AutoMovieKinematicsStagingOpening", "AutoMovieKinematicsStagingPlaying", "AutoMovieKinematicsStagingReading", "AutoMovieKinematicsStagingReporting", "AutoMovieKinematicsStatementReads", "AutoMovieKinematicsStepPlaying", "AutoMovieKinematicsStretchOrder", "AutoMovieKinematicsSurfacePreparing", "AutoMovieKinematicsTieCarrying", "AutoMovieKinematicsTimeSetting", "AutoMovieKinematicsTreeSweep", "AutoMovieKinematicsWayLaying",
  ]);
});
vi.mock("@automovie/physics", () => {
  state.loaded.push("@automovie/physics");
  return state.moduleStub([
    "AutoMoviePhysicsClearancePreparing", "AutoMoviePhysicsDressing", "AutoMoviePhysicsEffect", "AutoMoviePhysicsFlight", "AutoMoviePhysicsFluid", "AutoMoviePhysicsFluidWaves", "AutoMoviePhysicsGarment", "AutoMoviePhysicsLooseFollowing", "AutoMoviePhysicsLooseSimulation", "AutoMoviePhysicsModelSweep", "AutoMoviePhysicsWaySearch",
  ]);
});
vi.mock("./productionServices", () => {
  state.loaded.push("productionServices");
  const install = (name: string) => () => {
    state.installs.push(name);
    return () => ({});
  };
  return {
    productionServices: {
      model: install("model"),
      parts: install("parts"),
      environment: install("environment"),
      motion: install("motion"),
      staging: install("staging"),
      film: install("film"),
    },
  };
});

test("importing the public compiler root loads module boundaries without installations", () => {
  assert.ok(state.loaded.includes("productionServices"), JSON.stringify(state.loaded));
  assert.ok(state.loaded.includes("@automovie/geometry"), JSON.stringify(state.loaded));
  assert.deepEqual(state.installs, []);
  const generator = {
    products: { orchard: ["restExtent"] },
    install() {
      state.installs.push("generator");
      return () => ({ product: () => ({ success: true, value: null }) as never });
    },
  } as unknown as IAutoMovieCompilerGenerator;
  using compiler = new AutoMovieCompiler({ generators: [generator] });
  assert.deepEqual(state.installs, []);
  const declaration = {
    type: "model", id: "box", name: "Box",
    draw: { family: "box", units: {} }, physics: null,
    parts: [{
      id: "shape",
      shape: { type: "box", width: 1, height: 2, depth: 3 },
    }],
  } as unknown as IAutoMovieDeclaration;
  assert.ok(compiler.add(declaration).success);
  assert.deepEqual(state.installs, []);
});
