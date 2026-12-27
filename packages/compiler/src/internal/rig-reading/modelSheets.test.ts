import { nclose } from "@automovie/config";
import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieModelPlace,
  IAutoMoviePhysicalShape,
  IAutoMovieRigLooseSheet,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { modelSource } from "../test/modelSource";
import type { IMadeRig } from "./IMadeRig";
import type { IModelSource } from "./IModelSource";
import { modelRig } from "./modelRig";

const upright = { x: 0, y: 0, z: 0, w: 1 };
const contact = (id: string, y: number, given: Partial<IAutoMovieModelPlace>): IAutoMovieModelPlace => ({
  id, extent: null, surface: { type: "point" }, frame: { translation: { x: 0.1, y, z: 0 }, rotation: upright, scale: { x: 1, y: 1, z: 1 } }, ...given,
} as IAutoMovieModelPlace);
const box = (id: string, y: number, height: number, depth: number): IAutoMoviePhysicalShape => ({
  kind: "box", id, material: "canvas", halfExtents: { x: 0.2, y: height / 2, z: depth / 2 },
  transform: { position: { x: 0.1, y, z: 0 }, rotation: upright },
});
const moment = (mass: number, y: number): IAutoMovieCombinePhysicalMassProperties.IPart => ({
  mass, centerOfMass: { x: 0.1, y, z: 0 }, inertia: { x: 1e-3, y: 1e-3, z: 1e-3 }, inertiaRotation: upright,
});

/** 0.036 kg of cloth, 0.4 m wide and 0.3 m high, that hangs from a rod of 0.3 kg at the height of 1 m. */
const banner: IModelSource = modelSource({
  affordances: [contact("hem", 0.95, { surface: {
    type: "line", points: [{ x: -0.2, y: 0, z: 0 }, { x: 0.2, y: 0, z: 0 }], closed: false, radius: 0.001,
  } }), contact("tag", 0.7, {})],
  contacts: [
    { id: "hem", part: "cloth", point: { x: 0.1, y: 0.95, z: 0 }, normal: { x: 0, y: 1, z: 0 } },
    { id: "tag", part: "cloth", point: { x: 0.1, y: 0.7, z: 0 }, normal: { x: 0, y: 1, z: 0 } },
  ],
  fixedParts: ["rod", "cloth"],
  masses: { rod: 0.3, cloth: 0.036 },
  moments: { rod: moment(0.3, 1), cloth: moment(0.036, 0.8) },
  solids: { rod: [box("rod", 1, 0.02, 0.02)], cloth: [box("cloth", 0.8, 0.3, 0.001)] },
  yields: { cloth: { type: "sheet", along: "x", held: ["hem"], source: "test", fabric: { bending: 0.005, warp: 900, damping: 0.02 } } },
});

function rigOf(source: IModelSource): { readonly rig: IMadeRig; readonly warnings: readonly unknown[] } {
  const result = modelRig(source);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return { rig: result.value, warnings: (result.warnings ?? []).map(({ value }) => value) };
}

function sheetOf(rig: IMadeRig): IAutoMovieRigLooseSheet {
  const [sheet] = rig.loose ?? [];
  assert.ok(sheet?.type === "sheet");
  return sheet;
}

/** Area of the triangles of a sheet at rest. */
function areaOf({ rest, triangles }: IAutoMovieRigLooseSheet): number {
  let sum: number = 0;
  for (let first: number = 0; first < triangles.length; first += 3) {
    const [a, b, c] = [0, 1, 2].map((corner) => 3 * triangles[first + corner]!);
    sum += Math.abs((rest[b!]! - rest[a!]!) * (rest[c! + 1]! - rest[a! + 1]!) - (rest[b! + 1]! - rest[a! + 1]!) * (rest[c!]! - rest[a!]!)) / 2;
  }
  return sum;
}

