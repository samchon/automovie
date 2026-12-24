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
const gear: IAutoMovieModelProducts["runningGear"] = {
  type: "tracked", rear: 1, track: 2,
  belts: [{ path: [{ x: 1.2, y: 0, z: 0 }], shoes: [] }, { path: [{ x: -1.2, y: 0, z: 0 }], shoes: [] }],
  wheels: Object.entries(radii).map(([spin, radius]) => ({ spin, radius })),
};

describe("The wheels of a model", (): void => {
  const tree = modelTree({ joints, entity: null });

  test("each has a round tread about its axis, as wide as its solids", (): void => {
    const report: IRigFinding[] = [];
    const made = modelWheels({ affordances: [], gear }, tree, links(true), report);
    assert.deepEqual(report, []);
    for (const [id, radius] of Object.entries(radii)) {
      const tread = made.links.find((link) => link.id === id)!.solids.at(-1)!;
      assert.ok(tread.kind === "cylinder");
      assert.equal(tread.radius, radius);
      assert.ok(nclose(tread.halfLength, 0.1, 1e-12) && nclose(tread.transform.position.x, 0.05, 1e-12));
      const site = made.sites.find((one) => one.id === `${id}#tread`)!;
      assert.deepEqual(site.surface, { type: "solid", solid: tread.id });
      assert.ok(site.on.type === "link" && site.rolls !== undefined);
      const axis = AutoMovieGeometryQuaternion.rotateVector(site.on.frame.rotation, site.rolls);
      assert.ok(nclose(axis.x, 1, 1e-12));
    }
  });

  test("the wheels in one belt pass equal lengths of it", (): void => {
    const { couplings } = modelWheels({ affordances: [], gear }, tree, links(true), []);
    assert.deepEqual(couplings.map((row) => row.id), ["rearLeft#belt", "rearRight#belt"]);
    for (const row of couplings) {
      assert.ok(row.type === "sum");
      const sum: number = row.terms.reduce((all, { coordinate, factor }) => all + factor * 90 / radii[coordinate.of as keyof typeof radii], 0);
      assert.ok(nclose(sum, 0, 1e-12));
    }
  });

  test("one without a solid is named and has no tread", (): void => {
    const report: IRigFinding[] = [];
    assert.deepEqual(modelWheels({ affordances: [], gear }, tree, links(false), report).sites, []);
    assert.deepEqual(report.map(({ severity, value }) => [severity, value]), Object.keys(radii).map((id) => ["warning", id]));
  });

  test("a radius that a contact states needs no running gear and comes before it", (): void => {
    const frame = { translation: { x: 1, y: 0.5, z: 1 }, rotation: upright, scale: { x: 1, y: 1, z: 1 } };
    const affordances: readonly IAutoMovieAffordance[] = [{ id: "frontLeft", kind: "wheel", frame, extent: null, rollingRadius: 0.25 }];
    const treadsOf = (given: typeof gear | null): readonly (readonly [string, number])[] =>
      modelWheels({ affordances, gear: given }, tree, links(true), []).links.flatMap(({ solids }) =>
        solids.flatMap((solid) => solid.kind === "cylinder" ? [[solid.id, solid.radius] as const] : []));
    assert.deepEqual(treadsOf(null), [["frontLeft#tread", 0.25]]);
    assert.deepEqual(new Map(treadsOf(gear)).get("frontLeft#tread"), 0.25);
    assert.equal(treadsOf(gear).length, 4);
  });

  test("wheels that state what they follow are not coupled a second time", (): void => {
    const frame = { translation: { x: 1, y: 0.5, z: -1 }, rotation: upright, scale: { x: 1, y: 1, z: 1 } };
    const affordances: readonly IAutoMovieAffordance[] = [{
      id: "rearLeft", kind: "wheel", frame, extent: null, follows: { type: "ratio", id: "frontLeft", ratio: 0.6 },
    }];
    assert.deepEqual(modelWheels({ affordances, gear }, tree, links(true), []).couplings.map((row) => row.id), ["rearRight#belt"]);
  });
});
