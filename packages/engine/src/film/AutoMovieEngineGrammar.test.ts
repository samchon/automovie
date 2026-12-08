import { throwsError } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  type IAutoMovieCamera,
  type IAutoMovieClip,
  type IAutoMovieGrammarDiagnostic,
  type IAutoMovieGrammarReading,
  type IAutoMovieGrammarShotObservation,
  type IAutoMovieGrammarSubjectObservation,
  type IAutoMovieInteractionEvent,
  type IAutoMovieMotion,
  IAutoMovieReviewNote,
  type IAutoMovieScene,
  type IAutoMovieSceneNode,
  type IAutoMovieShot,
} from "@automovie/interface";

import { AutoMovieEngineFraming, AutoMovieEngineGrammar } from "../index";
import { namedFacts } from "../internal/test/archetypes/namedFacts";
import {
  createFilmGrammarCase,
} from "../internal/test/engine/createFilmGrammarCase";
import {
  createFilmVisualReadCamera as camera,
} from "../internal/test/engine/createFilmVisualReadCamera";
import {
  createFilmVisualReadCameraMotion as camMotion,
} from "../internal/test/engine/createFilmVisualReadCameraMotion";
import {
  createFilmVisualReadRootMotion as rootMotion,
} from "../internal/test/engine/createFilmVisualReadRootMotion";
import {
  createFilmVisualReadTransform as t3,
} from "../internal/test/engine/createFilmVisualReadTransform";

/**
 * Field and domain fragments independently identifying each malformed contract
 * case.
 */
function expectation(name: string): readonly string[] {
  const fields: Record<string, readonly string[]> = {
    "zero duration": [".duration", "must be positive"],
    "zero camera fov": ["camera.start.fovY", "must be positive"],
    "camera fov at 180": ["camera.end.fovY", "below 180"],
    "zero camera aspect": ["camera.start.aspect", "must be positive"],
    "duplicate subject id": ["subject id", "duplicated"],
    "zero subject height": ["hero.height", "must be positive"],
    "negative subject radius": ["hero.radius", "must be non-negative"],
    "missing primary subject": ["Primary subject", "absent"],
    "repeated action-axis subject": ["Action axis", "repeats"],
    "missing first action-axis subject": [
      "Action axis",
      "two observed subjects",
    ],
    "missing second action-axis subject": [
      "Action axis",
      "two observed subjects",
    ],
    "duplicate style intent": ["styleIntent", "unique"],
  };
  const value: readonly string[] | undefined = fields[name];
  if (value === undefined)
    throw new Error(`Unspecified grammar refusal: ${name}`);
  return value;
}

/** Construct one origin-placed actor node for the numerical visibility reader. */
function node(id: string): IAutoMovieSceneNode {
  return {
    id,
    model: "m",
    transform: t3(0, 0, 0),
    motion: null,
    pose: null,
  };
}

/** Place the original actor and supplied camera in an otherwise empty scene. */
function scene(cam: IAutoMovieCamera): IAutoMovieScene {
  return {
    id: "s",
    name: null,
    nodes: [node("hero")],
    cameras: [cam],
    lights: [],
  };
}

/**
 * Construct the original one-second performance and apply the caller's isolated
 * shot override.
 */
function shot(over: Partial<IAutoMovieShot> = {}): IAutoMovieShot {
  return {
    id: "shot",
    name: null,
    scene: "s",
    camera: "cam",
    cameraMotion: null,
    performances: [{ node: "hero", motion: "m1", startOffset: 0 }],
    objectMotions: [],
    duration: 1,
    ...over,
  };
}

/** Run the framing metric for a single (camera, actor-position) pair. */
function framing(
  cam: IAutoMovieCamera,
  actor: IAutoMovieMotion,
  shotOver: Partial<IAutoMovieShot> = {},
): IAutoMovieReviewNote[] {
  return AutoMovieEngineGrammar.reviewVisualRead({
    beat: "b1",
    scene: scene(cam),
    shot: shot(shotOver),
    motions: [actor],
    sampleRate: 1,
  });
}

/**
 * Construct the original hit record, preserving caller overrides for each
 * contact case.
 */
function hitEvent(
  over: Partial<IAutoMovieInteractionEvent> = {},
): IAutoMovieInteractionEvent {
  return {
    id: "e",
    kind: "hit",
    source: "impactOutput",
    time: 0,
    actor: null,
    target: "hero",
    object: null,
    point: { x: 0, y: 0, z: 0 },
    actionIndex: null,
    reaction: null,
    ...over,
  };
}

/** Contact metric only: an invalid camera skips framing, isolating the sweep. */
function contact(
  actor: IAutoMovieMotion,
  events: IAutoMovieInteractionEvent[],
  contactRadius?: number,
): IAutoMovieReviewNote[] {
  return AutoMovieEngineGrammar.reviewVisualRead({
    beat: "b1",
    scene: scene(camera()),
    shot: shot({ camera: "nope", events }),
    motions: [actor],
    sampleRate: 1,
    contactRadius,
  });
}

/** Two performing actors "a" and "b" over the default origin camera. */
function silhouette(
  a: IAutoMovieMotion,
  b: IAutoMovieMotion,
  silhouetteRadius?: number,
): IAutoMovieReviewNote[] {
  return AutoMovieEngineGrammar.reviewVisualRead({
    beat: "b1",
    scene: {
      id: "s",
      name: null,
      nodes: [node("a"), node("b")],
      cameras: [camera()],
      lights: [],
    },
    shot: shot({
      performances: [
        { node: "a", motion: "ma", startOffset: 0 },
        { node: "b", motion: "mb", startOffset: 0 },
      ],
    }),
    motions: [a, b],
    sampleRate: 1,
    silhouetteRadius,
  });
}