describe("A limp part of a model", (): void => {
  test("leaves its link as a sheet of its own mass and hangs where it is held", (): void => {
    const { rig, warnings } = rigOf(banner);
    assert.deepEqual(warnings, []);
    assert.ok(nclose(rig.links[0]!.mass!.mass, 0.3, 0.001));
    assert.deepEqual(rig.links[0]!.solids.map((solid) => solid.id), ["rod"]);
    const sheet = sheetOf(rig);
    assert.ok(nclose(areaOf(sheet), 0.12, 0.0001) && nclose(areaOf(sheet) * sheet.density, 0.036, 0.00004));
    assert.deepEqual([sheet.id, sheet.stretch, sheet.across, sheet.shear, sheet.bend, sheet.retardation], ["cloth", 900, null, null, 0.005, 0.02]);
    assert.deepEqual([...sheet.thread!.slice(0, 3)].map(Math.abs), [1, 0, 0]);
    const [held, ...others] = sheet.fixed;
    assert.ok(held !== undefined && others.length === 0 && held.link === "root");
    const height = (point: number): number => sheet.rest[3 * point + 1]!;
    for (let point: number = 0; point < sheet.rest.length / 3; ++point) {
      // The upper edge is held as a whole, and nothing below the first row of triangles.
      if (nclose(height(point), 0.95, 0.001)) assert.ok(held.points.includes(point));
      if (height(point) < 0.95 - 0.06) assert.ok(!held.points.includes(point));
    }
  });

  test("carries the sites that lie on it and do not hold it", (): void => {
    const { rig } = rigOf(banner);
    const sheet = sheetOf(rig);
    const [hem, tag] = rig.sites!;
    assert.deepEqual([hem!.on.type, tag!.on.type], ["link", "loose"]);
    assert.ok(tag!.on.type === "loose" && tag!.on.id === sheet.id);
    const place = [0, 1, 2].map((axis) => (tag!.on.type === "loose" ? tag!.on.points : []).reduce(
      (sum, { index, weight }) => sum + weight * sheet.rest[3 * index + axis]!, 0,
    ));
    for (const [axis, value] of [0.1, 0.7, 0].entries()) assert.ok(nclose(place[axis]!, value, 0.001));
  });

  test("carries the parts that lie on it with their weight, and says how much of it is open", (): void => {
    const { cloth } = banner.yields;
    assert.ok(cloth?.type === "sheet");
    const loaded: IModelSource = {
      ...banner,
      fixedParts: ["rod", "cloth", "badge"],
      masses: { ...banner.masses, badge: 0.012 },
      moments: { ...banner.moments, badge: moment(0.012, 0.8) },
      solids: { ...banner.solids, badge: [box("badge", 0.8, 0.02, 0.002)] },
      yields: { cloth: { ...cloth, carries: ["badge"], open: 0.4 } },
    };
    const { rig, warnings } = rigOf(loaded);
    assert.deepEqual(warnings, ["cloth"]);
    assert.deepEqual(rig.links[0]!.solids.map((solid) => solid.id), ["rod"]);
    assert.ok(nclose(rig.links[0]!.mass!.mass, 0.3, 0.001));
    const sheet = sheetOf(rig);
    assert.equal(sheet.open, 0.4);
    assert.ok(nclose(areaOf(sheet) * sheet.density, 0.036, 0.00004));
    const [badge, ...others] = sheet.carries!;
    assert.ok(badge?.part === "badge" && others.length === 0);
    assert.deepEqual([badge.mass, badge.bends], [0.012, undefined]);
    assert.ok(nclose(badge.reach!, 0.001, 1e-9));
    for (const [axis, value] of [0.1, 0.8].entries())
      assert.ok(nclose(badge.points.reduce((sum, { index, weight }) => sum + weight * sheet.rest[3 * index + axis]!, 0), value, 0.001));
    // Ink has the same bending load as the badge, but all of its mass is spread over the cloth.
    const printed = sheetOf(rigOf({ ...loaded, solids: banner.solids }).rig);
    assert.deepEqual(printed.rest, sheet.rest);
    assert.deepEqual(printed.triangles, sheet.triangles);
    assert.ok(nclose(areaOf(printed) * printed.density, 0.048, 0.00004));
    const [ink] = printed.carries!;
    assert.deepEqual([ink?.part, ink?.mass, ink?.bends], ["badge", undefined, true]);
  });

  test("is free and carries all sites when it is the whole model", (): void => {
    const { cloth: mass } = banner.masses;
    const { rig } = rigOf({
      ...banner, fixedParts: ["cloth"], masses: { cloth: mass! }, moments: { cloth: banner.moments.cloth! }, solids: { cloth: banner.solids.cloth! },
    });
    assert.deepEqual(sheetOf(rig).fixed, []);
    assert.deepEqual(rig.sites!.map((site) => site.on.type), ["loose", "loose"]);
    assert.equal(rig.links[0]!.mass?.mass, 0);
  });

  test("stays rigid and is named when it is thicker than it folds", (): void => {
    const { cloth } = banner.yields;
    assert.ok(cloth?.type === "sheet");
    const { rig, warnings } = rigOf({ ...banner, yields: { cloth: { ...cloth, fabric: { bending: 1e-9 } } } });
    assert.equal(rig.loose, undefined);
    assert.deepEqual(warnings, ["cloth"]);
    assert.ok(nclose(rig.links[0]!.mass!.mass, 0.336, 0.001));
  });

  test("is taken out of the sum that an entity states for its link", (): void => {
    const { rig } = rigOf({ ...banner, entity: {
      id: "banner", sites: [], root: { id: "base", frame: { position: { x: 0, y: 0, z: 0 }, rotation: upright } },
      bodies: [{
        link: "base", parts: ["rod", "cloth"], shapes: [...banner.solids.rod!, ...banner.solids.cloth!],
        body: { mass: 0.336, centerOfMass: { x: 0.1, y: 0.97, z: 0 } }, inertia: { x: 1, y: 1, z: 1 },
      }],
    } });
    const [base] = rig.links;
    assert.ok(base!.id === "base" && nclose(base!.mass!.mass, 0.3, 0.001) && nclose(base!.mass!.centre.y, 1, 0.001));
    assert.deepEqual(base!.solids.map((solid) => solid.id), ["rod"]);
    assert.equal(sheetOf(rig).fixed[0]!.link, "base");
  });
});
