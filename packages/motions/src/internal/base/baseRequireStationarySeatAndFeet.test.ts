import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { before, test } from "node:test";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { baseRequireStationarySeatAndFeet } from "./baseRequireStationarySeatAndFeet";

/** Two seconds from an entry at 1 s: the supports must rest through 3 s. */
const PROPS = {
  duration: 2,
  reason: "the seat moves",
  fix: "sit on a still seat",
};

/** Seated on `seat` with both feet planted on `feet`. */
function seated(
  seat: IAutoMovieMotionHumanEntryState.ISupport["support"],
  feet: IAutoMovieMotionHumanEntryState.ISupport["support"],
): IAutoMovieMotionHumanEntryState["supports"] {
  return [
    { part: "seat", kind: "seat", support: seat },
    { part: "leftFoot", kind: "plant", support: feet },
    { part: "rightFoot", kind: "plant", support: feet },
  ];
}

let body: IAutoMovieMotionHumanBody;
before(async (): Promise<void> => {
  body = await humanFixtureBody("m-average");
});

/** A context entered at 1 s whose props rest until `until`, counting reads. */
function context(
  supports: IAutoMovieMotionHumanEntryState["supports"],
  until: number,
  reads: string[],
): IAutoMovieMotionHumanActionContext {
  const base: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { offset: 1, supports },
  );
  return {
    ...base,
    prop: (subject: string): IAutoMovieMotionHumanPropReader => ({
      prop: {
        subject,
        frame: {
          position: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
        points: {},
      },
      frame: () => ({
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      }),
      restsThrough: (t: number): boolean => {
        reads.push(`${subject}@${t}`);
        return t <= until;
      },
    }),
  };
}

/** Whether a call refuses the base at `part`. */
function refusesAt(part: string): (error: unknown) => boolean {
  return (error: unknown): boolean =>
    error instanceof AutoMovieMotionHumanRefusal &&
    error.kind === "base" &&
    error.axis === "base" &&
    error.value === part &&
    error.reason === PROPS.reason;
}

test("admits a seat and planted feet on the ground or on a prop at rest through the end", () => {
  const ground = { kind: "ground" } as const;
  const bench = { kind: "prop", subject: "bench" } as const;
  const reads: string[] = [];
  baseRequireStationarySeatAndFeet(context(seated(ground, ground), 0, reads), PROPS);
  assert.deepEqual(reads, []);
  // Seat and feet on one bench: its rest is read once, at 1 + 2 = 3 s.
  baseRequireStationarySeatAndFeet(context(seated(bench, bench), 3, reads), PROPS);
  assert.deepEqual(reads, ["bench@3"]);
});

test("refuses a standing entry, unplanted feet and a prop that moves before the end", () => {
  const ground = { kind: "ground" } as const;
  const standing: IAutoMovieMotionHumanEntryState["supports"] = [
    { part: "leftFoot", kind: "plant", support: ground },
    { part: "rightFoot", kind: "plant", support: ground },
  ];
  assert.throws(
    () => baseRequireStationarySeatAndFeet(context(standing, 0, []), PROPS),
    refusesAt("seat"),
  );
  const lifted: IAutoMovieMotionHumanEntryState["supports"] = seated(ground, ground).map(
    (support) =>
      support.part === "rightFoot" ? { ...support, kind: "bear" } : support,
  );
  assert.throws(
    () => baseRequireStationarySeatAndFeet(context(lifted, 0, []), PROPS),
    refusesAt("rightFoot"),
  );
  const reads: string[] = [];
  assert.throws(
    () =>
      baseRequireStationarySeatAndFeet(
        context(seated({ kind: "prop", subject: "cart" }, ground), 2.5, reads),
        PROPS,
      ),
    refusesAt("seat"),
  );
  assert.deepEqual(reads, ["cart@3"]);
});
