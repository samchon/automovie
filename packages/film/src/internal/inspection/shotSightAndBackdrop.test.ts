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
import { cutView } from "../reader/cutView";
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
  readonly overlay?: { readonly preceding: number };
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
        end: { type: "second", seconds: props.overlay ? 3 : 1 },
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
      ...(props.overlay ? {
        entries: [{ type: "gap", id: "base", frames: 5, filler: { r: 0, g: 0, b: 0, a: 1, hex: null } }],
        layers: [{ id: "first", clips: [] }, { id: "second", clips: [
          { id: "A", start: 0, shot: { type: "reference", target: "shot", id: "shot-1" },
            trim: { type: "seconds", start: 0, duration: props.overlay.preceding }, playbackRate: 1 },
          { id: "B", start: 1, shot: { type: "reference", target: "shot", id: "shot-1" },
            trim: { type: "seconds", start: 0, duration: 2 }, playbackRate: 1 },
        ] }],
      } : { entries: [
        {
          type: "play",
          id: "play-1",
          shot: { type: "reference", target: "shot", id: "shot-1" },
          trim: { type: "seconds", start: 0, duration: 1 },
          playbackRate: 1,
          transition: null,
          continuity: [],
        },
      ] }),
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

for (const route of ["current", "retained"] as const)
  test(`public ${route} inspection preserves the overlap clock and both refusal paths`, (): void => {
    const overlay = { preceding: 2 };
    const { film } = createPublicBackdropFilm({
      from: { x: -3, y: 0, z: 0 }, to: { x: -3, y: 0, z: 0 },
      minimumViewingDistance: 1, overlay,
    });
    const overlap = ["layers", 1, "clips", 1, "start"];
    const original = film.prepare("edit");
    assert.ok(original.success);
    for (const end of [2, 1, 2.5, 3, 2]) {
      overlay.preceding = end;
      const prepared = film.prepare("edit");
      assert.ok(prepared.success);
      const subject = route === "current"
        ? { type: route, sequenceId: "edit", entryId: "B" }
        : { type: route, production: prepared.value, entryId: "B" };
      const inspect = (start: number, from: typeof subject = subject) => film.inspect({
        subject: from, interval: [start, start + 0.5], target: "hero", check: "framing",
        grid: { origin: 0, rate: { numerator: 2, denominator: 1 } },
      });
      // A reader prepared before the edit keeps its own clock and finding.
      const old = inspect(2, { type: "retained", production: original.value, entryId: "B" });
      assert.ok(old.success);
      assert.equal(old.value.samples[0]?.filmSecond, 1);
      assert.deepEqual(old.warnings?.map((item) => item.segments), [overlap]);
      if (end > 1) {
        const refused = inspect(1);
        assert.ok(!refused.success);
        assert.deepEqual(refused.errors.map((item) => item.segments), [overlap, ["interval"]]);
      }
      if (end === 3) continue;
      const report = inspect(end);
      assert.ok(report.success);
      assert.equal(report.value.samples[0]?.filmSecond, end - 1);
      assert.deepEqual((report.warnings ?? []).map((item) => item.segments), end === 1 ? [] : [overlap]);
    }
  });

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

