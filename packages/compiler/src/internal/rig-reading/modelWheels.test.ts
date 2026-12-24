import { nclose } from "@automovie/config";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieAffordance, IAutoMovieModelProducts, IAutoMovieRigLink } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IRigFinding } from "./IRigFinding";
import { modelTree } from "./modelTree";
import { modelWheels } from "./modelWheels";

const upright = { x: 0, y: 0, z: 0, w: 1 };

/** Two wheels on each side, whose axes point along X and which are 0.2 m wide. */
const radii = { frontLeft: 0.3, rearLeft: 0.5, frontRight: 0.3, rearRight: 0.5 };
const joints = Object.keys(radii).map((id): IAutoMovieModelProducts.IJoint => ({
  id, kind: "wheel", parent: null, parts: [id],
  rest: {
    translation: { x: id.endsWith("Left") ? 1 : -1, y: 0.5, z: id.startsWith("front") ? 1 : -1 },
    rotation: upright, scale: { x: 1, y: 1, z: 1 },
  },
  axes: [{ channel: "travel", direction: { x: 1, y: 0, z: 0 }, unit: "deg", range: null }],
}));
const links = (solids: boolean): readonly IAutoMovieRigLink[] => ["root", ...Object.keys(radii)].map((id) => ({
  id, mass: null, solids: !solids || id === "root" ? [] : [{
    kind: "box", id, material: "rubber", halfExtents: { x: 0.1, y: 0.2, z: 0.2 },
    transform: { position: { x: 0.05, y: 0, z: 0 }, rotation: upright },
  }],
}));
const affordances: readonly IAutoMovieAffordance[] = joints.map(({ id, rest }) => ({
  id, kind: "wheel", frame: rest, extent: null, rollingRadius: radii[id as keyof typeof radii],
}));

describe("The wheels of a model", (): void => {
  const tree = modelTree({ joints, entity: null });

  test("each has a round tread about its axis, as wide as its solids", (): void => {
    const report: IRigFinding[] = [];
    const made = modelWheels({ affordances }, tree, links(true), report);
    assert.deepEqual(report, []);
    for (const [id, radius] of Object.entries(radii)) {
      const tread = made.links.find((link) => link.id === id)!.solids.at(-1)!;
      assert.ok(tread.kind === "cylinder");
      assert.equal(tread.radius, radius);
      assert.ok(nclose(tread.halfLength, 0.1, 0.001) && nclose(tread.transform.position.x, 0.05, 0.001));
      const site = made.sites.find((one) => one.id === `${id}#tread`)!;
      assert.deepEqual(site.surface, { type: "solid", solid: tread.id });
      assert.ok(site.on.type === "link" && site.rolls !== undefined);
      const axis = AutoMovieGeometryQuaternion.rotateVector(site.on.frame.rotation, site.rolls);
      assert.ok(nclose(axis.x, 1, 0.001));
    }
  });

  test("one without a solid is named and has no tread", (): void => {
    const report: IRigFinding[] = [];
    assert.deepEqual(modelWheels({ affordances }, tree, links(false), report).sites, []);
    assert.deepEqual(report.map(({ severity, value }) => [severity, value]), Object.keys(radii).map((id) => ["warning", id]));
  });

  test("a joint that states no rolling radius turns without a tread", (): void => {
    const report: IRigFinding[] = [];
    const some = affordances.map((one) => one.id === "rearLeft" ? { ...one, rollingRadius: undefined } : one);
    const made = modelWheels({ affordances: some }, tree, links(true), report);
    assert.deepEqual(made.sites.map(({ id }) => id), ["frontLeft#tread", "frontRight#tread", "rearRight#tread"]);
    assert.equal(made.links.find((link) => link.id === "rearLeft")!.solids.length, 1);
    assert.deepEqual(report, []);
  });
});
