import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerMotion,
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentAnchor,
  IAutoMovieShotRegion,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieFilmOperations } from "../../index";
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

function createPublicBackdropFilm(props: {
  readonly from: IAutoMovieVector3;
  readonly to: IAutoMovieVector3;
  readonly minimumViewingDistance: number;
}): {
  readonly film: IAutoMovieCompilerFilm;
  readonly setMinimumViewingDistance: (limit: number) => void;
} {
  let limit: number = props.minimumViewingDistance;
  const motion = postMotion({ x: 0, y: 0.5, z: -4 }, ORIGIN);
  const compiledEnvironment: IAutoMovieEnvironment = {
    id: "stage-env",
    spaces: [],
    placements: [
      {
        id: "painted-pillar",
        entryId: "painted-pillar",
        path: ["painted-pillar"],
        iterations: [],
        frame: { position: ORIGIN, rotation: IDENTITY_ROTATION },
        model: null,
        bounds: {
          min: { x: -1, y: -1, z: -1 },
          max: { x: 1, y: 1, z: 1 },
        },
        anchored: true,
        anchoredParts: [],
      },
    ],
  };

  const makeMembers = (): readonly object[] => [
    {
      type: "environment",
      id: "stage-env",
      entries: [
        {
          id: "painted-pillar",
          content: {
            type: "object",
            model: { type: "reference", target: "model", id: "pillar-model" },
            minimumViewingDistance: limit,
          },
        },
      ],
    },
    {
      type: "staging",
      id: "stage",
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      bodies: [{ id: "post", rig: { type: "rig", id: "post" } }],
    },
    {
      type: "scene",
      id: "yard",
      name: null,
      environment: { type: "reference", target: "environment", id: "stage-env" },
      staging: { type: "reference", target: "staging", id: "stage" },
    },
    {
      type: "shot",
      id: "shot-1",
      name: null,
      scene: { type: "reference", target: "scene", id: "yard" },
      source: {
        start: { type: "second", seconds: 0 },
        end: { type: "second", seconds: 1 },
      },
      lens: {
        focalLength: 50,
        sensorWidth: 36,
        sensorHeight: 24,
        shiftX: 0,
        shiftY: 0,
        near: 0.1,
        far: 100,
      },
      focus: { type: "distance", metres: 4 },
      exposure: {
        aperture: 4,
        shutter: 1 / 48,
        iso: 100,
        circleOfConfusion: 0.03,
      },
      clearance: { type: "refuse", radius: 0.1 },
      solve: { type: "track" },
      lightSet: null,
      subjects: [
        {
          id: "hero",
          frames: [{ type: "body", body: "post", frame: "base" }],
          hard: null,
          dead: null,
        },
      ],
      placement: {
        type: "move",
        from: {
          type: "fixed",
          frame: { position: props.from, rotation: IDENTITY_ROTATION },
        },
        to: {
          type: "fixed",
          frame: { position: props.to, rotation: IDENTITY_ROTATION },
        },
        start: 0,
        end: 1,
      },
    },
    {
      type: "sequence",
      id: "edit",
      name: null,
      rate: { numerator: 1, denominator: 1 },
      entries: [
        {
          type: "play",
          id: "play-1",
          shot: { type: "reference", target: "shot", id: "shot-1" },
          trim: { type: "seconds", start: 0, duration: 1 },
          playbackRate: 1,
          transition: null,
          continuity: [],
        },
      ],
    },
  ];

  const registry: IAutoMovieCompilerRegistry = {
    register(definition) {
      return (context, key) => definition.execute(context, key);
    },
  };
  const bind = AutoMovieFilmOperations.install(registry);
  const context: IAutoMovieCompilerQueryContext = {
    digest: (): string => `sha256:${limit}`,
    size: (): number => 0,
    index: (): readonly never[] => [],
    member(
      target: string,
      id: string,
      scope: readonly IAutoMovieCompilerOwner[] = [],
    ) {
      const found = scope.length
        ? undefined
        : makeMembers().find((item) => {
            const record = item as Record<string, unknown>;
            return record.type === target && record.id === id;
          });
      return found
        ? ({
            id,
            field: (name: string) => ({
              value: (found as Record<string, unknown>)[name],
            }),
          } as unknown as ReturnType<IAutoMovieCompilerQueryContext["member"]>)
        : undefined;
    },
    service<Input, Output>(
      _name: string,
      fn: (input: Input) => Output,
      input: Input,
    ): Output {
      return fn(input);
    },
  };
  const environmentService = {
    compile: () => ({ success: true as const, value: compiledEnvironment }),
    display: () => ({ success: true as const, value: [] }),
    instances: () => ({ success: true as const, value: [] }),
    lights: () => ({
      success: true as const,
      value: { lights: [], image: null },
    }),
    lightSets: () => ({ success: true as const, value: [] }),
    collisionWorld: () => ({
      success: true as const,
      value: { key: "stage-env", anchored: [], movable: [] },
    }),
    anchor: () => ({ success: false as const, value: null, errors: [] }),
  } as unknown as IAutoMovieCompilerEnvironment;
  const request: IAutoMovieCompilerRequest = {
    model: {
      product: () => ({ success: false, value: null, errors: [] }),
    } as unknown as IAutoMovieCompilerModel,
    environment: environmentService,
    motion: {} as IAutoMovieCompilerMotion,
    staging: {
      compile: () => ({
        success: true,
        value: { motion, report: { statements: [] } },
      }),
    } as unknown as IAutoMovieCompilerRequest["staging"],
    with: (): IAutoMovieCompilerRequest => request,
    run: (_site, evaluate) => evaluate(context) as never,
  };
  return {
    film: bind(request),
    setMinimumViewingDistance: (nextLimit: number): void => {
      limit = nextLimit;
    },
  };
}