test("frames the full moving place without a dummy point", (): void => {
  // Room extent spans [-2, 2] x [0, 3] x [-6, -4] while its centered anchor sits at (0, 1.5, -5).
  // A narrow hard zone [0.45, 0.55] fits the centered anchor point alone, but the room's full
  // 8-corner extent spills outside the hard zone and must violate!
  const roomBounds: IAutoMovieWorldBounds = {
    min: { x: -2, y: 0, z: -6 },
    max: { x: 2, y: 3, z: -4 },
  };
  const motion = postMotion({ x: 0, y: 1.5, z: -5 }, ORIGIN);
  const compiledEnvironment: IAutoMovieEnvironment = {
    id: "moving-cabin-env",
    spaces: [{ id: "cabin", path: ["cabin"], surfaces: [] }],
    placements: [
      {
        id: "cabin/shell",
        entryId: "cabin",
        path: ["cabin", "shell"],
        iterations: [],
        frame: { position: { x: 0, y: 1.5, z: -5 }, rotation: IDENTITY_ROTATION },
        model: null,
        bounds: roomBounds,
        anchored: false,
        anchoredParts: [],
      },
      {
        id: "cabin/sign",
        entryId: "cabin",
        path: ["cabin", "sign"],
        iterations: [],
        frame: { position: { x: 0, y: 1.5, z: -5 }, rotation: IDENTITY_ROTATION },
        model: null,
        bounds: {
          min: { x: -0.1, y: 1.4, z: -5.1 },
          max: { x: 0.1, y: 1.6, z: -4.9 },
        },
        anchored: false,
        anchoredParts: [],
      },
    ],
  };

  // Place-only subject (`frames: []` at runtime) referencing room extent ["cabin"], plus
  // an invalid region ["cabin", "missing"] beside a valid frame, and an empty-target check.
  const subjects: readonly IAutoMovieShotRegion[] = [
    {
      id: "room-extent",
      frames: [] as unknown as IAutoMovieShotRegion["frames"],
      environment: [{ path: ["cabin"] }],
      hard: { left: 0.45, right: 0.55, top: 0.45, bottom: 0.55 },
      dead: null,
    },
    {
      id: "cabin-sign",
      frames: [] as unknown as IAutoMovieShotRegion["frames"],
      environment: [{ path: ["cabin", "sign"] }],
      hard: { left: 0.3, right: 0.7, top: 0.3, bottom: 0.7 },
      dead: null,
    },
    {
      id: "mixed-missing",
      frames: [{ type: "body", body: "post", frame: "base" }],
      environment: [{ path: ["cabin", "missing"] }],
      hard: { left: 0.2, right: 0.8, top: 0.2, bottom: 0.8 },
      dead: null,
    },
  ];
  const members: readonly object[] = [
    {
      type: "environment",
      id: "moving-cabin-env",
      entries: [],
    },
    {
      type: "staging",
      id: "stage",
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      bodies: [{ id: "post", rig: { type: "rig", id: "post" } }],
    },
    {
      type: "scene",
      id: "cabin-scene",
      name: null,
      environment: { type: "reference", target: "environment", id: "moving-cabin-env" },
      staging: { type: "reference", target: "staging", id: "stage" },
    },
    {
      type: "shot",
      id: "shot-cabin",
      name: null,
      scene: { type: "reference", target: "scene", id: "cabin-scene" },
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
      focus: { type: "distance", metres: 5 },
      exposure: {
        aperture: 4,
        shutter: 1 / 48,
        iso: 100,
        circleOfConfusion: 0.03,
      },
      clearance: { type: "refuse", radius: 0.1 },
      solve: { type: "track" },
      lightSet: null,
      subjects,
      placement: {
        type: "fixed",
        frame: { position: { x: 0, y: 1.5, z: 0 }, rotation: IDENTITY_ROTATION },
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
          shot: { type: "reference", target: "shot", id: "shot-cabin" },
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
    digest: (): string => "sha256:cabin",
    size: (): number => 0,
    index: (): readonly never[] => [],
    member(target: string, id: string, scope: readonly IAutoMovieCompilerOwner[] = []) {
      const found = scope.length
        ? undefined
        : members.find((item) => {
            const rec = item as Record<string, unknown>;
            return rec.type === target && rec.id === id;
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
    service<Input, Output>(_name: string, fn: (input: Input) => Output, input: Input): Output {
      return fn(input);
    },
  };
  const request: IAutoMovieCompilerRequest = {
    model: { product: () => ({ success: false, value: null, errors: [] }) } as unknown as IAutoMovieCompilerModel,
    environment: {
      compile: () => ({ success: true as const, value: compiledEnvironment }),
      display: () => ({ success: true as const, value: [] }),
      instances: () => ({ success: true as const, value: [] }),
      lights: () => ({ success: true as const, value: { lights: [], image: null } }),
      lightSets: () => ({ success: true as const, value: [] }),
      anchors: () => ({
        success: true as const,
        value: [
          {
            path: ["cabin", "center-point"],
            frame: { position: { x: 0, y: 1.5, z: -5 }, rotation: IDENTITY_ROTATION },
          },
        ],
      }),
      collisionWorld: () => ({
        success: true as const,
        value: { key: "moving-cabin-env", anchored: [], movable: [] },
      }),
      anchor: () => ({ success: false as const, value: null, errors: [] }),
    } as unknown as IAutoMovieCompilerEnvironment,
    motion: {} as IAutoMovieCompilerMotion,
    staging: {
      compile: () => ({ success: true, value: { motion, report: { statements: [] } } }),
    } as unknown as IAutoMovieCompilerRequest["staging"],
    with: (): IAutoMovieCompilerRequest => request,
    run: (_site, evaluate) => evaluate(context) as never,
  };
  const film = bind(request);

  // 1) Preparing reports the missing environment path ["cabin", "missing"] while preserving valid targets.
  const prepared = film.prepare("edit");
  assert.equal(prepared.success, true);
  assert.ok(
    (prepared.warnings ?? []).some((w) => w.reason.includes("cabin/missing")),
    `expected missing environment path finding, got ${JSON.stringify(prepared.warnings)}`,
  );

  // 2) Full room extent ["cabin"] spans beyond narrow hard [0.45, 0.55] -> VIOLATED (whereas small sign passes!).
  const roomInspect = film.inspect({
    subject: { type: "current", sequenceId: "edit", entryId: "play-1" },
    interval: [0, 1],
    target: "room-extent",
    check: "framing",
    grid: { origin: 0, rate: { numerator: 1, denominator: 1 } },
  });
  assert.equal(roomInspect.success, true);
  assert.equal(roomInspect.value.samples[0]!.result, "violated");

  const signInspect = film.inspect({
    subject: { type: "current", sequenceId: "edit", entryId: "play-1" },
    interval: [0, 1],
    target: "cabin-sign",
    check: "framing",
    grid: { origin: 0, rate: { numerator: 1, denominator: 1 } },
  });
  assert.equal(signInspect.success, true);
  assert.equal(signInspect.value.samples[0]!.result, "passed");

  // 3) Moving cabin sign and camera together by (+10, +3, 0): `reader.follow` keeps projected
  //    screen center fixed at BOTH cuts in `inspectSample` and `cutView`!
  const shotObj = {
    subjects,
    clearance: { type: "refuse", radius: 0.1 },
    focus: { type: "distance", metres: 5 },
    placement: { type: "fixed" },
  };
  const inputs = frameInputs(shotObj as unknown as Parameters<typeof frameInputs>[0]);
  const staged = prepareTestScene(motion, { subjects, radius: 0.1 });
  assert.ok(staged.success);
  const restCamPos = { x: 0, y: 1.5, z: 0 };
  const movedCamPos = { x: 10, y: 4.5, z: 0 };
  const restSignPoints = [{ x: 0, y: 1.5, z: -5 }];
  const movedSignPoints = [{ x: 10, y: 4.5, z: -5 }];
  const makeMovingReader = (shift: boolean) => ({
    binding: { shot: shotObj },
    inputs,
    pushes: [],
    pushAt: prepareCameraPush([]),
    staged: {
      ...staged.value,
      // Raw staged.follow returns rest points (without riding delta!)
      follow: (second: number, side?: "left" | "right") => ({
        ...staged.value.follow(second, side),
        environmentPoints: () => restSignPoints,
      }),
    },
    // Posed follow applies the cabin's riding delta (+10, +3, 0) matching the moving camera!
    follow: (second: number, side?: "left" | "right") => ({
      ...staged.value.follow(second, side),
      environmentPoints: () => (shift ? movedSignPoints : restSignPoints),
    }),
    camera: () => ({
      success: true as const,
      value: {
        camera: { position: shift ? movedCamPos : restCamPos, rotation: IDENTITY_ROTATION },
        projection: { left: -1, right: 1, bottom: -1, top: 1, near: 1, far: 20 },
      },
    }),
    read: () => ({
      success: true as const,
      value: {
        camera: { position: shift ? movedCamPos : restCamPos, rotation: IDENTITY_ROTATION },
        projection: { left: -1, right: 1, bottom: -1, top: 1, near: 1, far: 20 },
        staged: { motion, sample: staged.value.read(0.5) },
        focus: 5,
        lens: { focalLength: 50 },
        settings: { circleOfConfusion: 0.03 },
        pupilDiameter: 20,
      },
    }),
  });
  const cutRest = cutView(makeMovingReader(false) as unknown as Parameters<typeof cutView>[0], 0.5, "left");
  const cutMoved = cutView(makeMovingReader(true) as unknown as Parameters<typeof cutView>[0], 0.5, "right");
  assert.ok(cutRest.subjects.get("cabin-sign") !== null && cutMoved.subjects.get("cabin-sign") !== null);
  assert.ok(Math.abs(cutRest.subjects.get("cabin-sign")!.left - cutMoved.subjects.get("cabin-sign")!.left) < 1e-12);
  assert.ok(Math.abs(cutRest.subjects.get("cabin-sign")!.right - cutMoved.subjects.get("cabin-sign")!.right) < 1e-12);
  const inspectedMoved = inspectSample(
    { target: "cabin-sign", check: "framing" } as IAutoMovieCompilerFilm.ICheck,
    makeMovingReader(true) as unknown as Parameters<typeof inspectSample>[1],
    { filmSecond: 0.5, productionSecond: null, origin: { type: "start" } },
  );
  assert.equal(inspectedMoved.result, "passed");
  assert.equal(inspectedMoved.framed, 1);
});

test("checks viewing distance on a nested backdrop", (): void => {
  // Flat has minimumViewingDistance = 5 m; camera approaches linearly from z = 6 m to z = 4 m
  // over 2 seconds (crossing 5 m at t = 1 s, reaching 4 m at t = 2 s).
  // Compare root entry, child layout entry, and two keyed repeated copies (only approached copy reported!).
  const motion = postMotion({ x: 0, y: 0.5, z: -20 }, ORIGIN);
  const runDepthCase = (mode: "root" | "nested" | "repeated") => {
    const placements: IAutoMovieEnvironment.IPlacement[] =
      mode === "root"
        ? [
            {
              id: "flat",
              entryId: "flat",
              path: ["flat"],
              iterations: [],
              frame: { position: ORIGIN, rotation: IDENTITY_ROTATION },
              model: null,
              bounds: { min: { x: -2, y: 0, z: 0 }, max: { x: 2, y: 3, z: 0 } },
              anchored: true,
              anchoredParts: [],
            },
          ]
        : mode === "nested"
          ? [
              {
                id: "wing/flat",
                entryId: "flat",
                path: ["wing", "flat"],
                iterations: [],
                frame: { position: ORIGIN, rotation: IDENTITY_ROTATION },
                model: null,
                bounds: { min: { x: -2, y: 0, z: 0 }, max: { x: 2, y: 3, z: 0 } },
                anchored: true,
                anchoredParts: [],
              },
            ]
          : [
              {
                id: "row/a/flat",
                entryId: "flat",
                path: ["row", "a", "flat"],
                iterations: [0],
                frame: { position: ORIGIN, rotation: IDENTITY_ROTATION },
                model: null,
                bounds: { min: { x: -2, y: 0, z: 0 }, max: { x: 2, y: 3, z: 0 } },
                anchored: true,
                anchoredParts: [],
              },
              {
                id: "row/b/flat",
                entryId: "flat",
                path: ["row", "b", "flat"],
                iterations: [1],
                frame: { position: { x: 30, y: 0, z: 0 }, rotation: IDENTITY_ROTATION },
                model: null,
                bounds: { min: { x: 28, y: 0, z: 0 }, max: { x: 32, y: 3, z: 0 } },
                anchored: true,
                anchoredParts: [],
              },
            ];

    const flatEntry = {
      id: "flat",
      type: "place",
      content: {
        type: "object",
        model: { type: "reference", target: "model", id: "flat-model" },
        minimumViewingDistance: 5,
      },
    };
    const envDecl =
      mode === "root"
        ? { type: "environment", id: "env-8923", entries: [flatEntry] }
        : mode === "nested"
          ? {
              type: "environment",
              id: "env-8923",
              entries: [],
              space: {
                type: "space",
                id: "root",
                places: [],
                children: [
                  {
                    name: "wing",
                    frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
                    space: {
                      type: "space",
                      id: "wing-space",
                      places: [],
                      layout: { type: "environment", id: "wing-layout", entries: [flatEntry] },
                    },
                  },
                ],
              },
            }
          : {
              type: "environment",
              id: "env-8923",
              entries: [],
              space: {
                type: "space",
                id: "root",
                places: [],
                children: [
                  {
                    name: "row",
                    repeat: {
                      keys: ["a", "b"],
                      relation: { type: "grid", columns: 2, stepX: 30, stepZ: 0 },
                    },
                    space: {
                      type: "space",
                      id: "copy-space",
                      places: [],
                      layout: { type: "environment", id: "copy-layout", entries: [flatEntry] },
                    },
                  },
                ],
              },
            };

    const members: readonly object[] = [
      envDecl,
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
        environment: { type: "reference", target: "environment", id: "env-8923" },
        staging: { type: "reference", target: "staging", id: "stage" },
      },
      {
        type: "shot",
        id: "shot-approach",
        name: null,
        scene: { type: "reference", target: "scene", id: "yard" },
        source: {
          start: { type: "second", seconds: 0 },
          end: { type: "second", seconds: 2 },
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
        focus: { type: "distance", metres: 5 },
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
            frame: { position: { x: 0, y: 1.5, z: 6 }, rotation: IDENTITY_ROTATION },
          },
          to: {
            type: "fixed",
            frame: { position: { x: 0, y: 1.5, z: 4 }, rotation: IDENTITY_ROTATION },
          },
          start: 0,
          end: 2,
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
            shot: { type: "reference", target: "shot", id: "shot-approach" },
            trim: { type: "seconds", start: 0, duration: 2 },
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
      digest: (): string => `sha256:${mode}`,
      size: (): number => 0,
      index: (): readonly never[] => [],
      member(target: string, id: string, scope: readonly IAutoMovieCompilerOwner[] = []) {
        const found = scope.length
          ? undefined
          : members.find((item) => {
              const rec = item as Record<string, unknown>;
              return rec.type === target && rec.id === id;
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
      service<Input, Output>(_name: string, fn: (input: Input) => Output, input: Input): Output {
        return fn(input);
      },
    };
    const request: IAutoMovieCompilerRequest = {
      model: { product: () => ({ success: false, value: null, errors: [] }) } as unknown as IAutoMovieCompilerModel,
      environment: {
        compile: () => ({
          success: true as const,
          value: { id: "env-8923", spaces: [], placements },
        }),
        display: () => ({ success: true as const, value: [] }),
        instances: () => ({ success: true as const, value: [] }),
        lights: () => ({ success: true as const, value: { lights: [], image: null } }),
        lightSets: () => ({ success: true as const, value: [] }),
        collisionWorld: () => ({
          success: true as const,
          value: { key: "env-8923", anchored: [], movable: [] },
        }),
        anchor: () => ({ success: false as const, value: null, errors: [] }),
      } as unknown as IAutoMovieCompilerEnvironment,
      motion: {} as IAutoMovieCompilerMotion,
      staging: {
        compile: () => ({ success: true, value: { motion, report: { statements: [] } } }),
      } as unknown as IAutoMovieCompilerRequest["staging"],
      with: (): IAutoMovieCompilerRequest => request,
      run: (_site, evaluate) => evaluate(context) as never,
    };
    const film = bind(request);
    const prepared = film.prepare("edit");
    assert.equal(prepared.success, true);
    // Reverse seek verifies read stability alongside the finding.
    const late = prepared.value.read(1.5);
    const early = prepared.value.read(0.5);
    assert.ok(late.success && early.success);
    return (prepared.warnings ?? []).filter(
      (w) => w.segments.at(-1) === "minimumViewingDistance",
    );
  };

  const rootFindings = runDepthCase("root");
  const nestedFindings = runDepthCase("nested");
  const repeatedFindings = runDepthCase("repeated");

  assert.equal(rootFindings.length, 1);
  assert.equal(nestedFindings.length, 1);
  assert.equal(repeatedFindings.length, 1);
  // Only the approached copy ("row/a/flat") is reported; sibling "row/b/flat" is retained without a breach!
  assert.equal(nestedFindings[0]!.segments.at(-2), "wing/flat");
  assert.equal(repeatedFindings[0]!.segments.at(-2), "row/a/flat");
  for (const f of [rootFindings[0]!, nestedFindings[0]!, repeatedFindings[0]!]) {
    const val = f.value as {
      readonly start: number;
      readonly end: number;
      readonly minimumDistance: number;
    };
    assert.ok(Math.abs(val.start - 1) < 1e-12, `start=${val.start}`);
    assert.ok(Math.abs(val.end - 2) < 1e-12, `end=${val.end}`);
    assert.ok(Math.abs(val.minimumDistance - 4) < 1e-12, `min=${val.minimumDistance}`);
  }
});
