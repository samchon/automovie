import { nclose } from "@automovie/config";
import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieModelPlace,
  IAutoMoviePhysicalShape,
  IAutoMovieRigLooseSheet,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsRigMaking } from "../../services/AutoMovieKinematicsRigMaking";
import { modelSource } from "../test/modelSource";
import type { IMadeRig } from "./IMadeRig";
import type { IModelSource } from "./IModelSource";
import { modelRig } from "./modelRig";
import { uniformStrips } from "./uniformStrips";

const upright = { x: 0, y: 0, z: 0, w: 1 };
const contact = (id: string, y: number, given: Partial<IAutoMovieModelPlace>): IAutoMovieModelPlace => ({
  id, extent: null, surface: { type: "point" }, frame: { translation: { x: 0.1, y, z: 0 }, rotation: upright, scale: { x: 1, y: 1, z: 1 } }, ...given,
} as IAutoMovieModelPlace);
const box = (id: string, y: number, height: number, depth: number): IAutoMoviePhysicalShape => ({
  kind: "box", id, material: "canvas", halfExtents: { x: 0.2, y: height / 2, z: depth / 2 },
  transform: { position: { x: 0.1, y, z: 0 }, rotation: upright },
});
const moment = (mass: number, y: number, x = 0.1): IAutoMovieCombinePhysicalMassProperties.IPart => ({
  mass, centerOfMass: { x, y, z: 0 }, inertia: { x: 1e-3, y: 1e-3, z: 1e-3 }, inertiaRotation: upright,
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

/** Check the spacing diagnostic separately from the hold, load and rig findings. */
function checkedRig(source: IModelSource) {
  const result = AutoMovieKinematicsRigMaking.model(source);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  const warnings = result.warnings ?? [];
  const [part, give] = Object.entries(source.yields)[0]!;
  assert.ok(give.type === "sheet");
  if (give.accuracy) {
    assert.ok(warnings.every(({ producer }) => producer !== "AutoMoviePhysicsSheetMechanics.cellLength"));
    return { rig: result.value, warnings };
  }
  const [estimate, ...others] = warnings;
  assert.ok(estimate);
  assert.deepEqual([estimate.producer, estimate.severity, estimate.kind, estimate.segments], [
    "AutoMoviePhysicsSheetMechanics.cellLength", "warning", "undecided", ["yields", part],
  ]);
  assert.ok(typeof estimate.value === "number" && estimate.value > 0 && estimate.value < Infinity);
  assert.ok(estimate.reason.includes("estimate"));
  assert.ok(others.every(({ producer }) => producer !== estimate.producer));
  return { rig: result.value, warnings: others };
}

function rigOf(source: IModelSource): { readonly rig: IMadeRig; readonly warnings: readonly unknown[] } {
  const { rig, warnings } = checkedRig(source);
  return { rig, warnings: warnings.map(({ value }) => value) };
}

/** The place and the value of each finding that says that the cells of a sheet are an estimate. */
function undecidedOf(source: IModelSource): readonly (readonly [segments: readonly unknown[], value: unknown])[] {
  return checkedRig(source).warnings.filter(({ kind }) => kind === "undecided")
    .map(({ segments, value }) => [segments, value] as const);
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
  test("two adjacent portions of a hem on the same rod are one straight hold", () => {
    const { cloth } = banner.yields;
    assert.ok(cloth?.type === "sheet");
    const line = (id: string, start: number, end: number) => contact(id, 0.95, {
      surface: {
        type: "line", points: [{ x: start, y: 0, z: 0 }, { x: end, y: 0, z: 0 }], closed: false, radius: 0.001,
      },
    });
    const split = (gap: number): IModelSource => ({
      ...banner,
      affordances: [line("hem", -0.2, 0), line("other", 0.2, gap), contact("tag", 0.7, {})],
      contacts: [...banner.contacts, { ...banner.contacts[0]!, id: "other" }],
      yields: { cloth: { ...cloth, held: ["other", "hem"] } },
    });
    const { rig, warnings } = rigOf(split(0));
    assert.deepEqual(warnings, []);
    assert.deepEqual(sheetOf(rig), sheetOf(rigOf(banner).rig));
    assert.deepEqual(undecidedOf(split(0.01)), [[["yields", "cloth"], null]]);
  });

  test("two uniform strips cut from one rectangular sheet hang like the uncut rectangle", () => {
    const strips = (rightMass: number, rightX = 0.2, height = 0.3, centre = 0.8): IModelSource => {
      const panel = (id: string, x: number): IAutoMoviePhysicalShape => {
        const shape = box(id, centre, height, 0.001);
        assert.ok(shape.kind === "box");
        return { ...shape, halfExtents: { ...shape.halfExtents, x: 0.1 },
          transform: { ...shape.transform, position: { ...shape.transform.position, x } } };
      };
      return {
        ...banner,
        fixedParts: ["rod", "left", "right"],
        features: ["left", "right"].map((partId, feature) => ({
          partId, source: { path: ["cloth"], feature }, cells: [feature],
          frame: { translation: { x: 0, y: 0, z: 0 }, rotation: upright, scale: { x: 1, y: 1, z: 1 } },
        })),
        contacts: banner.contacts.map((one) => ({ ...one, part: "left" })),
        masses: { rod: 0.3, left: 0.018, right: rightMass },
        moments: { rod: moment(0.3, 1), left: moment(0.018, centre, 0), right: moment(rightMass, centre, rightX) },
        yields: { left: banner.yields.cloth!, right: banner.yields.cloth! },
        solids: { rod: banner.solids.rod!, left: [panel("left", 0)], right: [panel("right", rightX)] },
      };
    };
    const { rig, warnings } = rigOf(strips(0.018));
    const sheet = sheetOf(rig);
    const whole = sheetOf(rigOf(banner).rig);
    assert.deepEqual(warnings, []);
    assert.deepEqual(sheet.parts, ["left", "right"]);
    assert.deepEqual(sheet, { ...whole, parts: sheet.parts });
    assert.deepEqual(undecidedOf(strips(0.036)), [[["yields", "left"], null]]);
    assert.equal(uniformStrips(strips(0.018, 0.21), ["left", "right"]), null);
    assert.equal(uniformStrips(strips(0.018, 0.19), ["left", "right"]), null);

    // Each panel covers 0.06 m². The combined area would wrongly admit 1.5 mm.
    const source = strips(0.018);
    const cloth = source.yields.left!;
    assert.ok(cloth.type === "sheet");
    const bounded = (nodalError: number, panels = source) => {
      const give = { ...cloth, accuracy: { traction: 1, compliance: 0, tangentVariation: 4, nodalError } };
      return AutoMovieKinematicsRigMaking.model({ ...panels, yields: { left: give, right: give } });
    };
    const exhausted = bounded(0.0015);
    assert.equal(exhausted.success, false);
    assert.deepEqual(exhausted.errors.map(({ producer, kind, segments, value }) => [producer, kind, segments, value]), [
      ["AutoMoviePhysicsSheetMechanics.cellLength", "undecided", ["yields", "left"], 0.0015],
    ]);
    assert.equal(exhausted.value.loose, undefined);
    const fits = bounded(0.001);
    if (!fits.success) assert.fail(JSON.stringify(fits.errors));
    assert.deepEqual(fits.warnings ?? [], []);
    const laid = sheetOf(fits.value);
    assert.deepEqual(laid.parts, ["left", "right"]);
    assert.ok(nclose(areaOf(laid) * laid.density, 0.036, 0.00004));
    assert.ok(laid.fixed[0]!.points.length > 1);
    for (let i = 0; i < laid.triangles.length; i += 3) {
      const x = [0, 1, 2].map((j) => laid.rest[3 * laid.triangles[i + j]!]!);
      assert.ok(Math.max(...x) <= 0.1 + 1e-12 || Math.min(...x) >= 0.1 - 1e-12);
      for (let j = 0; j < 3; ++j) {
        const a = 3 * laid.triangles[i + j]!;
        const b = 3 * laid.triangles[i + (j + 1) % 3]!;
        const edge = Math.hypot(...[0, 1, 2].map((axis) => laid.rest[a + axis]! - laid.rest[b + axis]!));
        assert.ok(0.001 + 4 * edge * edge / 6 <= Math.sqrt(0.06) / 200);
      }
    }
    // A taller pair reverses the comparison. The hem allows 2 mm
    // even though the 0.24 m² panels alone would allow over 2.4 mm.
    const narrow = bounded(0.0022, strips(0.018, 0.2, 1.2, 0.35));
    assert.equal(narrow.success, false);
    assert.deepEqual(narrow.errors.map(({ kind, value }) => [kind, value]), [["undecided", 0.0022]]);
    assert.equal(narrow.value.loose, undefined);
  });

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
    // The upper edge is held as a whole, with a second row beside it that lies 1 / 262144 of the side of a square of
    // 0.12 m² lower, 1.3 micrometres. The two corners have no point there. Nothing else is held, so the cloth bends from its edge.
    const depths = Array.from({ length: sheet.rest.length / 3 }, (_, point) => 0.95 - height(point));
    const [upper, clamped] = [1e-9, 2e-6].map((most) => depths.flatMap((depth, point) => (depth <= most ? [point] : [])));
    assert.deepEqual([...held.points].sort((a, b) => a - b), clamped);
    assert.equal(clamped!.length, 2 * upper!.length - 2);
    assert.ok(upper!.length > 2);
    const along = upper!.map((point) => sheet.rest[3 * point]!);
    assert.ok(nclose(Math.min(...along), -0.1, 1e-9) && nclose(Math.max(...along), 0.3, 1e-9));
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
    // The bends around the badge are an estimate.
    assert.deepEqual(warnings, [0.012, "cloth"]);
    assert.deepEqual(undecidedOf(loaded), [[["yields", "cloth"], 0.012]]);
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
    // Ink has the same bending load as the badge, but all of its mass is spread over the cloth. The hem bends the
    // cloth more sharply than 0.012 kg at one place, so the cells are the same.
    const inked: IModelSource = { ...loaded, solids: banner.solids };
    assert.deepEqual(undecidedOf(inked), []);
    const printed = sheetOf(rigOf(inked).rig);
    assert.deepEqual(printed.rest, sheet.rest);
    assert.deepEqual(printed.triangles, sheet.triangles);
    assert.ok(nclose(areaOf(printed) * printed.density, 0.048, 0.00004));
    const [ink] = printed.carries!;
    assert.deepEqual([ink?.part, ink?.mass, ink?.bends], ["badge", undefined, true]);
  });

  test("is free and carries all sites when it is the whole model", (): void => {
    const { cloth: mass } = banner.masses;
    const free: IModelSource = {
      ...banner, fixedParts: ["cloth"], masses: { cloth: mass! }, moments: { cloth: banner.moments.cloth! }, solids: { cloth: banner.solids.cloth! },
    };
    const { rig } = rigOf(free);
    // It may lie on a point.
    assert.deepEqual(undecidedOf(free), [[["yields", "cloth"], 0]]);
    assert.deepEqual(sheetOf(rig).fixed, []);
    assert.deepEqual(rig.sites!.map((site) => site.on.type), ["loose", "loose"]);
    assert.equal(rig.links[0]!.mass?.mass, 0);
  });

  test("moving the same badge beyond a short hold calls for smaller cells and keeps both warnings", () => {
    const { cloth } = banner.yields;
    assert.ok(cloth?.type === "sheet");
    const mass = 0.108;
    const hung = (x: number) => {
      const { rig, warnings } = rigOf({
        ...banner,
        affordances: [contact("hem", 0.95, { surface: {
          type: "line", points: [{ x: -0.15, y: 0, z: 0 }, { x: -0.05, y: 0, z: 0 }], closed: false, radius: 0.001,
        } }), contact("tag", 0.7, {})],
        fixedParts: [...banner.fixedParts, "badge"],
        masses: { ...banner.masses, badge: mass },
        moments: { ...banner.moments, badge: moment(mass, 0.8, x) },
        solids: { ...banner.solids, badge: [box("badge", 0.8, 0.02, 0.002)] },
        yields: { cloth: { ...cloth, fabric: { bending: 0.04 }, carries: ["badge"] } },
      });
      const sheet = sheetOf(rig);
      assert.equal(warnings.length, 3);
      assert.ok(typeof warnings[0] === "number" && nclose(warnings[0], 0.1, 1e-12));
      assert.deepEqual(warnings.slice(1), [mass, "cloth"]);
      assert.equal(sheet.carries?.[0]?.mass, mass);
      return sheet.triangles.length / 3;
    };
    // In model axes the hold runs from -0.05 to 0.05 m and the panel ends at 0.3 m.
    const overhang = hung(0.3);
    assert.ok(overhang > hung(0));
    assert.equal(hung(0.5), overhang);
  });

  test("motion bounds size the final triangles across a partial hold and preserve the carried load", () => {
    const { cloth } = banner.yields;
    assert.ok(cloth?.type === "sheet");
    const mass = 0.012;
    const hung: IModelSource = {
      ...banner,
      affordances: [contact("hem", 0.95, { surface: {
        type: "line", points: [{ x: -0.1, y: 0, z: 0 }, { x: 0.1, y: 0, z: 0 }], closed: false, radius: 0.001,
      } }), contact("tag", 0.7, {})],
      fixedParts: [...banner.fixedParts, "badge"],
      masses: { ...banner.masses, badge: mass },
      moments: { ...banner.moments, badge: moment(mass, 0.8, 0.27) },
      solids: { ...banner.solids, badge: [box("badge", 0.8, 0.02, 0.002)] },
      yields: { cloth: { ...cloth, carries: ["badge"] } },
    };
    assert.equal(undecidedOf(hung).length, 2);
    const bounded = (tangentVariation: number): number => {
      const accuracy = { traction: 20, compliance: 0.002, nodalError: 0.0009, tangentVariation };
      const { rig, warnings } = rigOf({
        ...hung, yields: { cloth: { ...cloth, carries: ["badge"], accuracy } },
      });
      assert.deepEqual(warnings, ["cloth"]);
      const sheet = sheetOf(rig);
      assert.equal(sheet.carries?.[0]?.mass, mass);
      assert.ok(sheet.fixed[0]!.points.length > 1);
      assert.ok(nclose(areaOf(sheet) * sheet.density, 0.036, 0.00004));
      const { rest, triangles } = sheet;
      let longest = 0;
      for (let i = 0; i < triangles.length; ++i) {
        const a = triangles[i]! * 3;
        const b = triangles[i % 3 === 2 ? i - 2 : i + 1]! * 3;
        longest = Math.max(longest, Math.hypot(
          rest[a]! - rest[b]!, rest[a + 1]! - rest[b + 1]!, rest[a + 2]! - rest[b + 2]!,
        ));
      }
      // The 0.4 by 0.3 m panel sets the smaller reference. Include the diagonals and clamp.
      assert.ok(0.0009 + tangentVariation * longest * longest / 6 <= Math.sqrt(0.12) / 200);
      return triangles.length;
    };
    assert.ok(bounded(24) > bounded(6));
  });

  test("a diameter below coordinate resolution reports the motion bound without laying a grid", () => {
    const { cloth } = banner.yields;
    assert.ok(cloth?.type === "sheet");
    const accuracy = { traction: 1e24, compliance: 1, nodalError: 0 };
    const made = modelRig({ ...banner, yields: { cloth: { ...cloth, accuracy } } });
    assert.equal(made.success, false);
    assert.deepEqual(made.errors.map(({ kind, segments }) => [kind, segments]), [
      ["undecided", ["yields", "cloth", "accuracy"]],
    ]);
    assert.equal(made.value.loose, undefined);
    assert.ok(made.value.links.some((link) => link.solids.some(({ id }) => id === "cloth")));
  });

  test("an exhausted motion allowance leaves the affected sheet rigid beside a sound sibling", () => {
    const { cloth } = banner.yields;
    assert.ok(cloth?.type === "sheet");
    // 1.8 mm is below 0.5% of the breadth but above 0.5% of the square root of the area.
    const accuracy = { traction: 1, compliance: 0, nodalError: 0.0018 };
    const made = modelRig({
      ...banner,
      fixedParts: [...banner.fixedParts, "other"],
      masses: { ...banner.masses, other: 0.01 },
      moments: { ...banner.moments, other: moment(0.01, 0.2) },
      solids: { ...banner.solids, other: [box("other", 0.2, 0.3, 0.001)] },
      yields: { cloth: { ...cloth, accuracy }, other: { ...cloth, held: [] } },
    });
    assert.equal(made.success, false);
    assert.deepEqual(made.errors.map(({ kind, producer, segments, value }) => [kind, producer, segments, value]), [
      ["undecided", "AutoMoviePhysicsSheetMechanics.cellLength", ["yields", "cloth"], 0.0018],
    ]);
    assert.deepEqual(made.value.loose?.map(({ id }) => id), ["other"]);
    assert.deepEqual(made.warnings?.map(({ producer, kind, segments }) => [producer, kind, segments]), [
      ["AutoMoviePhysicsSheetMechanics.cellLength", "undecided", ["yields", "other"]],
      ["AutoMovieKinematicsRigMaking", "undecided", ["yields", "other"]],
    ]);
    assert.ok(made.value.links.some((link) => link.solids.some(({ id }) => id === "cloth")));
  });

  test("a refused cell names its own part and leaves the other sheet intact", () => {
    const { cloth } = banner.yields;
    assert.ok(cloth?.type === "sheet");
    const made = modelRig({
      ...banner,
      fixedParts: [...banner.fixedParts, "other"],
      masses: { ...banner.masses, other: 0.01 },
      moments: { ...banner.moments, other: moment(0.01, 0.2) },
      solids: { ...banner.solids, other: [box("other", 0.2, 0.3, 0.001)] },
      yields: { other: { ...cloth, held: [], fabric: { bending: -0.01 } }, cloth },
    });
    assert.equal(made.success, false);
    assert.deepEqual(made.errors.map(({ producer, segments, value }) => [producer, segments, value]), [
      ["AutoMoviePhysicsSheetMechanics.cellLength", ["yields", "other"], -0.01],
    ]);
    assert.equal(made.value.loose?.length, 1);
    assert.deepEqual(sheetOf(made.value), sheetOf(rigOf(banner).rig));
    assert.ok(made.value.links.some((link) => link.solids.some(({ id }) => id === "other")));
  });

  test("stays rigid and is named when it is thicker than it folds", (): void => {
    const { cloth } = banner.yields;
    assert.ok(cloth?.type === "sheet");
    let readings = 0;
    const { rig, warnings } = rigOf({
      ...banner,
      yields: { cloth: { ...cloth, fabric: { get bending() { ++readings; return 1e-9; } } } },
    });
    assert.equal(readings, 1, "the thickness decision uses the bending length from cell sizing");
    assert.equal(rig.loose, undefined);
    assert.deepEqual(warnings, ["cloth"]);
    assert.ok(nclose(rig.links[0]!.mass!.mass, 0.336, 0.001));
  });

  test("bends up to a thickness of half its bending length, also where its cells are shorter than it is thick", (): void => {
    const { cloth } = banner.yields;
    assert.ok(cloth?.type === "sheet");
    const thickness: number = 0.01;
    /** A cloth 10 mm thick that bends at a given length under its own 0.3 kg/m². */
    const thick = (length: number): IModelSource => ({
      ...banner,
      solids: { ...banner.solids, cloth: [box("cloth", 0.8, 0.3, thickness)] },
      yields: { cloth: { ...cloth, fabric: { bending: length ** 3 * 0.3 * 9.80665 } } },
    });
    const { rig, warnings } = rigOf(thick(2 * thickness * (1 + 1e-6)));
    assert.deepEqual(warnings, []);
    // Triangles with sides as long as the thickness would be fewer.
    assert.ok(sheetOf(rig).triangles.length / 3 > 0.12 / (Math.sqrt(3) / 4 * thickness ** 2));
    const rigid = rigOf(thick(2 * thickness * (1 - 1e-6)));
    assert.equal(rigid.rig.loose, undefined);
    assert.deepEqual(rigid.warnings, ["cloth"]);
    // 0.012 kg more shorten the length by the third root of 3/4, to 0.909 of it, in one place as well as spread.
    for (const [length, solid, bends] of [[2.18, true, false], [2.18, false, false], [2.22, true, true], [2.22, false, true]] as const) {
      const bare: IModelSource = thick(length * thickness);
      const source: IModelSource = {
        ...bare,
        fixedParts: ["rod", "cloth", "badge"],
        masses: { ...bare.masses, badge: 0.012 },
        moments: { ...bare.moments, badge: moment(0.012, 0.8) },
        solids: solid ? { ...bare.solids, badge: [box("badge", 0.8, 0.02, 0.002)] } : bare.solids,
        yields: { cloth: { ...bare.yields.cloth!, carries: ["badge"] } as typeof cloth },
      };
      assert.equal(rigOf(source).rig.loose !== undefined, bends);
    }
  });

  test("is named with the width of a hold that does not take its whole breadth", (): void => {
    const { cloth } = banner.yields;
    assert.ok(cloth?.type === "sheet");
    const hung = (from: number, to: number): IModelSource => ({
      ...banner,
      affordances: [contact("hem", 0.95, { surface: {
        type: "line", points: [{ x: from, y: 0, z: 0 }, { x: to, y: 0, z: 0 }], closed: false, radius: 0.001,
      } }), contact("tag", 0.7, {})],
    });
    const widthOf = (source: IModelSource): unknown => {
      const [[segments, value] = [], ...others] = undecidedOf(source);
      assert.deepEqual([segments, others], [["yields", "cloth"], []]);
      return value;
    };
    const narrow: unknown = widthOf(hung(-0.05, 0.05));
    assert.ok(typeof narrow === "number" && nclose(narrow, 0.1, 1e-12));
    // The rod may stand out beside the cloth.
    assert.deepEqual(undecidedOf(hung(-1, 1)), []);
    // A cloth that stands out level from the rod bends from its hem as one that hangs down.
    assert.deepEqual(undecidedOf({ ...banner, solids: { ...banner.solids, cloth: [{
      ...box("cloth", 0.95, 0.3, 0.001),
      transform: { position: { x: 0.1, y: 0.95, z: 0.15 }, rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 } },
    }] } }), []);
    // One that stands up from it is 0.3 m deep. Under 0.3 kg/m² it is shown to keep its limit only if it bends at that
    // length or a greater one, and not at the 0.12 m of the cloth.
    const standing = (bending: number): IModelSource => ({
      ...banner,
      solids: { ...banner.solids, cloth: [box("cloth", 1.1, 0.3, 0.001)] },
      yields: { cloth: { ...cloth, fabric: { ...cloth.fabric, bending } } },
    });
    for (const bending of [0.005, 0.299 ** 3 * 0.3 * 9.80665]) {
      const upward: unknown = widthOf(standing(bending));
      assert.ok(typeof upward === "number" && nclose(upward, 0.4, 1e-12));
    }
    assert.deepEqual(undecidedOf(standing(0.301 ** 3 * 0.3 * 9.80665)), []);
    // Two holds can stretch the cloth between them harder than it weighs.
    assert.equal(widthOf({ ...banner, yields: { cloth: { ...cloth, held: ["hem", "tag"] } } }), null);
    assert.equal(widthOf({ ...banner, yields: { cloth: { ...cloth, held: ["tag"] } } }), 0);
    // A narrower hold bends the cloth more sharply, so its cells are no longer.
    const cells = (source: IModelSource): number => sheetOf(rigOf(source).rig).triangles.length;
    assert.ok(cells(hung(-0.05, 0.05)) > cells(banner));
    // The central half leaves at most half of the distributed mass outside.
    // A hold of the same width at an end can leave three quarters outside.
    const centre = hung(-0.1, 0.1);
    const end = hung(-0.2, 0);
    assert.ok(cells(centre) < cells(end));
    for (const source of [centre, end]) {
      const width = widthOf(source);
      assert.ok(typeof width === "number" && nclose(width, 0.2, 1e-12));
      const sheet = sheetOf(rigOf(source).rig);
      assert.ok(nclose(areaOf(sheet) * sheet.density, 0.036, 0.00004));
    }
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
