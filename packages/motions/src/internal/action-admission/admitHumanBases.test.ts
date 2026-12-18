import assert from "node:assert/strict";
import { test } from "vitest";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { admitHumanBases } from "./admitHumanBases";

test("admits parts that end on one base or declare none", (): void => {
  assert.equal(admitHumanBases([
      prepareHumanPart({ ends: { kind: "lying" } }),
      prepareHumanPart({}),
      prepareHumanPart({ ends: { kind: "lying" } }),
    ], 1), undefined);
});

test("leaves the end base to the part that runs to the motion's end", (): void => {
  const track = (end: number) => ({ type: "level", start: 0, end, keys: [] }) as never;
  assert.equal(admitHumanBases([
      prepareHumanPart({ ends: { kind: "airborne" }, tracks: [track(0.4)] }),
      prepareHumanPart({ ends: { kind: "standing" }, tracks: [track(1)] }),
    ], 1), undefined);
  assert.equal(admitHumanBases([
      prepareHumanPart({ ends: { kind: "airborne" }, tracks: [track(1)] }),
      prepareHumanPart({ ends: { kind: "standing" }, tracks: [track(1)] }),
    ], 1)?.finding.axis, "parts[1].ends");
  const held = { type: "posture", over: false, start: 0.4, end: 1 } as never;
  assert.equal(admitHumanBases([
      prepareHumanPart({ ends: { kind: "airborne" }, tracks: [track(0.4), held] }),
      prepareHumanPart({ ends: { kind: "standing" }, tracks: [track(1)] }),
    ], 1), undefined);
});

test("refuses a part ending on a different base at its own index", (): void => {
  assert.partialDeepStrictEqual(admitHumanBases([
        prepareHumanPart({ ends: { kind: "lying" } }),
        prepareHumanPart({}),
        prepareHumanPart({ ends: { kind: "standing" } }),
      ], 1)?.finding, {
      kind: "parameter",
      axis: "parts[2].ends",
      value: { kind: "standing" },
    },
  );
});
