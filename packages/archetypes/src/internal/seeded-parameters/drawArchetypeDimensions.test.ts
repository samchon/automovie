import { assert, test } from "../../../../../test/src/support/unit";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { IArchetypeDrawState } from "./IArchetypeDrawState";
import { createArchetypeDrawState } from "./createArchetypeDrawState";
import { drawArchetypeDimensions } from "./drawArchetypeDimensions";

const WIDTH: IAutoMovieArchetypeBand = {
  minimum: 1,
  maximum: 2,
  unit: "m",
  source: "fixture",
};
const UNITS = { width: "m", height: "m" } as const;
type PanelDraw = IArchetypeDrawState<keyof typeof UNITS>;

test("admits both fixed band endpoints and reports the range outside them", (): void => {
  for (const width of [1, 2]) {
    const state: PanelDraw = createArchetypeDrawState("panel", UNITS, 7, {
      width,
    });
    assert.deepEqual(drawArchetypeDimensions("panel", state, { width: WIDTH }), {
      width,
    });
  }
  for (const width of [0.99, 2.01]) {
    const state: PanelDraw = createArchetypeDrawState("panel", UNITS, 7, {
      width,
    });
    assert.throws(
      () => drawArchetypeDimensions("panel", state, { width: WIDTH }),
      {
        name: "AutoMovieArchetypeRefusal",
        archetype: "panel",
        kind: "parameter",
        axis: "width",
        value: width,
        feasible: { kind: "range", minimum: 1, maximum: 2, unit: "m" },
      },
    );
  }
});

test("reports the valid dimensions when an override belongs to another variant", (): void => {
  const panel = { width: WIDTH };
  const family = { panel, post: { height: WIDTH } };
  const fixed: PanelDraw = createArchetypeDrawState("panel", UNITS, undefined, {
    height: 1,
  });

  assert.throws(
    () => drawArchetypeDimensions("panel", fixed, panel, family),
    {
      name: "AutoMovieArchetypeRefusal",
      archetype: "panel",
      kind: "parameter",
      axis: "height",
      value: 1,
      feasible: { kind: "alternatives", values: ["width"] },
    },
  );
  const omitted: PanelDraw = createArchetypeDrawState("panel", UNITS, undefined, {
    height: undefined,
  });
  assert.deepEqual(drawArchetypeDimensions("panel", omitted, panel, family), {
    width: 1.5,
  });
});

test("refuses a bound expressed in the wrong unit for its dimension", (): void => {
  const state: PanelDraw = createArchetypeDrawState("panel", UNITS, undefined);
  assert.throws(
    () =>
      drawArchetypeDimensions("panel", state, {
        width: { ...WIDTH, unit: "kg" },
      }),
    /draws width in "kg", but declares it in "m"/,
  );
});

test("keeps the recorded catalogue value and provenance after drawing its band", (): void => {
  const state: IArchetypeDrawState<"width"> = {
    units: { width: "m" },
    root: null,
    fixed: {},
    values: { width: 1.75 },
    bands: {},
    models: { size: "wide" },
    figures: { width: "size" },
    given: { width: "m" },
  };
  assert.deepEqual(drawArchetypeDimensions("panel", state, { width: WIDTH }), {
    width: 1.5,
  });
  assert.deepEqual(state.values, { width: 1.75 });
  assert.deepEqual(state.bands, {});
  assert.deepEqual(state.figures, { width: "size" });
});
