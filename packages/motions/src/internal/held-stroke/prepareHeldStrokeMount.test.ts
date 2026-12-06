import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHeldStrokeMount } from "./prepareHeldStrokeMount";

/** A context whose only readable part is the receiving prop's contacts. */
function context(ids: readonly string[]): IAutoMovieMotionHumanActionContext<object> {
  const absent = (): never => {
    throw new Error("the mount reads only the receiving prop");
  };
  const affordances: IAutoMovieAffordance[] = ids.map((id: string): IAutoMovieAffordance => ({
    id,
    kind: "socket",
    frame: {
      translation: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
    extent: null,
  }));
  return {
    subject: "cook",
    params: {},
    offset: 0,
    get entry(): never {
      return absent();
    },
    get body(): never {
      return absent();
    },
    get skill(): never {
      return absent();
    },
    prepareAim: absent,
    action: absent,
    performer: absent,
    prop: (subject: string): IAutoMovieMotionHumanPropReader => {
      assert.equal(subject, "pan");
      return {
        prop: {
          subject,
          frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          points: {},
          affordances,
        },
        frame: absent,
      };
    },
    meeting: absent,
    cue: absent,
    obstacles: absent,
    random: absent,
    series: absent,
  };
}

test("sets the prop on the named contact at the given share of the work", () => {
  assert.deepEqual(
    prepareHeldStrokeMount(context(["rim", "face"]), { prop: "egg", point: "face" }, "pan", 0.4),
    { prop: "egg", onto: "pan", point: "face", start: 0.4 },
  );
});

test("refuses a contact the receiving prop lacks and lists the ones it has", () => {
  assert.throws(
    () => prepareHeldStrokeMount(context(["rim"]), { prop: "egg", point: "face" }, "pan", 0),
    (error: unknown): boolean => {
      assert.ok(error instanceof AutoMovieMotionHumanRefusal);
      assert.equal(error.kind, "affordance");
      assert.equal(error.axis, "point");
      assert.deepEqual(error.feasible, { kind: "alternatives", values: ["rim"] });
      return true;
    },
  );
});
