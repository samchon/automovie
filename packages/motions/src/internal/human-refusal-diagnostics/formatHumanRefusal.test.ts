import type { IAutoMovieMotionHumanRefusal } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { formatHumanRefusal } from "./formatHumanRefusal";

const describe = (): string => "SET";

test("formatHumanRefusal names the place only when a performer or act is known", () => {
  const base: IAutoMovieMotionHumanRefusal.IProps = {
    kind: "parameter",
    axis: "span",
    value: 1,
    reason: "too wide",
    fix: "narrow it",
  };
  assert.equal(formatHumanRefusal(base, describe), "span: too wide; fix: narrow it");
  assert.equal(
    formatHumanRefusal({ ...base, performer: "ann", act: "wave", instance: 2 }, describe),
    "ann.wave#2 span: too wide; fix: narrow it",
  );
  assert.equal(
    formatHumanRefusal({ ...base, performer: "ann" }, describe),
    "ann span: too wide; fix: narrow it",
  );
  assert.equal(
    formatHumanRefusal({ ...base, act: "wave", instance: 0 }, describe),
    "wave span: too wide; fix: narrow it",
  );
});

test("formatHumanRefusal adds the feasible set only when one is given", () => {
  const props: IAutoMovieMotionHumanRefusal.IProps = {
    kind: "reach",
    axis: "target",
    value: 2,
    feasible: { kind: "alternatives", values: [] },
    reason: "far",
    fix: "move it",
  };
  assert.equal(formatHumanRefusal(props, describe), "target: far; feasible: SET; fix: move it");
  assert.equal(
    formatHumanRefusal({ ...props, feasible: null }, describe),
    "target: far; fix: move it",
  );
});