describe("AutoMovieEngineGrammar.grammarDiagnosticsToReviewNotes", (): void => {
  /**
   * Camera geometry and authored style intent jointly determine film findings.
   *
   * Scenarios:
   *
   * 1. Screen reversals and shallow same-size cuts report independently; jump-cut
   *    intent suppresses only its mapped warning, and moving-camera reads agree.
   * 2. Reverse, continuing, vertical and off-lens eyelines distinguish broken screen
   *    relations from neutral or continuous views.
   * 3. Measured size, displacement and entering subjects require their own
   *    framing/re-establishing feedback without duplicate findings.
   * 4. Pacing intent and review-note conversion preserve the analyzer's guidance.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify axis and cut findings, readable eyeline alternatives, measured size and displacement and preserved pacing guidance.
   * @evidence contracts/development/testing.md#behavioral-verification The test submits composed camera and subject observations to the grammar owner, compares each family of diagnostic, and converts current diagnostics into review notes for the authored context.
   * @evidence contracts/development/testing.md#independent-expectations Independent shot geometry and intent differ one premise at a time. Camera sides and shallow observed cuts trigger distinct findings. Projected screen directions, measured sizes and actor entries supply their own expectations, and the allowed jump-cut intent suppresses only its mapped warning.
   */
  test("camera geometry and authored style intent jointly determine film findings", (): void => {
    const {
      point,
      cameraSample,
      camera,
      subject,
      shot,
      reportedGrammar,
      codes,
    }: ReturnType<typeof createFilmGrammarCase> = createFilmGrammarCase();
    const movingRight: IAutoMovieGrammarShotObservation = shot("moving-right", {
      subjects: [subject("hero", point(-0.5, 0, 0), point(0.5, 0, 0))],
    });
    const movingLeft: IAutoMovieGrammarShotObservation = shot("moving-left", {
      camera: camera(point(0.2, 0.9, 3)),
      subjects: [subject("hero", point(0.5, 0, 0), point(-0.5, 0, 0))],
    });
    const unsuppressed: string[] = codes([movingRight, movingLeft]);
    assert.deepEqual(namedFacts([
        [
          "jumpCutReported",
          (): boolean => unsuppressed.includes("grammar-jump-cut"),
        ],
        [
          "screenDirectionReported",
          (): boolean => unsuppressed.includes("grammar-screen-direction"),
        ],
      ]), { jumpCutReported: true, screenDirectionReported: true }, "same-size shallow cut and screen reversal both report");
    const suppressed: string[] = codes([
      movingRight,
      { ...movingLeft, styleIntent: ["jump-cut"] },
    ]);
    assert.deepEqual(namedFacts([
        [
          "jumpCutSuppressed",
          (): boolean => suppressed.includes("grammar-jump-cut") === false,
        ],
        [
          "screenDirectionKept",
          (): boolean => suppressed.includes("grammar-screen-direction"),
        ],
      ]), { jumpCutSuppressed: true, screenDirectionKept: true }, "jump-cut style intent suppresses only its exact warning");
    const followedRight: IAutoMovieGrammarShotObservation = shot(
      "followed-right",
      {
        camera: {
          start: cameraSample(point(0, 0.9, 3)),
          end: cameraSample(point(1, 0.9, 3), point(1, 0.9, 0)),
        },
        subjects: [subject("hero", point(0, 0, 0), point(1, 0, 0))],
      },
    );
    assert.ok(codes([movingRight, followedRight]).includes("grammar-screen-direction") ===
        false, "following camera keeps matching world motion screen-neutral");
    const truckLeft: IAutoMovieGrammarShotObservation = shot("truck-left", {
      camera: {
        start: cameraSample(point(-1, 0.9, 3), point(-1, 0.9, 0)),
        end: cameraSample(point(1, 0.9, 3), point(1, 0.9, 0)),
      },
      subjects: [subject("hero", point(0, 0, 0))],
    });
    assert.ok(codes([movingRight, truckLeft]).includes("grammar-screen-direction"), "moving camera contributes to screen-direction measurement");
    const elevated: IAutoMovieGrammarShotObservation = shot("elevated", {
      camera: camera(point(0, 7.971, 7.071)),
    });
    const levelWide: IAutoMovieGrammarShotObservation = shot("level-wide", {
      camera: camera(point(0, 0.9, 10)),
    });
    assert.ok(codes([levelWide, elevated]).includes("grammar-jump-cut") === false, "three-dimensional camera angle accepts an elevation change above 30 degrees");
    const relocatedSameBearing: IAutoMovieGrammarShotObservation = shot(
      "relocated-same-bearing",
      {
        camera: camera(point(20, 0.9, 3), point(20, 0.9, 0)),
        subjects: [subject("hero", point(20, 0, 0))],
      },
    );
    assert.ok(codes([shot("before-relocation"), relocatedSameBearing]).includes(
        "grammar-jump-cut",
      ), "cut angle uses each camera's respective subject boundary position");

    const looking: IAutoMovieGrammarShotObservation = shot("looking", {
      camera: camera(point(0, 0.9, 5)),
      subjects: [
        subject("hero", point(0, 0, 0), point(0, 0, 0), {
          target: "target",
          point: point(1, 0, 0),
        }),
      ],
    });
    const reverseEyeline: IAutoMovieGrammarShotObservation = shot(
      "reverse-eyeline",
      {
        camera: camera(point(0, 0.9, -5)),
        subjects: [
          subject("hero", point(0, 0, 0)),
          subject("target", point(1, 0, 0), point(1, 0, 0), {
            target: "hero",
            point: point(0, 0, 0),
          }),
        ],
        primarySubject: "target",
      },
    );
    assert.ok(codes([looking, reverseEyeline]).includes("grammar-eyeline"), "primary switch with a non-opposite reverse relation diagnoses eyeline");
    assert.ok(codes([
        looking,
        { ...reverseEyeline, styleIntent: ["eyeline-break"] },
      ]).includes("grammar-eyeline") === false, "eyeline-break suppresses only the eyeline warning");
    const verticalLook: IAutoMovieGrammarShotObservation = shot("vertical-look", {
      subjects: [
        subject("hero", point(0, 0, 0), point(0, 0, 0), {
          target: "target",
          point: point(0, 1, 0),
        }),
      ],
    });
    const brokenVerticalLook: IAutoMovieGrammarShotObservation = shot(
      "broken-vertical-look",
      {
        subjects: [
          subject("hero", point(0, 0, 0), point(0, 0, 0), {
            target: "target",
            point: point(1, -1, 0),
          }),
        ],
      },
    );
    assert.ok(reportedGrammar({
        shots: [verticalLook, brokenVerticalLook],
      }).some(
        (diagnostic: IAutoMovieGrammarDiagnostic): boolean =>
          diagnostic.code === "grammar-eyeline" &&
          diagnostic.fact.includes("screen-center/above") &&
          diagnostic.fact.includes("screen-right/below"),
      ), "continuing eyeline compares horizontal and vertical screen components");
    assert.ok(codes([
        verticalLook,
        {
          ...brokenVerticalLook,
          id: "unrelated-look",
          subjects: [
            subject("hero", point(0, 0, 0), point(0, 0, 0), {
              target: "other",
              point: point(1, -1, 0),
            }),
          ],
        },
      ]).includes("grammar-eyeline") === false, "unrelated gaze targets are not compared as one eyeline");
    assert.ok(codes([
        verticalLook,
        {
          ...brokenVerticalLook,
          id: "behind-look",
          subjects: [
            subject("hero", point(0, 0, 0), point(0, 0, 0), {
              target: "target",
              point: point(0, 0, 10),
            }),
          ],
        },
      ]).includes("grammar-eyeline") === false, "gaze point behind the lens does not fabricate an eyeline side");
    assert.ok(codes([
        looking,
        {
          ...reverseEyeline,
          id: "matched-eyeline",
          camera: camera(point(0, 0.9, 5)),
        },
      ]).includes("grammar-eyeline") === false, "primary switch with the opposite reverse relation preserves eyeline");

    const wrongSize: IAutoMovieGrammarShotObservation = shot("wrong-size", {
      camera: camera(point(0, 0.9, 5)),
      declaredShotSize: "close",
    });
    assert.ok(codes([wrongSize]).includes("grammar-shot-size"), "measured subject scale diagnoses declared shot size");
    const displaced: IAutoMovieGrammarShotObservation = shot("displaced", {
      camera: camera(point(20, 0.9, 3), point(20, 0.9, 0)),
      subjects: [subject("hero", point(20, 0, 0))],
    });
    assert.ok(codes([shot("origin"), displaced]).includes("grammar-reestablish"), "large displacement in a tight cut requires re-establishment");
    assert.ok(codes([
        shot("origin-style"),
        {
          ...displaced,
          id: "displaced-style",
          styleIntent: ["tight-reestablish"],
        },
      ]).includes("grammar-reestablish") === false, "tight-reestablish suppresses only its matching warning");
    const entrant: IAutoMovieGrammarShotObservation = shot("entrant", {
      subjects: [
        subject("hero", point(0, 0, 0)),
        subject("newcomer", point(1, 0, 0)),
      ],
    });
    assert.ok(codes([shot("before-entrant"), entrant]).includes("grammar-reestablish"), "new subject entering a tight shot requires re-establishment");
    assert.equal(reportedGrammar({
        shots: [
          shot("before-both"),
          {
            ...displaced,
            id: "displaced-with-entrant",
            subjects: [
              ...displaced.subjects,
              subject("newcomer", point(21, 0, 0)),
            ],
          },
        ],
      }).filter(
        (diagnostic: IAutoMovieGrammarDiagnostic): boolean =>
          diagnostic.code === "grammar-reestablish",
      ).length, 1, "a displacement plus entrant produces one re-establish diagnostic");
    assert.ok(codes([
        { ...shot("rhythmic"), styleIntent: ["rhythmic-pacing"] },
        shot("rhythmic-tail"),
      ]).includes("grammar-pacing") === false, "rhythmic-pacing on any participating shot suppresses sequence pacing");

    const diagnostics: IAutoMovieGrammarDiagnostic[] = reportedGrammar({
      shots: [wrongSize, { ...displaced, duration: 3 }],
    });
    assert.deepEqual(namedFacts([
        [
          "pacingReported",
          (): boolean =>
            diagnostics.some(
              (diagnostic: IAutoMovieGrammarDiagnostic): boolean =>
                diagnostic.code === "grammar-pacing",
            ),
        ],
        [
          "allCarryGuidance",
          (): boolean =>
            diagnostics.every(
              (diagnostic: IAutoMovieGrammarDiagnostic): boolean =>
                diagnostic.fact.length !== 0 &&
                diagnostic.impact.length !== 0 &&
                diagnostic.recovery.length !== 0,
            ),
        ],
      ]), { pacingReported: true, allCarryGuidance: true }, "every diagnostic carries fact impact and recovery");
    const notes: IAutoMovieReviewNote[] = AutoMovieEngineGrammar.grammarDiagnosticsToReviewNotes(
      {
        beat: "beat-grammar",
        diagnostics,
      },
    );
    assert.ok(notes.length === diagnostics.length &&
        notes.every(
          (note: IAutoMovieReviewNote, index: number): boolean =>
            note.tier === "visual" &&
            note.beat === "beat-grammar" &&
            note.issue.startsWith(`${diagnostics[index]!.code}: `) &&
            note.suggestion === diagnostics[index]!.recovery,
        ), "review socket preserves diagnostic identity and recovery");
  });
});

