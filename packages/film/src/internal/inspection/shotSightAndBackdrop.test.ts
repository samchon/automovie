import type {
  IAutoMovieCompilerFilm,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentAnchor,
  IAutoMovieShotRegion,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { environmentRegionPoints } from "../camera/environmentRegionPoints";
import { frameInputs } from "../camera/frameInputs";
import { regionPoints } from "../camera/regionPoints";
import { prepareCameraPush } from "../reader/prepareCameraPush";
import { postMotion } from "../test/staged/postMotion";
import { prepareTestScene } from "../test/staged/prepareTestScene";
import { checkShotBackdropDistance } from "./checkShotBackdropDistance";
import { inspectSample } from "./inspectSample";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const IDENTITY_ROTATION = { x: 0, y: 0, z: 0, w: 1 } as const;

test("frames an environment anchor and region as shot subjects with hard and dead zones", (): void => {
  const anchors: readonly IAutoMovieEnvironmentAnchor[] = [
    {
      path: ["hall", "door"],
      frame: { position: { x: 0, y: 0, z: -4 }, rotation: IDENTITY_ROTATION },
    },
    {
      path: ["hall/door"],
      frame: { position: { x: 8, y: 0, z: -4 }, rotation: IDENTITY_ROTATION },
    },
  ];
  const stageBounds: IAutoMovieWorldBounds = {
    min: { x: -0.5, y: -0.5, z: -5.5 },
    max: { x: 0.5, y: 0.5, z: -4.5 },
  };
  const placements: readonly IAutoMovieEnvironment.IPlacement[] = [
    {
      id: "backdrop-sign",
      entryId: "backdrop-sign",
      path: ["hall", "sign"],
      iterations: [],
      frame: { position: { x: 0, y: 0, z: -4 }, rotation: IDENTITY_ROTATION },
      model: null,
      bounds: {
        min: { x: -0.2, y: -0.2, z: -4.2 },
        max: { x: 0.2, y: 0.2, z: -3.8 },
      },
      anchored: true,
      anchoredParts: [],
    },
  ];

  const envLookup = environmentRegionPoints({
    anchors,
    regions: [{ path: ["hall", "stage"], bounds: stageBounds }],
    placements: [
      ...placements,
      {
        id: "unplaced-mock",
        entryId: "unplaced-mock",
        path: ["hall", "unplaced"],
        iterations: [],
        model: null,
        bounds: null,
        anchored: true,
        anchoredParts: [],
      } as unknown as IAutoMovieEnvironment.IPlacement,
    ],
  });

  // Literal segment with embedded slash stays distinct from two segments.
  assert.deepEqual(envLookup(["hall", "door"]), [{ x: 0, y: 0, z: -4 }]);
  assert.deepEqual(envLookup(["hall/door"]), [{ x: 8, y: 0, z: -4 }]);
  assert.equal(envLookup(["hall", "missing"]), null);
  assert.equal(envLookup(["hall", "unplaced"]), null);
  assert.equal(envLookup(["hall", "stage"])?.length, 8);

  const motion = postMotion({ x: 0, y: 0.5, z: -4 }, ORIGIN);
  const anchorSubject: IAutoMovieShotRegion = {
    id: "door-view",
    frames: [{ type: "body", body: "post", frame: "base" }],
    environment: [{ path: ["hall", "door"] }],
    hard: { left: 0.2, right: 0.8, top: 0.2, bottom: 0.8 },
    dead: { left: 0.3, right: 0.7, top: 0.3, bottom: 0.7 },
  };
  const offCenterSubject: IAutoMovieShotRegion = {
    id: "slash-anchor",
    frames: [{ type: "body", body: "post", frame: "base" }],
    environment: [{ path: ["hall/door"] }],
    hard: { left: 0.2, right: 0.8, top: 0.2, bottom: 0.8 },
    dead: null,
  };
  const stageSubject: IAutoMovieShotRegion = {
    id: "stage-region",
    frames: [{ type: "body", body: "post", frame: "base" }],
    environment: [{ path: ["hall", "stage"] }],
    hard: { left: 0.2, right: 0.8, top: 0.2, bottom: 0.8 },
    dead: { left: 0.45, right: 0.55, top: 0.45, bottom: 0.55 },
  };
  const subjects: readonly IAutoMovieShotRegion[] = [
    anchorSubject,
    offCenterSubject,
    stageSubject,
  ];
  const staged = prepareTestScene(motion, { subjects, radius: 0.1 });
  assert.ok(staged.success);

  const shot = {
    subjects,
    clearance: { type: "refuse", radius: 0.1 },
    focus: { type: "distance", metres: 4 },
    placement: { type: "fixed" },
  };
  const inputs = frameInputs(shot as unknown as Parameters<typeof frameInputs>[0]);
  const stagedWithEnv = {
    ...staged.value,
    follow: (second: number, side?: "left" | "right") => ({
      ...staged.value.follow(second, side),
      environmentPoints: envLookup,
    }),
  };

  // Both staged post base (0, 0, -4) and hall/door anchor (0, 0, -4) land at screen (0.5, 0.5).
  const resolvedDoor = regionPoints(inputs, stagedWithEnv.follow(1), "door-view");
  assert.equal(resolvedDoor?.length, 2);

  const makeReader = () => ({
    binding: { shot },
    inputs,
    pushes: [],
    pushAt: prepareCameraPush([]),
    staged: stagedWithEnv,
    read: () => ({
      success: true,
      value: {
        camera: { position: ORIGIN, rotation: IDENTITY_ROTATION },
        projection: { left: -1, right: 1, bottom: -1, top: 1, near: 1, far: 20 },
        staged: { motion, sample: staged.value.read(1) },
        focus: 4,
        lens: { focalLength: 50 },
        settings: { circleOfConfusion: 0.03 },
        pupilDiameter: 20,
      },
    }),
  });

  const doorResult = inspectSample(
    { target: "door-view", check: "framing" } as IAutoMovieCompilerFilm.ICheck,
    makeReader() as unknown as Parameters<typeof inspectSample>[1],
    { filmSecond: 1, productionSecond: null, origin: { type: "start" } },
  );
  assert.equal(doorResult.result, "passed");
  assert.equal(doorResult.framed, 1);

  // Anchor at x = 8 is outside [-4, 4] at z = -4, so hard zone fails and only 1/2 points is framed.
  const slashResult = inspectSample(
    { target: "slash-anchor", check: "framing" } as IAutoMovieCompilerFilm.ICheck,
    makeReader() as unknown as Parameters<typeof inspectSample>[1],
    { filmSecond: 1, productionSecond: null, origin: { type: "start" } },
  );
  assert.equal(slashResult.result, "violated");
  assert.equal(slashResult.framed, 0.5);

  // Stage corners span screen [0.444, 0.556] at z = -4.5: inside hard [0.2, 0.8]
  // but slightly outside tight dead [0.45, 0.55], so framing violates while all 9 points stay framed.
  const stageResult = inspectSample(
    { target: "stage-region", check: "framing" } as IAutoMovieCompilerFilm.ICheck,
    makeReader() as unknown as Parameters<typeof inspectSample>[1],
    { filmSecond: 1, productionSecond: null, origin: { type: "start" } },
  );
  assert.equal(stageResult.result, "violated");
  assert.equal(stageResult.framed, 1);
});

test("reports the interval and distance when a camera path nears a backdrop", (): void => {
  // Linear segment whose endpoints are both 2 m away passes straight through [-1, 1]^3.
  const unitBox: IAutoMovieWorldBounds = {
    min: { x: -1, y: -1, z: -1 },
    max: { x: 1, y: 1, z: 1 },
  };
  const crossing = checkShotBackdropDistance({
    backdrops: [
      {
        id: "painted-pillar",
        bounds: unitBox,
        minimumViewingDistance: 1,
      },
    ],
    samples: [
      { time: 0, position: { x: -3, y: 0, z: 0 } },
      { time: 1, position: { x: 3, y: 0, z: 0 } },
    ],
  });
  assert.equal(crossing.ok, false);
  assert.equal(crossing.breaches.length, 1);
  assert.equal(crossing.breaches[0]!.backdropId, "painted-pillar");
  assert.ok(Math.abs(crossing.breaches[0]!.start - 1 / 6) < 1e-12);
  assert.ok(Math.abs(crossing.breaches[0]!.end - 5 / 6) < 1e-12);
  assert.equal(crossing.breaches[0]!.minimumDistance, 0);
  assert.equal(crossing.findings.length, 1);
  assert.match(crossing.findings[0]!.reason, /painted-pillar/);

  // Clear control: parallel linear path at y = 2.5 stays at least 1.5 m from [-1, 1]^3.
  const clearCrossing = checkShotBackdropDistance({
    backdrops: [
      {
        id: "painted-pillar",
        bounds: unitBox,
        minimumViewingDistance: 1,
      },
    ],
    samples: [
      { time: 0, position: { x: -3, y: 2.5, z: 0 } },
      { time: 1, position: { x: 3, y: 2.5, z: 0 } },
    ],
  });
  assert.equal(clearCrossing.ok, true);
  assert.equal(clearCrossing.breaches.length, 0);
  assert.equal(clearCrossing.findings.length, 0);

  const backdropBounds: IAutoMovieWorldBounds = {
    min: { x: -10, y: 0, z: -1 },
    max: { x: 10, y: 8, z: 0 },
  };
  const samples = [
    { time: 0, position: { x: 0, y: 2, z: 12 } },
    { time: 1, position: { x: 0, y: 2, z: 7 } },
    { time: 2, position: { x: 0, y: 2, z: 2 } },
    { time: 3, position: { x: 0, y: 2, z: 7 } },
    { time: 4, position: { x: 0, y: 2, z: 12 } },
  ] as const;

  const result = checkShotBackdropDistance({
    backdrops: [
      {
        id: "skyline-cyclorama",
        bounds: backdropBounds,
        minimumViewingDistance: 5,
      },
    ],
    samples,
  });

  assert.equal(result.ok, false);
  assert.equal(result.breaches.length, 1);
  assert.equal(result.breaches[0]!.backdropId, "skyline-cyclorama");
  assert.ok(Math.abs(result.breaches[0]!.start - 1.4) < 1e-12);
  assert.ok(Math.abs(result.breaches[0]!.end - 2.6) < 1e-12);
  assert.equal(result.breaches[0]!.minimumDistance, 2);
  assert.equal(result.breaches[0]!.minimumViewingDistance, 5);
  assert.equal(result.findings.length, 1);
  assert.match(result.findings[0]!.reason, /skyline-cyclorama/);
  assert.match(result.findings[0]!.reason, /2 m/);

  // Camera staying at or beyond 5 m passes with no breach and leaves inputs unchanged.
  const clearResult = checkShotBackdropDistance({
    backdrops: [
      {
        id: "skyline-cyclorama",
        bounds: backdropBounds,
        minimumViewingDistance: 5,
      },
    ],
    samples: [
      { time: 0, position: { x: 0, y: 2, z: 10 } },
      { time: 1, position: { x: 0, y: 2, z: 5 } },
      { time: 2, position: { x: 0, y: 2, z: 8 } },
    ],
  });
  assert.equal(clearResult.ok, true);
  assert.equal(clearResult.breaches.length, 0);
  assert.equal(clearResult.findings.length, 0);

  // No backdrops -> zero distance evaluations.
  const zeroWork = checkShotBackdropDistance({
    backdrops: [],
    samples,
  });
  assert.equal(zeroWork.ok, true);
  assert.equal(zeroWork.distanceEvaluations, 0);
});
