import type {
  IAutoMovieBuildup,
  IAutoMovieBuildupState,
} from "@automovie/interface";

import {
  throwsError,
} from "../../../../test/src/features/internal/throwsError";
import { assert, test } from "../../../../test/src/support/unit";
import { AutoMovieEngineBuildup } from "../index";

test("the build-up resolver answers what stands once each stage completes", (): void => {
  /** A set dressed in three stages, with a part standing before and one leaving. */
  const DRESSING: IAutoMovieBuildup = {
    stages: [
      { id: "floor", label: "floor" },
      { id: "large", label: "large furniture" },
      { id: "props", label: "props" },
    ],
    parts: [
      { pattern: "walls", enters: null, leaves: null },
      { pattern: "rug", enters: "floor", leaves: null },
      { pattern: "dust-sheet", enters: "floor", leaves: "props" },
      { pattern: "sofa", enters: "large", leaves: null },
      { pattern: "old-crate", enters: null, leaves: "large" },
      { pattern: "lamp", enters: "props", leaves: null },
    ],
  };

  function patterns(state: IAutoMovieBuildupState): [string[], string[]] {
    return [
      state.present.map(
        (part: IAutoMovieBuildup.IPart): string => part.pattern,
      ),
      state.absent.map((part: IAutoMovieBuildup.IPart): string => part.pattern),
    ];
  }

  // The first stage.
  const floor: IAutoMovieBuildupState = AutoMovieEngineBuildup.resolve(
    DRESSING,
    "floor",
  );
  assert.deepEqual(
    [floor.stage.id, floor.index],
    ["floor", 0],
    "floor stage and index",
  );
  assert.deepEqual(
    patterns(floor),
    [
    ["walls", "rug", "dust-sheet", "old-crate"],
    ["sofa", "lamp"],
  ],
    "what stands after the floor",
  );

  // A part that predates the work leaves.
  assert.deepEqual(
    patterns(AutoMovieEngineBuildup.resolve(DRESSING, "large")),
    [
      ["walls", "rug", "dust-sheet", "sofa"],
      ["old-crate", "lamp"],
    ],
    "what stands after the large furniture",
  );

  // A part that entered leaves; records are the inputs.
  const props: IAutoMovieBuildupState = AutoMovieEngineBuildup.resolve(
    DRESSING,
    "props",
  );
  assert.deepEqual(
    patterns(props),
    [
    ["walls", "rug", "sofa", "lamp"],
    ["dust-sheet", "old-crate"],
  ],
    "what stands after the props",
  );
  assert.equal(
    props.present[0] === DRESSING.parts[0] &&
      props.stage === DRESSING.stages[2],
    true,
    "present parts are the input records",
  );

  // Refusals.
  assert.equal(
    throwsError(
      () =>
        AutoMovieEngineBuildup.resolve(
          {
            stages: [...DRESSING.stages, { id: "floor", label: "again" }],
            parts: [],
          },
          "floor",
        ),
      'stage "floor" is declared twice',
    ),
    true,
    "a stage declared twice",
  );
  assert.equal(
    throwsError(
      () =>
        AutoMovieEngineBuildup.resolve(
          {
            stages: DRESSING.stages,
            parts: [{ pattern: "vase", enters: "dressing", leaves: null }],
          },
          "floor",
        ),
      ['"vase"', 'undeclared stage "dressing"'],
    ),
    true,
    "a part naming an undeclared stage",
  );
  assert.equal(
    throwsError(
      () =>
        AutoMovieEngineBuildup.resolve(
          {
            stages: DRESSING.stages,
            parts: [{ pattern: "tarp", enters: "large", leaves: "large" }],
          },
          "props",
        ),
      ['"tarp"', "does not come after"],
    ),
    true,
    "a part leaving where it enters",
  );
  assert.equal(
    throwsError(
      () => AutoMovieEngineBuildup.resolve(DRESSING, "garden"),
      'no stage "garden"',
    ),
    true,
    "an undeclared asked stage",
  );
});