describe("AutoMovieEngineGrammar.readFilmGrammar", (): void => {
  /**
   * Grammar observations reject malformed geometry before projection.
   *
   * Scenarios:
   *
   * 1. Empty edits and explicit positive thresholds are accepted.
   * 2. Every framing-height class and the smallest/largest positive finite
   *    occupancies are reachable; matching size and behind-camera subjects avoid
   *    fabricated size findings.
   * 3. Duplicate shot/subject ids, invalid thresholds and out-of-range observation
   *    scalar/reference/style fields receive the field's own refusal.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify valid thresholds and framing classes, behind-camera behavior and separately malformed geometry, references and style inputs.
   * @evidence contracts/development/testing.md#behavioral-verification The test reads film grammar and its shot-size classifier for prepared positive extrema and ordinary observations, then submits each malformed observation and compares its field-addressed refusal.
   * @evidence contracts/development/testing.md#independent-expectations The selected occupancies are the reciprocal adopted full, medium and close visible fractions, and positive finite numeric extrema remain valid. Behind-camera data provides no valid width or height locating a subject. Each malformed ID, scalar or reference is authored at a known source position.
   */
  test("grammar observations reject malformed geometry before projection", (): void => {
    const {
      point,
      camera,
      subject,
      shot,
      reportedGrammar,
      codes,
    }: ReturnType<typeof createFilmGrammarCase> = createFilmGrammarCase();
    function rejects(
      name: string,
      mutate: (input: IAutoMovieGrammarShotObservation) => void,
    ): void {
      assert.ok(throwsError((): void => {
          const input: IAutoMovieGrammarShotObservation = structuredClone(
            shot(`invalid-${name}`),
          );
          mutate(input);
          reportedGrammar({ shots: [input] });
        }, expectation(name)), name);
    }
    assert.deepEqual(reportedGrammar({ shots: [] }), [], "empty edit has no pacing or grammar diagnostic");
    assert.equal(AutoMovieEngineFraming.classifyGrammarShotSize(Number.MIN_VALUE), "wide", "smallest positive occupancy remains wide");
    assert.equal(AutoMovieEngineFraming.classifyGrammarShotSize(Number.MAX_VALUE), "close", "largest finite occupancy remains close");
    assert.equal(AutoMovieEngineFraming.classifyGrammarShotSize(1 / 4), "wide", "occupancy classification follows framing-height grammar");
    assert.deepEqual(namedFacts([
        [
          "classifyGrammarShotSizeFull",
          (): boolean =>
            AutoMovieEngineFraming.classifyGrammarShotSize(1 / 1.15) === "full",
        ],
        [
          "classifyGrammarShotSizeMedium",
          (): boolean =>
            AutoMovieEngineFraming.classifyGrammarShotSize(1 / 0.62) === "medium",
        ],
        [
          "classifyGrammarShotSizeClose",
          (): boolean =>
            AutoMovieEngineFraming.classifyGrammarShotSize(1 / 0.28) === "close",
        ],
      ]), {
        classifyGrammarShotSizeFull: true,
        classifyGrammarShotSizeMedium: true,
        classifyGrammarShotSizeClose: true,
      }, "all framing-height classes are reachable");
    assert.ok(codes([
        {
          ...shot("matching-size"),
          declaredShotSize: "full",
        },
      ]).includes("grammar-shot-size") === false, "matching measured and declared framing stays silent");
    assert.ok(codes([
        {
          ...shot("behind-camera"),
          camera: camera(point(0, 0.9, 0), point(0, 0.9, -1)),
          subjects: [subject("hero", point(0, 0, 5))],
          declaredShotSize: "close",
        },
      ]).includes("grammar-shot-size") === false, "subject behind the camera has no fabricated shot-size diagnostic");
    assert.ok(throwsError(
        (): "wide" | "full" | "medium" | "close" =>
          AutoMovieEngineFraming.classifyGrammarShotSize(0),
        ["frameOccupancy", "must be positive"],
      ), "zero occupancy is invalid");
    assert.ok(throwsError(
        (): IAutoMovieGrammarDiagnostic[] =>
          reportedGrammar({ shots: [shot("duplicate"), shot("duplicate")] }),
        ["shot id", "duplicated"],
      ), "duplicate shot ids are invalid");
    assert.ok(throwsError(
        (): IAutoMovieGrammarDiagnostic[] =>
          reportedGrammar({
            shots: [shot("valid")],
            minimumCutAngleDegrees: 0,
          }),
        ["minimumCutAngleDegrees", "must be positive"],
      ), "non-positive cut angle is invalid");
    assert.ok(throwsError(
        (): IAutoMovieGrammarDiagnostic[] =>
          reportedGrammar({
            shots: [shot("valid-distance")],
            reestablishDistance: 0,
          }),
        ["reestablishDistance", "must be positive"],
      ), "non-positive re-establish distance is invalid");
    assert.ok(reportedGrammar({
        shots: [shot("explicit-thresholds")],
        minimumCutAngleDegrees: 45,
        reestablishDistance: 20,
      }).length === 1, "explicit positive thresholds are accepted");
    rejects("zero duration", (input: IAutoMovieGrammarShotObservation): void => {
      input.duration = 0;
    });
    rejects(
      "zero camera fov",
      (input: IAutoMovieGrammarShotObservation): void => {
        input.camera.start.fovY = 0;
      },
    );
    rejects(
      "camera fov at 180",
      (input: IAutoMovieGrammarShotObservation): void => {
        input.camera.end.fovY = 180;
      },
    );
    rejects(
      "zero camera aspect",
      (input: IAutoMovieGrammarShotObservation): void => {
        input.camera.start.aspect = 0;
      },
    );
    rejects(
      "duplicate subject id",
      (input: IAutoMovieGrammarShotObservation): void => {
        input.subjects.push(structuredClone(input.subjects[0]!));
      },
    );
    rejects(
      "zero subject height",
      (input: IAutoMovieGrammarShotObservation): void => {
        input.subjects[0]!.height = 0;
      },
    );
    rejects(
      "negative subject radius",
      (input: IAutoMovieGrammarShotObservation): void => {
        input.subjects[0]!.radius = -1;
      },
    );
    rejects(
      "missing primary subject",
      (input: IAutoMovieGrammarShotObservation): void => {
        input.primarySubject = "missing";
      },
    );
    rejects(
      "repeated action-axis subject",
      (input: IAutoMovieGrammarShotObservation): void => {
        input.actionAxis = ["hero", "hero"];
      },
    );
    rejects(
      "missing first action-axis subject",
      (input: IAutoMovieGrammarShotObservation): void => {
        input.actionAxis = ["missing", "hero"];
      },
    );
    rejects(
      "missing second action-axis subject",
      (input: IAutoMovieGrammarShotObservation): void => {
        input.actionAxis = ["hero", "missing"];
      },
    );
    rejects(
      "duplicate style intent",
      (input: IAutoMovieGrammarShotObservation): void => {
        input.styleIntent = ["jump-cut", "jump-cut"];
      },
    );
  });

  /**
   * Action-axis continuity uses the actual outgoing/incoming camera boundaries.
   *
   * Scenarios:
   *
   * 1. A hidden opposite-half-plane cut reports; a neutral intermediary does not.
   * 2. An on-screen crossing or a rotating subject axis preserves visible geography.
   * 3. Reversed collection spelling and different axis subjects do not fabricate
   *    findings.
   * 4. Recovery names the axis-cross intent, which suppresses that finding and is
   *    exercised.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify hidden crossing, visible crossing, a neutral intermediary, rotated axes and the precise allowed intent.
   * @evidence contracts/development/testing.md#behavioral-verification The test reads grammar from the supplied outgoing and incoming camera observations and compares axis findings across on-screen, hidden and declared variants.
   * @evidence contracts/development/testing.md#independent-expectations The two sides of the authored opposing plane are known independently from the subjects and cameras. A visible traversal, neutral bridge or changed subject pair alters that premise. Merely reversing collection order does not change the geographic relation.
   */
  test("action-axis continuity uses the actual outgoing/incoming camera boundaries", (): void => {
    const {
      point,
      cameraSample,
      camera,
      subject,
      shot,
      reportedGrammar,
      codes,
    }: ReturnType<typeof createFilmGrammarCase> = createFilmGrammarCase();
    const axisSubjects: IAutoMovieGrammarSubjectObservation[] = [
      subject("alpha", point(-1, 0, 0)),
      subject("bravo", point(1, 0, 0)),
    ];
    const positive: IAutoMovieGrammarShotObservation = shot("positive", {
      camera: camera(point(0, 1, 5)),
      subjects: axisSubjects,
      primarySubject: null,
      actionAxis: ["alpha", "bravo"],
    });
    const negative: IAutoMovieGrammarShotObservation = shot("negative", {
      camera: camera(point(0, 1, -5)),
      subjects: [...axisSubjects].reverse(),
      primarySubject: null,
      actionAxis: ["bravo", "alpha"],
    });
    assert.ok(codes([positive, negative]).includes("grammar-axis-crossed"), "hidden action-axis crossing is diagnosed");
    const neutral: IAutoMovieGrammarShotObservation = shot("neutral", {
      camera: camera(point(0, 5, 0)),
      subjects: axisSubjects,
      primarySubject: null,
      actionAxis: ["alpha", "bravo"],
    });
    assert.ok(codes([positive, neutral, negative]).includes("grammar-axis-crossed") ===
        false, "neutral intermediary removes the axis crossing");
    const rotatingAxis: IAutoMovieGrammarShotObservation = shot("rotating-axis", {
      camera: camera(point(5, 1, 5)),
      subjects: [
        subject("alpha", point(-1, 0, 0), point(0, 0, -1)),
        subject("bravo", point(1, 0, 0), point(0, 0, 1)),
      ],
      primarySubject: null,
      actionAxis: ["alpha", "bravo"],
    });
    const afterRotation: IAutoMovieGrammarShotObservation = shot(
      "after-rotation",
      {
        camera: camera(point(5, 1, 5)),
        subjects: [
          subject("alpha", point(0, 0, -1)),
          subject("bravo", point(0, 0, 1)),
        ],
        primarySubject: null,
        actionAxis: ["alpha", "bravo"],
      },
    );
    assert.ok(codes([rotatingAxis, afterRotation]).includes("grammar-axis-crossed") ===
        false, "outgoing end axis and incoming start axis define the cut boundary");
    const visibleCrossing: IAutoMovieGrammarShotObservation = shot(
      "visible-crossing",
      {
        camera: {
          start: cameraSample(point(0, 1, 5)),
          end: cameraSample(point(0, 1, -5)),
        },
        subjects: axisSubjects,
        primarySubject: null,
        actionAxis: ["alpha", "bravo"],
      },
    );
    assert.ok(codes([visibleCrossing, positive]).includes("grammar-axis-crossed") ===
        false, "camera crossing the action axis inside a shot legalizes the next cut");
    assert.ok(codes([positive, { ...positive, id: "positive-again" }]).includes(
        "grammar-axis-crossed",
      ) === false, "same action-axis half-plane stays continuous");
    const incomingCrossing: IAutoMovieGrammarShotObservation = {
      ...visibleCrossing,
      id: "incoming-visible-crossing",
      camera: {
        start: cameraSample(point(0, 1, -5)),
        end: cameraSample(point(0, 1, 5)),
      },
    };
    assert.ok(codes([positive, incomingCrossing]).includes("grammar-axis-crossed") ===
        false, "incoming on-screen camera crossing legalizes its boundary");
    assert.ok(codes([
        {
          ...positive,
          id: "axis-alpha-bravo",
          subjects: [...axisSubjects, subject("charlie", point(0, 0, 1))],
        },
        {
          ...negative,
          id: "axis-alpha-charlie",
          subjects: [...axisSubjects, subject("charlie", point(0, 0, 1))],
          actionAxis: ["alpha", "charlie"],
        },
      ]).includes("grammar-axis-crossed") === false, "different action axes do not fabricate a crossing");
    assert.deepEqual(reportedGrammar({ shots: [positive, negative] }), reportedGrammar({
        shots: [
          { ...positive, subjects: [...positive.subjects].reverse() },
          {
            ...negative,
            subjects: [...negative.subjects].reverse(),
            actionAxis: ["alpha", "bravo"],
          },
        ],
      }), "subject and action-axis collection spelling normalize deterministically");

    const crossing: IAutoMovieGrammarReading = AutoMovieEngineGrammar.readFilmGrammar(
      {
        shots: [positive, negative],
      },
    );
    assert.ok(crossing.reported.some(
        (diagnostic: IAutoMovieGrammarDiagnostic): boolean =>
          diagnostic.code === "grammar-axis-crossed" &&
          diagnostic.recovery.includes("mark axis-cross"),
      ), "crossing recovery exposes its supported style intent");
    const marked: IAutoMovieGrammarReading = AutoMovieEngineGrammar.readFilmGrammar(
      {
        shots: [positive, { ...negative, styleIntent: ["axis-cross"] }],
      },
    );
    assert.ok(marked.reported.every(
        (diagnostic: IAutoMovieGrammarDiagnostic): boolean =>
          diagnostic.code !== "grammar-axis-crossed",
      ) && marked.unmatched.length === 0, "following the recovery suppresses only the intended crossing");
  });
});