test("public film prepare and inspect surface continuous backdrop crossing with clear endpoints", (): void => {
  // Endpoints (-3, 0, 0) and (3, 0, 0) are each 2 m outside [-1, 1]^3 (> 1 m limit),
  // yet the linear move crosses straight through the box on (1/6, 5/6) with minimum 0.
  const { film } = createPublicBackdropFilm({
    from: { x: -3, y: 0, z: 0 },
    to: { x: 3, y: 0, z: 0 },
    minimumViewingDistance: 1,
  });

  const prepared = film.prepare("edit");
  assert.equal(prepared.success, true, "drawable production reader must be preserved");

  const backdropFindings = (prepared.warnings ?? []).filter(
    (item) =>
      item.segments.slice(-3).join("/") ===
      "environment/painted-pillar/minimumViewingDistance",
  );
  assert.equal(backdropFindings.length, 1);
  const finding = backdropFindings[0]!;
  assert.equal(finding.severity, "error");
  assert.match(finding.reason, /painted-pillar/);
  const breach = finding.value as {
    readonly start: number;
    readonly end: number;
    readonly minimumDistance: number;
  };
  assert.ok(Math.abs(breach.start - 1 / 6) < 1e-12);
  assert.ok(Math.abs(breach.end - 5 / 6) < 1e-12);
  assert.equal(breach.minimumDistance, 0);

  // Camera path and drawable frames remain untouched beside the finding.
  const opening = prepared.value.read(0);
  assert.ok(opening.success && opening.value.picture.type === "play");
  assert.deepEqual(opening.value.picture.view.camera.position, {
    x: -3,
    y: 0,
    z: 0,
  });

  const inspected = film.inspect({
    subject: { type: "current", sequenceId: "edit", entryId: "play-1" },
    interval: [0, 1],
    target: "hero",
    check: "framing",
    grid: { origin: 0, rate: { numerator: 1, denominator: 1 } },
  });
  assert.equal(inspected.success, true);
  const inspectedBackdrop = (inspected.warnings ?? []).filter(
    (item) =>
      item.segments.slice(-3).join("/") ===
      "environment/painted-pillar/minimumViewingDistance",
  );
  assert.equal(inspectedBackdrop.length, 1);
  assert.equal(inspectedBackdrop[0]!.severity, "error");
  const inspectedBreach = inspectedBackdrop[0]!.value as {
    readonly start: number;
    readonly end: number;
    readonly minimumDistance: number;
  };
  assert.ok(Math.abs(inspectedBreach.start - 1 / 6) < 1e-12);
  assert.ok(Math.abs(inspectedBreach.end - 5 / 6) < 1e-12);
  assert.equal(inspectedBreach.minimumDistance, 0);
});

test("public film prepare and inspect emit no spurious backdrop finding on clear path and reflect limit edits", (): void => {
  // Parallel linear move at y = 2.5 stays at least 1.5 m from [-1, 1]^3 (> 1 m limit).
  const { film, setMinimumViewingDistance } = createPublicBackdropFilm({
    from: { x: -3, y: 2.5, z: 0 },
    to: { x: 3, y: 2.5, z: 0 },
    minimumViewingDistance: 1,
  });

  const preparedClear = film.prepare("edit");
  assert.equal(preparedClear.success, true);
  assert.equal(preparedClear.warnings?.length ?? 0, 0);
  const clearFrame = preparedClear.value.read(0);
  assert.ok(clearFrame.success && clearFrame.value.picture.type === "play");
  assert.deepEqual(clearFrame.value.picture.view.camera.position, {
    x: -3,
    y: 2.5,
    z: 0,
  });

  const inspectedClear = film.inspect({
    subject: { type: "current", sequenceId: "edit", entryId: "play-1" },
    interval: [0, 1],
    target: "hero",
    check: "framing",
    grid: { origin: 0, rate: { numerator: 1, denominator: 1 } },
  });
  assert.equal(inspectedClear.success, true);
  assert.equal(inspectedClear.warnings?.length ?? 0, 0);

  // Raising the backdrop limit from 1 m to 2 m invalidates the clear result with no stale state.
  setMinimumViewingDistance(2);
  const preparedTighter = film.prepare("edit");
  assert.equal(preparedTighter.success, true);
  const tighterFindings = (preparedTighter.warnings ?? []).filter(
    (item) =>
      item.segments.slice(-3).join("/") ===
      "environment/painted-pillar/minimumViewingDistance",
  );
  assert.equal(tighterFindings.length, 1);
  assert.equal(tighterFindings[0]!.severity, "error");
  const tighterBreach = tighterFindings[0]!.value as {
    readonly start: number;
    readonly end: number;
    readonly minimumDistance: number;
  };
  assert.equal(tighterBreach.minimumDistance, 1.5);
  assert.ok(tighterBreach.start > 0 && tighterBreach.end < 1);
});
