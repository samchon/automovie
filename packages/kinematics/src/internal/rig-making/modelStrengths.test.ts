import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type { IAutoMovieModelPlace, IAutoMovieModelProducts, IAutoMovieRigStrength } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { modelSource } from "../test/modelSource";
import type { IRigFinding } from "./IRigFinding";
import { layStated } from "./layStated";
import { modelStrengths } from "./modelStrengths";

const frame = { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } };
const axis = (channel: string, x: number, y: number): IAutoMovieModelProducts.IAxis => ({ channel, direction: { x, y, z: 0 }, unit: "deg", range: null });
const joint = (id: string, ...axes: readonly IAutoMovieModelProducts.IAxis[]): IAutoMovieModelProducts.IJoint => ({ id, kind: "hinge", parent: null, parts: [], rest: frame, axes });
const contact = (id: string, strength?: IAutoMovieRigStrength): IAutoMovieModelPlace => ({ id, kind: "hinge", frame, extent: null, ...(strength && { strength }) });
const push = (raising: number, lowering: number = raising): IAutoMovieRigStrength => ({ raising: { most: raising }, lowering: { most: lowering } });

const source = modelSource({
  joints: [joint("axle", axis("spin", 1, 0)), joint("winch", axis("spin", 1, 0)), joint("knuckle", axis("a", 1, 0), axis("b", 0, 1)), joint("idle", axis("spin", 1, 0))],
  affordances: [contact("axle", push(0)), contact("winch", push(40, 90)), contact("knuckle", push(5)), contact("rail", push(3)), contact("idle")],
});
const strengthsOf = (joints: ReturnType<typeof modelStrengths>) =>
  joints.map(({ id, motion }) => [id, motion.type === "axes" ? motion.axes.map(({ strength }) => strength) : null]);

describe("What drives the joints of a model", (): void => {
  test("the coordinate of a joint takes it, and a free axle has none in both directions", (): void => {
    const report: IRigFinding[] = [];
    assert.deepEqual(strengthsOf(modelStrengths(source, AutoMovieGeometryRigReadingOperations.modelTree(source).joints, report)), [
      ["axle", [push(0)]], ["winch", [push(40, 90)]], ["knuckle", [undefined, undefined]], ["idle", [undefined]],
    ]);
    assert.deepEqual(report.map(({ severity, value }) => [severity, value]), [["warning", "knuckle, rail"]]);
  });

  test("a strength in the rig of the model counts in its place", (): void => {
    const joints = modelStrengths(source, AutoMovieGeometryRigReadingOperations.modelTree(source).joints, []);
    const report: IRigFinding[] = [];
    const laid = layStated(
      { type: "rig", id: "cart", links: [], joints, ends: [] },
      { coordinates: [{ coordinate: { of: "winch" }, strength: push(7) }, { coordinate: { of: "knuckle", axis: "b" }, strength: push(9) }] },
      report,
    );
    const found: ReadonlyMap<unknown, unknown> = new Map(strengthsOf(laid.joints!).map(([id, strengths]) => [id, strengths]));
    assert.deepEqual([found.get("axle"), found.get("winch")], [[push(0)], [push(7)]]);
    // The axes stand from the parent to the child.
    assert.deepEqual(found.get("knuckle"), [push(9), undefined]);
    assert.deepEqual(report, []);
  });
});
