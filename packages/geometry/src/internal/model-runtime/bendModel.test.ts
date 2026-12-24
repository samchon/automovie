import type { IAutoMovieModelBend } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { linearForms } from "../model-form/linearForms";
import { rotateVector } from "../rotation/quaternion";
import type { IBentPart } from "./IBentPart";
import { bendModel } from "./bendModel";

/** A level bar of 2 m along X that bends about Z. */
const BAR = { type: "path", radius: 0.01, points: [{ x: 0, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }] } as const;
const SPEC: IAutoMovieModelBend = {
  id: "bow", part: "bar", length: 2, about: { x: 0, y: 0, z: 1 }, turn: 90, longest: 0.5, halvings: 2,
};
const bend = (some: Partial<IAutoMovieModelBend>): IBentPart =>
  bendModel({ ...SPEC, ...some }, BAR, linearForms(BAR));

describe("bendModel", (): void => {
  test("an even bend gives equal hinges that add up to the whole turn", (): void => {
    const { hinges, owners, forms } = bend({});
    assert.equal(forms.length, 4);
    assert.deepEqual(hinges.map(({ id, parent }) => [id, parent]), [["bow3", null], ["bow2", "bow3"], ["bow1", "bow2"]]);
    assert.deepEqual(owners, ["bow1", "bow2", "bow3", null]);
    for (const { travel } of hinges) assert.ok(Math.abs(travel - 30) < 1e-9);
    for (const { frame } of hinges)
      assert.ok(rotateVector(frame.rotation, { x: 0, y: 1, z: 0 }).z > 1 - 1e-9);
  });

  test("what is held in its middle bends both of its ends to one side", (): void => {
    const { hinges, owners } = bend({ held: 0.6, by: { coordinate: { of: "draw" }, full: 2 } });
    assert.deepEqual(owners, ["bow1", "bow2", null, "bow3"]);
    const turns = new Map(hinges.map(({ id, rows }) => [id, rows.at(-1)!.follower]));
    assert.ok(turns.get("bow1")! > 0 && turns.get("bow3")! < 0);
    assert.deepEqual(hinges[0]!.rows.map(({ leader }) => leader), [-2, 2]);
  });

  test("a bar on two posts turns at its first end by half of its bend", (): void => {
    const { hinges } = bend({ held: "both", by: { coordinate: { of: "load" }, full: 1 } });
    const [first, ...others] = hinges;
    assert.deepEqual([first!.id, first!.parent], ["bow0", null]);
    // Four equal links with three hinges of 30 degrees have their chord at 45 degrees.
    assert.ok(Math.abs(first!.rows.at(-1)!.follower - 45) < 1e-9);
    assert.ok(others.every(({ rows }) => Math.abs(rows.at(-1)!.follower + 30) < 1e-9));
  });

  test("the form of the bend sets how the hinges share it", (): void => {
    const { hinges } = bend({ form: [{ at: 0, bend: 0 }, { at: 1, bend: 5 }] });
    assert.deepEqual(hinges.map(({ travel }) => Math.round(travel)), [45, 30, 15]);
  });

  test("a sag in metres is what the middle of a bar on two posts goes down", (): void => {
    const { hinges } = bend({
      turn: undefined, sag: 0.1, longest: 1, held: "both", by: { coordinate: { of: "load" }, full: 1 },
    });
    // Two links of 1 m make an even triangle, so each stands at the angle whose sine is the sag.
    const degrees: number = Math.asin(0.1) * (180 / Math.PI);
    assert.ok(Math.abs(hinges[0]!.rows.at(-1)!.follower - degrees) < 1e-6);
    assert.ok(Math.abs(hinges[1]!.rows.at(-1)!.follower + 2 * degrees) < 1e-6);
  });

  test("what lies before the bending length goes with its first link", (): void => {
    const { spans, hinges } = bend({ start: 0.5, length: undefined, halvings: 0 });
    assert.deepEqual([spans.length, hinges.length], [1, 0]);
    const cut: IBentPart = bend({ start: 0.5, length: 1, halvings: 1 });
    assert.deepEqual(cut.spans.map(({ from, to }) => [from.x, to.x]), [[0, 1], [1, 2]]);
    assert.equal(cut.hinges[0]!.frame.translation.x, 1);
  });

  test("a bend about its own course or with two measures is refused", (): void => {
    for (const wrong of [{ about: { x: 1, y: 0, z: 0 } }, { shortest: 0.5 }, { length: 3 }, { held: "both" }] as const)
      assert.throws(() => bend(wrong), RangeError);
  });
});
