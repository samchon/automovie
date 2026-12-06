import type {
  AutoMovieChannelValueType,
  AutoMovieInterpolation,
  IAutoMovieCamera,
  IAutoMovieCameraInspection,
  IAutoMovieCameraIntent,
  IAutoMovieClip,
  IAutoMovieColor,
  IAutoMovieConstraintViolation,
  IAutoMovieInteractionEvent,
  IAutoMovieScene,
  IAutoMovieSceneEnvironment,
  IAutoMovieShot,
  IAutoMovieShotCoverage,
  IAutoMovieTrack,
  IAutoMovieTransform,
  IAutoMovieValidation,
} from "@automovie/interface";

import { namedFacts } from "../../../../tooling/test-runner/src/support/archetypes/namedFacts";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineProductionValidation } from "../index";

describe("AutoMovieEngineProductionValidation", (): void => {
  test("camera inspection reports the strongest available evidence for a framed subject", (): void => {
    const witnesses: IAutoMovieCameraInspection.IWitnesses = {
      blocked: 0,
      clear: 1,
    };
    const pixels: IAutoMovieCameraInspection.IPixels = {
      isolated: 8,
      visible: 6,
    };
    const exclusions: IAutoMovieCameraInspection.Framing[] = [
      "outside",
      "before-near",
      "past-far",
    ];
    assert.deepEqual(
      exclusions.map(
        (
          framing: IAutoMovieCameraInspection.Framing,
        ): IAutoMovieCameraInspection.IResult =>
          AutoMovieEngineProductionValidation.classifyAutoMovieCameraInspection({
            framing,
            pixels,
            witnesses,
          }),
      ),
      exclusions.map(
        (
          framing: IAutoMovieCameraInspection.Framing,
        ): IAutoMovieCameraInspection.IResult => ({
          framing,
          occlusion: { status: "not-applicable" },
        }),
      ),
      "occlusion cannot be graded when the subject is excluded",
    );
    assert.deepEqual(
      AutoMovieEngineProductionValidation.classifyAutoMovieCameraInspection({
        framing: "crosses-side",
        pixels,
        witnesses,
      }),
      {
        framing: "crosses-side",
        occlusion: { status: "measured", pixels, ratio: 0.25 },
      },
      "valid pixels take precedence over witnesses without an admitted limit",
    );
    assert.deepEqual(
      [
        AutoMovieEngineProductionValidation.classifyAutoMovieCameraInspection({
          framing: "possible",
          pixels: { isolated: 8, visible: -1 },
          witnesses,
        }),
        AutoMovieEngineProductionValidation.classifyAutoMovieCameraInspection({
          framing: "possible",
          pixels: { isolated: 8, visible: 9 },
          witnesses: { blocked: 1, clear: 0 },
        }),
        AutoMovieEngineProductionValidation.classifyAutoMovieCameraInspection({
          framing: "possible",
          witnesses: { blocked: 0, clear: 0 },
        }),
      ].map(
        (
          result: IAutoMovieCameraInspection.IResult,
        ): IAutoMovieCameraInspection.IOcclusion => result.occlusion,
      ),
      [
        { status: "witnesses", samples: witnesses },
        { status: "witnesses", samples: { blocked: 1, clear: 0 } },
        { status: "unmeasured" },
      ],
      "a blocked-only and a clear-only witness can each describe sparse evidence",
    );
    const classify = AutoMovieEngineProductionValidation.classifyAutoMovieCameraInspection;
    assert.deepEqual(
      classify({ framing: "possible", witnesses: { blocked: -1, clear: 2 } })
        .occlusion.status,
      "unmeasured",
      "negative ray counts establish no grade",
    );
  });

  test("applies the same light-placement bounds to scenes and artifacts", (): void => {
    /** The white every staged light emits, with no stated alpha or hex. */
    const WHITE: IAutoMovieColor = { r: 1, g: 1, b: 1, a: null, hex: null };

    /** The identity placement every staged object starts from. */
    function transform(): IAutoMovieTransform {
      return {
        translation: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      };
    }

    /** One scene light of each kind, so the placement split has all three cases. */
    function scene(): IAutoMovieScene {
      return {
        id: "sc",
        name: null,
        nodes: [],
        cameras: [
          {
            id: "cam",
            transform: transform(),
            fovY: 50,
            near: 0.1,
            far: 100,
            depthPrecision: { minimumDepthBits: 24, maximumStepMeters: 100 },
          },
        ],
        lights: [
          {
            id: "key",
            transform: transform(),
            color: WHITE,
            intensity: 1,
            type: "spot",
            range: 10,
            coneAngle: 30,
          },
          {
            id: "sun",
            transform: transform(),
            color: WHITE,
            intensity: 3,
            type: "directional",
          },
          {
            id: "bulb",
            transform: transform(),
            color: WHITE,
            intensity: 1,
            type: "point",
            range: 5,
          },
        ],
      };
    }

    /** A shot carrying exactly one light-motion track, so a case reports only it. */
    function shot(track: IAutoMovieTrack): IAutoMovieShot {
      return {
        id: "opening",
        name: null,
        scene: "sc",
        camera: "cam",
        duration: 4,
        // Every field the validator dereferences is present and well formed, so a
        // case that expects a CLEAN verdict is reporting on its track and nothing
        // else: an omitted `cameraMotion` or `objectMotions` is itself a violation.
        cameraMotion: null,
        objectMotions: [],
        performances: [],
        lightMotions: [
          {
            id: "placement",
            name: null,
            duration: 4,
            loop: "none",
            tracks: [track],
          },
        ],
      };
    }

    /** One pointer track on a light property. */
    function track(
      pointer: string,
      valueType: AutoMovieChannelValueType,
      times: number[],
      values: number[],
      interpolation: AutoMovieInterpolation = "linear",
    ): IAutoMovieTrack {
      return {
        channel: { kind: "pointer", pointer, valueType },
        times,
        values,
        interpolation,
      };
    }

    /** The artifact gate's verdict on a shot carrying only `one`. */
    function verdict(one: IAutoMovieTrack): IAutoMovieValidation {
      return AutoMovieEngineProductionValidation.validateShotArtifact(
        shot(one),
        scene(),
        null,
      );
    }

    /** Whether any violation's path starts with `prefix`. */
    function reportsAt(one: IAutoMovieTrack, prefix: string): boolean {
      const validation: IAutoMovieValidation = verdict(one);
      return (
        validation.success === false &&
        validation.violations.some(
          (entry: IAutoMovieConstraintViolation): boolean =>
            entry.path.startsWith(prefix),
        )
      );
    }

    /** Whether any violation's message mentions the joint unit-quaternion rule. */
    function reportsNonUnit(one: IAutoMovieTrack): boolean {
      const validation: IAutoMovieValidation = verdict(one);
      return (
        validation.success === false &&
        validation.violations.some(
          (entry: IAutoMovieConstraintViolation): boolean =>
            entry.expected.includes("unit quaternion"),
        )
      );
    }

    /** Whether the gate admits a shot carrying only `one`. */
    function accepts(one: IAutoMovieTrack): boolean {
      return verdict(one).success === true;
    }

    /** A quarter turn about Y, the unit quaternion a swinging light is keyed with. */
    const QUARTER_TURN: number[] = [0, Math.SQRT1_2, 0, Math.SQRT1_2];

    const IDENTITY: number[] = [0, 0, 0, 1];

    // the kind split.
    assert.deepEqual(
      namedFacts([
        [
          "spotTakesPosition",
          (): boolean =>
            accepts(
              track("/lights/key/position", "vec3", [0, 4], [0, 0, 0, 1, 2, 3]),
            ),
        ],
        [
          "spotTakesRotation",
          (): boolean =>
            accepts(
              track(
                "/lights/key/rotation",
                "quaternion",
                [0, 4],
                [...IDENTITY, ...QUARTER_TURN],
              ),
            ),
        ],
        [
          "sunTakesRotation",
          (): boolean =>
            accepts(
              track(
                "/lights/sun/rotation",
                "quaternion",
                [0, 4],
                [...IDENTITY, ...QUARTER_TURN],
              ),
            ),
        ],
        [
          "sunRefusesPosition",
          (): boolean =>
            reportsAt(
              track("/lights/sun/position", "vec3", [0, 4], [0, 0, 0, 1, 2, 3]),
              "$input.lightMotions[0].tracks[0].channel.pointer",
            ),
        ],
        [
          "bulbTakesPosition",
          (): boolean =>
            accepts(
              track("/lights/bulb/position", "vec3", [0, 4], [0, 0, 0, 1, 2, 3]),
            ),
        ],
        [
          "bulbRefusesRotation",
          (): boolean =>
            reportsAt(
              track(
                "/lights/bulb/rotation",
                "quaternion",
                [0, 4],
                [...IDENTITY, ...QUARTER_TURN],
              ),
              "$input.lightMotions[0].tracks[0].channel.pointer",
            ),
        ],
      ]),
      {
        spotTakesPosition: true,
        spotTakesRotation: true,
        sunTakesRotation: true,
        sunRefusesPosition: true,
        bulbTakesPosition: true,
        bulbRefusesRotation: true,
      },
      "placement is admitted where the kind carries it and refused where it does not",
    );

    // the joint rule, on both payload layouts, and the value type in front.
    assert.deepEqual(
      namedFacts([
        [
          "refusesNonUnitLinearKey",
          (): boolean =>
            reportsNonUnit(
              track(
                "/lights/key/rotation",
                "quaternion",
                [0, 4],
                [...IDENTITY, 0, 0, 0, 0.5],
              ),
            ),
        ],
        [
          "refusesNonUnitCubicKey",
          (): boolean =>
            reportsNonUnit(
              track(
                "/lights/key/rotation",
                "quaternion",
                [0, 4],
                [
                  // in-tangent, value, out-tangent per keyframe; only the values
                  // carry the rule, and the second one is not a rotation.
                  ...[0, 0, 0, 0],
                  ...IDENTITY,
                  ...[0, 0, 0, 0],
                  ...[0, 0, 0, 0],
                  ...[0, 0, 0, 0.5],
                  ...[0, 0, 0, 0],
                ],
                "cubicspline",
              ),
            ),
        ],
        [
          "refusesMisdeclaredValueType",
          (): boolean =>
            reportsAt(
              track(
                "/lights/key/rotation",
                "vec4",
                [0, 4],
                [...IDENTITY, ...QUARTER_TURN],
              ),
              "$input.lightMotions[0].tracks[0].channel.valueType",
            ),
        ],
        // Located at the component, not at the keyframe. A `w` of 2 is out of
        // `[-1, 1]` AND not unit length, and the joint rule reports the whole
        // value at `.values`; only the per-component range can report the eighth
        // number, so naming its index is what says the range rule is still there
        // rather than subsumed by the rule beside it.
        [
          "refusesOutOfRangeComponent",
          (): boolean =>
            reportsAt(
              track(
                "/lights/key/rotation",
                "quaternion",
                [0, 4],
                [...IDENTITY, 0, 0, 0, 2],
              ),
              "$input.lightMotions[0].tracks[0].values[7]",
            ),
        ],
      ]),
      {
        refusesNonUnitLinearKey: true,
        refusesNonUnitCubicKey: true,
        refusesMisdeclaredValueType: true,
        refusesOutOfRangeComponent: true,
      },
      "a rotation key that is not unit length is refused on either layout",
    );

    // a place in the world has no ceiling.
    assert.equal(
      accepts(
        track(
          "/lights/key/position",
          "vec3",
          [0, 4],
          [-1e6, -1e6, -1e6, 1e6, 1e6, 1e6],
        ),
      ),
      true,
      "a position track carries a place in the world, with no range to leave",
    );

    // renormalization exempts the rotation interior, and only it.
    assert.deepEqual(
      namedFacts([
        [
          "acceptsWildRotationTangents",
          (): boolean =>
            accepts(
              track(
                "/lights/key/rotation",
                "quaternion",
                [0, 4],
                [
                  ...[0, 0, 0, 0],
                  ...IDENTITY,
                  ...[50, 50, 50, 50],
                  ...[-50, -50, -50, -50],
                  ...QUARTER_TURN,
                  ...[0, 0, 0, 0],
                ],
                "cubicspline",
              ),
            ),
        ],
        [
          "refusesScalarDipBelowZero",
          (): boolean =>
            reportsAt(
              // Two in-range keys whose tangents drive the Hermite to -4 halfway
              // between them: an intensity no light can hold.
              track(
                "/lights/key/intensity",
                "scalar",
                [0, 2],
                [0, 1, -10, 10, 1, 0],
                "cubicspline",
              ),
              "$input.lightMotions[0].tracks[0].values",
            ),
        ],
      ]),
      { acceptsWildRotationTangents: true, refusesScalarDipBelowZero: true },
      "the cubic interior is exempt where playback renormalizes and refused where it does not",
    );

    // malformed shapes are refused without an additional unit-length fault.
    assert.deepEqual(
      namedFacts([
        [
          "unevenIsNotAlsoNonUnit",
          (): boolean =>
            !reportsNonUnit(
              track(
                "/lights/key/rotation",
                "quaternion",
                [0, 4],
                [...IDENTITY, 0, 0],
              ),
            ),
        ],
        [
          "unevenStillRefused",
          (): boolean =>
            reportsAt(
              track(
                "/lights/key/rotation",
                "quaternion",
                [0, 4],
                [...IDENTITY, 0, 0],
              ),
              "$input.lightMotions[0].tracks[0].values",
            ),
        ],
        // A payload of no numbers is not asserted to escape the joint rule: the
        // rule walks keyframes, and an empty payload states none for it to walk,
        // so no reading of it could ever produce one. The uneven payload above is
        // the case that can, since a rule reading its trailing part as a keyframe
        // would report exactly what that fact refuses.
        [
          "emptyStillRefused",
          (): boolean =>
            reportsAt(
              track("/lights/key/rotation", "quaternion", [0, 4], []),
              "$input.lightMotions[0].tracks[0].values",
            ),
        ],
      ]),
      {
        unevenIsNotAlsoNonUnit: true,
        unevenStillRefused: true,
        emptyStillRefused: true,
      },
      "malformed payloads are refused and incomplete rotation keys avoid unit faults",
    );
    const tiny: number = 2 ** -45;
    assert.equal(
      reportsAt(
        track(
          "/lights/key/intensity",
          "scalar",
          [0, 1],
          [0, 0, -tiny, tiny, 0, 0],
          "cubicspline",
        ),
        "$input.lightMotions[0].tracks[0].values",
      ),
      true,
      "tiny nonzero cubic dip cannot be discarded by an absolute derivative floor",
    );
    assert.equal(
      accepts(
        track(
          "/lights/key/intensity",
          "scalar",
          [0, 1],
          [0, 0, tiny, -tiny, 0, 0],
          "cubicspline",
        ),
      ),
      true,
      "opposite tiny tangents keep nonnegative intensity admitted",
    );
  });

  test("reports independent background, exposure and intensity faults", (): void => {
    const base: IAutoMovieSceneEnvironment = {
      image: null,
      background: { r: 0, g: 0, b: 0, a: null, hex: "#000000" },
      intensity: 0,
      rotationDeg: -720,
      exposure: Number.MIN_VALUE,
      toneMapping: "none",
      shadows: { enabled: false, type: "vsm" },
    };
    assert.deepEqual(
      AutoMovieEngineProductionValidation.validateSceneEnvironment({
        environment: base,
      }),
      { success: true },
      "valid lower boundaries are admitted",
    );
    const failed: IAutoMovieValidation = AutoMovieEngineProductionValidation.validateSceneEnvironment(
      {
        environment: {
          ...base,
          image: "studio.hdr",
          background: { r: 0, g: 0, b: 0, a: null, hex: "#ffffff" },
          intensity: -1,
          exposure: 0,
        },
      },
    );
    if (failed.success)
      throw new Error("The contradictory environment must be refused");
    assert.deepEqual(
      failed.violations.map(({ kind, path }) => [kind, path]),
      [
        ["type", "$input.background"],
        ["type", "$input.background.hex"],
        ["range", "$input.intensity"],
        ["range", "$input.exposure"],
      ],
      "the authored fields receive independent failures",
    );
  });

  test("reports each unresolved or out-of-range shot field", (): void => {
    /** The identity placement every staged object starts from. */
    function transform(): IAutoMovieTransform {
      return {
        translation: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      };
    }

    /** A scene camera looking from the origin with the given vertical field. */
    function camera(id: string, fovY: number): IAutoMovieCamera {
      return {
        id,
        transform: transform(),
        fovY,
        near: 0.1,
        far: 100,
        depthPrecision: { minimumDepthBits: 24, maximumStepMeters: 100 },
      };
    }

    /** A scene the shot validator cross-references without complaint. */
    function scene(): IAutoMovieScene {
      return {
        id: "sc",
        name: null,
        nodes: [
          {
            id: "hero",
            model: "m",
            transform: transform(),
            motion: null,
            pose: null,
          },
        ],
        cameras: [camera("cam", 50), camera("wide", 70)],
        lights: [
          {
            id: "key",
            transform: transform(),
            color: { r: 1, g: 1, b: 1, a: null, hex: null },
            intensity: 1,
            type: "spot",
            range: 10,
            coneAngle: 30,
          },
        ],
      };
    }

    /** A shot the validator accepts, so each case reports only what it broke. */
    function shot(overrides: Partial<IAutoMovieShot> = {}): IAutoMovieShot {
      return {
        id: "opening",
        name: null,
        scene: "sc",
        camera: "cam",
        cameraMotion: null,
        performances: [],
        objectMotions: [],
        duration: 2,
        ...overrides,
      };
    }

    /** An event the validator accepts. */
    function event(
      overrides: Partial<IAutoMovieInteractionEvent> = {},
    ): IAutoMovieInteractionEvent {
      return {
        id: "contact-1",
        kind: "contact",
        source: "collisionSolver",
        time: 1,
        actor: null,
        target: null,
        object: null,
        reaction: null,
        point: null,
        actionIndex: null,
        ...overrides,
      };
    }

    /** A camera intent span the validator accepts. */
    function intent(
      overrides: Partial<IAutoMovieCameraIntent> = {},
    ): IAutoMovieCameraIntent {
      return {
        start: 0,
        framing: "medium",
        move: "static",
        focus: null,
        focalLength: null,
        ...overrides,
      };
    }

    /**
     * A coverage take the validator accepts.
     *
     * Coverage plays another angle, so its camera is never the shot's own `cam`.
     */
    function take(
      overrides: Partial<IAutoMovieShotCoverage> = {},
    ): IAutoMovieShotCoverage {
      return {
        camera: "wide",
        cameraMotion: null,
        cameraIntent: [],
        ...overrides,
      };
    }

    /**
     * A light-time clip the validator accepts.
     *
     * The scene stages `key` as a spot light, so `/lights/key/intensity` addresses
     * a property that light actually carries.
     */
    function lightClip(overrides: Partial<IAutoMovieTrack> = {}): IAutoMovieClip {
      return {
        id: "key-fade",
        name: null,
        duration: 2,
        loop: "none",
        tracks: [
          {
            channel: {
              kind: "pointer",
              pointer: "/lights/key/intensity",
              valueType: "scalar",
            },
            times: [0, 1],
            values: [1, 0],
            interpolation: "linear",
            ...overrides,
          },
        ],
      };
    }

    /** An empty object clip with the given id. */
    function objectClip(id: string): IAutoMovieClip {
      return { id, name: null, duration: 1, loop: "none", tracks: [] };
    }

    function pathsOf(validation: IAutoMovieValidation): string[] {
      return validation.success === true
        ? []
        : validation.violations.map(
            (violation: IAutoMovieConstraintViolation): string => violation.path,
          );
    }

    interface IShotCase {
      title: string;
      shot: IAutoMovieShot;
      path: string;
    }

    assert.equal(
      AutoMovieEngineProductionValidation.validateShotArtifact(
        shot({ lightMotions: [] }),
        scene(),
        new Set<string>(["walk"]),
      ).success,
      true,
      "dense empty performance and motion arrays remain valid",
    );
    assert.equal(
      AutoMovieEngineProductionValidation.validateShotArtifact(
        shot({
          lightMotions: [],
          events: [event()],
          cameraIntent: [intent()],
          coverage: [take()],
        }),
        scene(),
        null,
      ).success,
      true,
      "dense event, intent and coverage metadata remain valid",
    );
    const stagedScene: IAutoMovieScene = scene();
    const clearanceScene: IAutoMovieScene = {
      ...stagedScene,
      cameras: stagedScene.cameras.map(
        (camera: IAutoMovieCamera): IAutoMovieCamera =>
          camera.id === "cam"
            ? {
                ...camera,
                clearance: {
                  body: { center: { x: 0, y: 0, z: 0 }, radius: 0.1 },
                  parentRig: null,
                },
              }
            : camera,
      ),
    };
    assert.equal(
      AutoMovieEngineProductionValidation.validateShotArtifact(
        shot({
          lightMotions: [],
          cameraClearance: [
            {
              camera: "cam",
              sampleRate: 1,
              sampleTimes: [0, 1, 2],
              intervals: 2,
              status: "clear",
              findings: [],
            },
          ],
        }),
        clearanceScene,
        null,
      ).success,
      true,
      "dense endpoint-inclusive clearance metadata remain valid",
    );
    const cases: IShotCase[] = [
      {
        title: "a shot naming another scene",
        shot: shot({ scene: "other" }),
        path: "$input.scene",
      },
      {
        title: "a shot naming an absent camera",
        shot: shot({ camera: "absent" }),
        path: "$input.camera",
      },
      {
        title: "a non-positive duration",
        shot: shot({ duration: 0 }),
        path: "$input.duration",
      },
      {
        title: "a performance naming a node the scene does not stage",
        shot: shot({
          performances: [{ node: "ghost", motion: null, startOffset: 0 }],
        }),
        path: "$input.performances[0].node",
      },
      {
        title: "a performance starting after the shot ends",
        shot: shot({
          performances: [{ node: "hero", motion: null, startOffset: 9 }],
        }),
        path: "$input.performances[0].startOffset",
      },
      {
        title: "a performance naming a motion outside the resolved registry",
        shot: shot({
          performances: [{ node: "hero", motion: "sprint", startOffset: 0 }],
        }),
        path: "$input.performances[0].motion",
      },
      {
        title: "duplicate object motion clip ids",
        shot: shot({ objectMotions: [objectClip("twin"), objectClip("twin")] }),
        path: "$input.objectMotions",
      },
      {
        title: "an event timed outside the shot's own clock",
        shot: shot({ events: [event({ time: 9 })] }),
        path: "$input.events[0].time",
      },
      {
        title: "an event timed before the shot starts",
        shot: shot({ events: [event({ time: -1 })] }),
        path: "$input.events[0].time",
      },

      {
        title: "a camera intent starting after the shot ends",
        shot: shot({ cameraIntent: [intent({ start: 9 })] }),
        path: "$input.cameraIntent[0].start",
      },

      {
        title: "a non-positive camera focal length",
        shot: shot({ cameraIntent: [intent({ focalLength: 0 })] }),
        path: "$input.cameraIntent[0].focalLength",
      },
      {
        title: "a coverage take naming a camera the scene does not stage",
        shot: shot({ coverage: [take({ camera: "absent" })] }),
        path: "$input.coverage[0].camera",
      },
      {
        title: "a coverage take playing the shot's own live camera",
        shot: shot({ coverage: [take({ camera: "cam" })] }),
        path: "$input.coverage[0].camera",
      },
      {
        title: "the same coverage camera declared twice",
        shot: shot({ coverage: [take(), take()] }),
        path: "$input.coverage[1].camera",
      },
      {
        title: "a coverage take carrying an out-of-clock camera intent",
        shot: shot({
          coverage: [take({ cameraIntent: [intent({ start: 9 })] })],
        }),
        path: "$input.coverage[0].cameraIntent[0].start",
      },
      {
        title: "a light clip channel that does not address by pointer",
        shot: shot({
          lightMotions: [
            lightClip({
              channel: { kind: "node", node: "key", path: "translation" },
            }),
          ],
        }),
        path: "$input.lightMotions[0].tracks[0].channel.kind",
      },
      {
        title: "a light pointer that names no light property",
        shot: shot({
          lightMotions: [
            lightClip({
              channel: {
                kind: "pointer",
                pointer: "/lights/key",
                valueType: "scalar",
              },
            }),
          ],
        }),
        path: "$input.lightMotions[0].tracks[0].channel.pointer",
      },
      {
        title: "a light pointer whose value type is not what the property is",
        shot: shot({
          lightMotions: [
            lightClip({
              channel: {
                kind: "pointer",
                pointer: "/lights/key/intensity",
                valueType: "vec3",
              },
              values: [0, 0, 0, 1, 1, 1],
            }),
          ],
        }),
        path: "$input.lightMotions[0].tracks[0].channel.valueType",
      },
      {
        title: "a light pointer addressing a light the scene does not stage",
        shot: shot({
          lightMotions: [
            lightClip({
              channel: {
                kind: "pointer",
                pointer: "/lights/ghost/intensity",
                valueType: "scalar",
              },
            }),
          ],
        }),
        path: "$input.lightMotions[0].tracks[0].channel.pointer",
      },
      {
        title: "duplicate light motion clip ids",
        shot: shot({ lightMotions: [lightClip(), lightClip()] }),
        // Both clips carry `key-fade`; the second is where the duplicate is
        // located, and the list path is the prefix that binds either report.
        path: "$input.lightMotions",
      },
    ];
    assert.deepEqual(
      namedFacts(
        cases.map((entry: IShotCase): readonly [string, () => boolean] => [
          entry.title,
          (): boolean => {
            const reported: string[] = pathsOf(
              AutoMovieEngineProductionValidation.validateShotArtifact(
                entry.shot,
                scene(),
                new Set(["walk"]),
              ),
            );
            // A prefix, because a uniqueness violation locates the entry it
            // found second (`$input.objectMotions[1].id`) while the field
            // this case names is the list itself.
            return reported.some((reportedPath: string): boolean =>
              reportedPath.startsWith(entry.path),
            );
          },
        ]),
      ),
      Object.fromEntries(
        cases.map((entry: IShotCase): [string, true] => [entry.title, true]),
      ),
      "the shot validator reports the located violation for each field",
    );
  });
});
