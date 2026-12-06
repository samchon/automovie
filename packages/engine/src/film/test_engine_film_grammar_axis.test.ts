import { AutoMovieEngineGrammar } from "@automovie/engine";
import type {
  IAutoMovieGrammarDiagnostic,
  IAutoMovieGrammarReading,
  IAutoMovieGrammarShotObservation,
  IAutoMovieGrammarSubjectObservation,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { createFilmGrammarCase } from "../../../../tooling/test-runner/src/support/engine/createFilmGrammarCase";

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
export function test_engine_film_grammar_axis(): void {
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
  TestValidator.predicate(
    "hidden action-axis crossing is diagnosed",
    codes([positive, negative]).includes("grammar-axis-crossed"),
  );
  const neutral: IAutoMovieGrammarShotObservation = shot("neutral", {
    camera: camera(point(0, 5, 0)),
    subjects: axisSubjects,
    primarySubject: null,
    actionAxis: ["alpha", "bravo"],
  });
  TestValidator.predicate(
    "neutral intermediary removes the axis crossing",
    codes([positive, neutral, negative]).includes("grammar-axis-crossed") ===
      false,
  );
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
  TestValidator.predicate(
    "outgoing end axis and incoming start axis define the cut boundary",
    codes([rotatingAxis, afterRotation]).includes("grammar-axis-crossed") ===
      false,
  );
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
  TestValidator.predicate(
    "camera crossing the action axis inside a shot legalizes the next cut",
    codes([visibleCrossing, positive]).includes("grammar-axis-crossed") ===
      false,
  );
  TestValidator.predicate(
    "same action-axis half-plane stays continuous",
    codes([positive, { ...positive, id: "positive-again" }]).includes(
      "grammar-axis-crossed",
    ) === false,
  );
  const incomingCrossing: IAutoMovieGrammarShotObservation = {
    ...visibleCrossing,
    id: "incoming-visible-crossing",
    camera: {
      start: cameraSample(point(0, 1, -5)),
      end: cameraSample(point(0, 1, 5)),
    },
  };
  TestValidator.predicate(
    "incoming on-screen camera crossing legalizes its boundary",
    codes([positive, incomingCrossing]).includes("grammar-axis-crossed") ===
      false,
  );
  TestValidator.predicate(
    "different action axes do not fabricate a crossing",
    codes([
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
    ]).includes("grammar-axis-crossed") === false,
  );
  TestValidator.equals(
    "subject and action-axis collection spelling normalize deterministically",
    reportedGrammar({ shots: [positive, negative] }),
    reportedGrammar({
      shots: [
        { ...positive, subjects: [...positive.subjects].reverse() },
        {
          ...negative,
          subjects: [...negative.subjects].reverse(),
          actionAxis: ["alpha", "bravo"],
        },
      ],
    }),
  );

  const crossing: IAutoMovieGrammarReading = AutoMovieEngineGrammar.readFilmGrammar(
    {
      shots: [positive, negative],
    },
  );
  TestValidator.predicate(
    "crossing recovery exposes its supported style intent",
    crossing.reported.some(
      (diagnostic: IAutoMovieGrammarDiagnostic): boolean =>
        diagnostic.code === "grammar-axis-crossed" &&
        diagnostic.recovery.includes("mark axis-cross"),
    ),
  );
  const marked: IAutoMovieGrammarReading = AutoMovieEngineGrammar.readFilmGrammar(
    {
      shots: [positive, { ...negative, styleIntent: ["axis-cross"] }],
    },
  );
  TestValidator.predicate(
    "following the recovery suppresses only the intended crossing",
    marked.reported.every(
      (diagnostic: IAutoMovieGrammarDiagnostic): boolean =>
        diagnostic.code !== "grammar-axis-crossed",
    ) && marked.unmatched.length === 0,
  );
}