describe("AutoMovieEngineGrammar.reviewVisualRead", (): void => {
  /**
   * `reviewVisualRead` (#1177) computes deterministic visual-read advisory notes
   * (`tier: "visual"`, D015: notes, not gates).
   *
   * Subject-in-frame scenarios:
   *
   * 1. A subject 5 m down the camera's −Z stays centered: no note; the default
   *    sample rate and an explicit aspect frame it too.
   * 2. A subject above/behind/past-far/beside the frustum each earns exactly one
   *    note; the above-frame case also checks the subject name and visual tier.
   * 3. No live camera, a zero/too-wide FOV, and far≤near read nothing.
   * 4. A craning camera is sampled, not read as static; a move missing its rotation
   *    or translation track falls back to the static component.
   * 5. A held (null-motion) performance, a missing motion, and a missing node are
   *    skipped, not errored.
   *
   * Contact-connection scenarios (isolated with an invalid camera):
   *
   * 6. A hit landing on the target connects (no note); landing past the body radius
   *    reads as a miss; a `contact`-kind event checks the same way.
   * 7. A non-impact event (grab), a null point, a null target, a target that does
   *    not perform, and a held target are skipped; a generous contactRadius
   *    tolerates the offset.
   *
   * Silhouette-separation scenarios (two performing actors):
   *
   * 8. Actors stacked on the camera line merge into one blob; actors spread across
   *    the frame do not; a large silhouette radius merges the spread pair; an
   *    actor inside the near plane is a framing note, not a silhouette merge.
   * 9. Precomputed film-grammar diagnostics enter this same visual-note backlog.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify advisory framing, contact and silhouette cases, omitted or invalid metadata and integrated grammar feedback.
   * @evidence contracts/development/testing.md#behavioral-verification The test invokes the real visual-read reviewer for prepared moving and static views, contact variants and paired actor silhouettes. It compares note counts, tier, relevant subjects and integrated grammar guidance.
   * @evidence contracts/development/testing.md#independent-expectations The centered subject lies five metres along the camera's forward ray, whereas the explicit outside and behind positions fail their different bounds. Fixture contact points and radii distinguish a real overlap and a miss. Co-projected silhouettes merge while separate visible subjects stay distinct.
   */
  test("`reviewVisualRead` (#1177) computes deterministic visual-read advisory notes (`tier", (): void => {
    assert.equal(framing(camera(), rootMotion("m1", 0, 0, -5)).length, 0, "a centered subject earns no note");

    // defaults hold: omit sampleRate (→ 24) and pass an explicit aspect.
    assert.equal(AutoMovieEngineGrammar.reviewVisualRead({
        beat: "b1",
        scene: scene(camera()),
        shot: shot(),
        motions: [rootMotion("m1", 0, 0, -5)],
        aspect: 1,
      }).length, 0, "the default sample rate and an explicit aspect still frame a centered subject");

    const above: IAutoMovieReviewNote[] = framing(
      camera(),
      rootMotion("m1", 0, 10, -5),
    );
    assert.deepEqual(namedFacts([
        ["above", (): boolean => above.length === 1],
        ["aboveTierVisual", (): boolean => above[0]!.tier === "visual"],
        ["aboveBeatB1", (): boolean => above[0]!.beat === "b1"],
        ["aboveIssueIncludes", (): boolean => above[0]!.issue.includes("hero")],
      ]), {
        above: true,
        aboveTierVisual: true,
        aboveBeatB1: true,
        aboveIssueIncludes: true,
      }, "a subject above the frame earns one visual note");
    assert.equal(framing(camera(), rootMotion("m1", 0, 0, 5)).length, 1, "a subject behind the camera earns a note");
    assert.equal(framing(camera(), rootMotion("m1", 0, 0, -200)).length, 1, "a subject past the far plane earns a note");
    assert.equal(framing(camera(), rootMotion("m1", 20, 0, -5)).length, 1, "a subject beside the frame earns a note");

    // 6-9. degenerate cameras read nothing.
    assert.equal(framing(camera(), rootMotion("m1", 0, 10, -5), { camera: "nope" }).length, 0, "no live camera reads nothing");
    assert.equal(framing(camera({ fovY: 0 }), rootMotion("m1", 0, 10, -5)).length, 0, "a zero FOV reads nothing");
    assert.equal(framing(camera({ fovY: 200 }), rootMotion("m1", 0, 10, -5)).length, 0, "a >=180 FOV reads nothing");
    assert.equal(framing(camera({ near: 100, far: 1 }), rootMotion("m1", 0, 0, -5)).length, 0, "far <= near reads nothing");

    // 10. a camera crane samples the move: a centered subject leaves frame as the
    // camera rises to y=50 by t=1.
    const crane: IAutoMovieClip = camMotion([
      {
        channel: { kind: "node", node: "cam", path: "translation" },
        times: [0, 1],
        values: [0, 0, 0, 0, 50, 0],
        interpolation: "linear",
      },
      {
        channel: { kind: "node", node: "cam", path: "rotation" },
        times: [0, 1],
        values: [0, 0, 0, 1, 0, 0, 0, 1],
        interpolation: "linear",
      },
    ]);
    assert.equal(framing(camera(), rootMotion("m1", 0, 0, -5), { cameraMotion: crane })
        .length, 1, "a craning camera drops the subject out of frame");

    // 11. camera move with no rotation track → falls back to static rotation.
    const noRot: IAutoMovieClip = camMotion([
      {
        channel: { kind: "node", node: "cam", path: "translation" },
        times: [0, 1],
        values: [0, 0, 0, 0, 0, 0],
        interpolation: "linear",
      },
    ]);
    assert.equal(framing(camera(), rootMotion("m1", 0, 0, -5), { cameraMotion: noRot })
        .length, 0, "a move missing its rotation track keeps the subject framed");
    // 12. camera move with no translation track → falls back to static position.
    const noPos: IAutoMovieClip = camMotion([
      {
        channel: { kind: "node", node: "cam", path: "rotation" },
        times: [0, 1],
        values: [0, 0, 0, 1, 0, 0, 0, 1],
        interpolation: "linear",
      },
    ]);
    assert.equal(framing(camera(), rootMotion("m1", 0, 0, -5), { cameraMotion: noPos })
        .length, 0, "a move missing its translation track keeps the subject framed");

    // 13-15. skips, never errors.
    assert.equal(framing(camera(), rootMotion("m1", 0, 10, -5), {
        performances: [{ node: "hero", motion: null, startOffset: 0 }],
      }).length, 0, "a held (null-motion) performance is skipped");
    assert.equal(framing(camera(), rootMotion("m1", 0, 10, -5), {
        performances: [{ node: "hero", motion: "ghost", startOffset: 0 }],
      }).length, 0, "a missing motion is skipped");
    assert.equal(framing(camera(), rootMotion("m1", 0, 10, -5), {
        performances: [{ node: "ghost", motion: "m1", startOffset: 0 }],
      }).length, 0, "a missing node is skipped");

    // contact-connection: a hit whose point lands on the target reads as
    // connected; landing past the body radius reads as a miss.
    const heroAtOrigin: IAutoMovieMotion = rootMotion("m1", 0, 0, 0);
    assert.equal(contact(heroAtOrigin, [hitEvent({ point: { x: 0, y: 0, z: 0 } })]).length, 0, "a hit that lands on the target connects");
    const miss: IAutoMovieReviewNote[] = contact(heroAtOrigin, [
      hitEvent({ point: { x: 5, y: 0, z: 0 } }),
    ]);
    assert.deepEqual(namedFacts([
        ["miss", (): boolean => miss.length === 1],
        ["missTierVisual", (): boolean => miss[0]!.tier === "visual"],
        ["missIssueIncludes", (): boolean => miss[0]!.issue.includes("hero")],
        ["missIssueIncludes2", (): boolean => miss[0]!.issue.includes("hit")],
      ]), {
        miss: true,
        missTierVisual: true,
        missIssueIncludes: true,
        missIssueIncludes2: true,
      }, "a hit that lands off the body reads as a miss");
    assert.equal(contact(heroAtOrigin, [
        hitEvent({
          kind: "contact",
          point: { x: 5, y: 0, z: 0 },
        }),
      ]).length, 1, "a contact-kind event off the body also reads as a miss");
    assert.equal(contact(heroAtOrigin, [
        hitEvent({
          kind: "grab",
          point: { x: 5, y: 0, z: 0 },
        }),
      ]).length, 0, "a non-impact event (grab) is not a contact check");
    assert.equal(contact(heroAtOrigin, [hitEvent({ point: null })]).length, 0, "an event with no world point is skipped");
    assert.equal(contact(heroAtOrigin, [
        hitEvent({ target: null, point: { x: 5, y: 0, z: 0 } }),
      ]).length, 0, "an event with no target is skipped");
    assert.equal(contact(heroAtOrigin, [
        hitEvent({ target: "ghost", point: { x: 5, y: 0, z: 0 } }),
      ]).length, 0, "an event whose target does not perform is skipped");
    assert.equal(AutoMovieEngineGrammar.reviewVisualRead({
        beat: "b1",
        scene: scene(camera()),
        shot: shot({
          camera: "nope",
          performances: [{ node: "hero", motion: null, startOffset: 0 }],
          events: [hitEvent({ point: { x: 5, y: 0, z: 0 } })],
        }),
        motions: [heroAtOrigin],
        sampleRate: 1,
      }).length, 0, "an event whose target is held (null motion) is skipped");
    assert.equal(contact(heroAtOrigin, [hitEvent({ point: { x: 5, y: 0, z: 0 } })], 10)
        .length, 0, "a generous contact radius tolerates the same offset");

    // silhouette separation: two actors nearly on the camera's line merge.
    const merged: IAutoMovieReviewNote[] = silhouette(
      rootMotion("ma", 0, 0, -5),
      rootMotion("mb", 0.1, 0, -5),
    );
    assert.deepEqual(namedFacts([
        ["merged", (): boolean => merged.length === 1],
        [
          "mergedIssueIncludes",
          (): boolean => merged[0]!.issue.includes("merge in silhouette"),
        ],
        ["mergedIssueIncludes2", (): boolean => merged[0]!.issue.includes('"a"')],
        ["mergedIssueIncludes3", (): boolean => merged[0]!.issue.includes('"b"')],
      ]), {
        merged: true,
        mergedIssueIncludes: true,
        mergedIssueIncludes2: true,
        mergedIssueIncludes3: true,
      }, "two actors stacked on the camera line merge in silhouette");
    assert.equal(silhouette(rootMotion("ma", 0, 0, -5), rootMotion("mb", 3, 0, -5)).length, 0, "two actors spread across the frame do not merge");
    assert.equal(silhouette(rootMotion("ma", 0, 0, -5), rootMotion("mb", 3, 0, -5), 5)
        .length, 1, "a large silhouette radius merges the spread pair");
    // an actor within the near plane: framing flags it, the silhouette pair skips.
    const nearGuard: IAutoMovieReviewNote[] = silhouette(
      rootMotion("ma", 0, 0, -0.05),
      rootMotion("mb", 0, 0, -5),
    );
    assert.deepEqual(namedFacts([
        ["nearGuard", (): boolean => nearGuard.length === 1],
        [
          "nearGuardIssueIncludes",
          (): boolean => nearGuard[0]!.issue.includes("leaves the camera frame"),
        ],
        [
          "nearGuardNN",
          (): boolean =>
            !nearGuard.some((n: IAutoMovieReviewNote): boolean =>
              n.issue.includes("silhouette"),
            ),
        ],
      ]), { nearGuard: true, nearGuardIssueIncludes: true, nearGuardNN: true }, "an actor inside the near plane is a framing note, not a silhouette merge");
    const grammar: IAutoMovieReviewNote[] = AutoMovieEngineGrammar.reviewVisualRead(
      {
        beat: "b1",
        scene: scene(camera()),
        shot: shot({ camera: "nope", performances: [] }),
        motions: [],
        grammarDiagnostics: [
          {
            code: "grammar-jump-cut",
            severity: "warning",
            shot: "shot",
            previousShot: "previous",
            fact: "the cut changes camera bearing by 10 degrees",
            impact: "the shallow same-size cut can read as an accidental jump",
            recovery: "change the angle by at least 30 degrees",
          },
        ],
      },
    );
    assert.deepEqual(namedFacts([
        ["grammar", (): boolean => grammar.length === 1],
        ["grammarBeatB1", (): boolean => grammar[0]!.beat === "b1"],
        ["grammarTierVisual", (): boolean => grammar[0]!.tier === "visual"],
        [
          "grammarIssueStartsWith",
          (): boolean => grammar[0]!.issue.startsWith("grammar-jump-cut:"),
        ],
        [
          "grammarSuggestionIncludes",
          (): boolean => grammar[0]!.suggestion.includes("30 degrees"),
        ],
      ]), {
        grammar: true,
        grammarBeatB1: true,
        grammarTierVisual: true,
        grammarIssueStartsWith: true,
        grammarSuggestionIncludes: true,
      }, "grammar diagnostics share the visual review-note socket");
  });
});
