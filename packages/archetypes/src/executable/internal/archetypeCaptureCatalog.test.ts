import type { IAutoMoviePartAssembly, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { listLoftStrays } from "../../internal/test/archetypes/listLoftStrays";
import { separateModelDrawings } from "../../internal/test/archetypes/separateModelDrawings";
import { archetypeFamilyCompiler } from "../cases/internal/archetypeFamilyCompiler";
import { listArchetypeFamilies } from "../cases/internal/listArchetypeFamilies";
import { listArchetypeCases } from "../cases/listArchetypeCases";
import { archetypeCaptureBreakage } from "./archetypeCaptureBreakage";
import { archetypeCaptureCatalog } from "./archetypeCaptureCatalog";
import { archetypeCaptureDetails } from "./archetypeCaptureDetails";
import type { IArchetypeCaptureFault } from "./capture-subjects/IArchetypeCaptureFault";
import { prepareCaptureLines } from "./capture-subjects/prepareCaptureLines";
import { fittingCaptureDetails } from "./fittingCaptureDetails";

const catalog = archetypeCaptureCatalog();

/** What is wrong with a capture. Its warnings, such as a leaf without a drawing, leave it sound. */
const errorsOf = (faults: readonly IArchetypeCaptureFault[]): readonly IArchetypeCaptureFault[] =>
  faults.filter(({ finding }) => finding.severity === "error");

test.each([
  ["floor-hazard-part-warning", "warning"],
  ["target-part-dartboard", "digit2"],
  ["car-part-cockpit", "driverSeatbeltRelease"],
  ["click-pen-part-pressed", "clip"],
] as const)("%s reaches inspection and capture at both detail levels", (name, piece) => {
  const cases = listArchetypeCases();
  const scenes = [name, name + "-detail-high"].map((key) => {
    const one = cases[key];
    assert.ok(one, key);
    assert.equal(one.create().type, "part-model", key);
    const { members, faults } = catalog[key]!(archetypeFamilyCompiler.model);
    assert.deepEqual(errorsOf(faults), [], key);
    assert.equal(members.length, 1, key);
    const member = members[0]!;
    const { parts, materials } = prepareCaptureLines(member);
    const hidden = new Set(materials.filter((m) => m.opacity === 0).map((m) => m.id));
    assert.ok(parts.some((p) => p.id.includes(piece) && p.material !== null && !hidden.has(p.material)), key);
    if (name === "click-pen-part-pressed") {
      const pad = member.pose?.affordances.find((site) => site.id === "clickButtonPad");
      assert.ok(pad && Math.abs(pad.frame.translation.z + 0.003) < 1e-9, key);
    }
    return parts.map(({ geometry }) => geometry);
  });
  assert.notDeepEqual(scenes[1], scenes[0], name);
});

function hasPartDrawing(part: IAutoMoviePartUse["part"]): boolean {
  if (part.type === "leaf") return part.drawing !== undefined;
  if (part.type !== "assembly") return false;
  for (const use of Object.values(part.uses))
    if (hasPartDrawing(use.part)) return true;
  const checkBody = (body: IAutoMoviePartAssembly.IGroupBody | undefined): boolean => {
    if (body === undefined) return false;
    if (body.childDrawings && Object.keys(body.childDrawings).length > 0) return true;
    for (const use of Object.values(body.uses ?? {}))
      if (hasPartDrawing(use.part)) return true;
    return (body.groups ?? []).some(checkGroup);
  };
  const checkGroup = (group: IAutoMoviePartAssembly.IGroup): boolean =>
    checkBody(group.each) ||
    checkBody(group.atFirst) ||
    checkBody(group.atSecond) ||
    checkBody(group.afterFirst) ||
    checkBody(group.beforeLast) ||
    checkBody(group.atLast) ||
    checkBody(group.empty) ||
    checkBody(group.even) ||
    checkBody(group.odd) ||
    checkBody(group.evenCount) ||
    checkBody(group.oddCount) ||
    checkBody(group.firstHalf) ||
    checkBody(group.atMiddle) ||
    checkBody(group.lastHalf) ||
    checkBody(group.whenReflected) ||
    (group.cycle ?? []).some(checkBody) ||
    (group.sections ?? []).some((section) => section.each.some(checkBody));
  return (part.groups ?? []).some(checkGroup);
}

function stripUseDetail(use: IAutoMoviePartUse): Omit<IAutoMoviePartUse, "detail"> {
  const { detail: _detail, ...rest } = use;
  return rest;
}

test("pairs the unbanded fittings with their own public high declarations", () => {
  for (const [name, { create }] of Object.entries(fittingCaptureDetails())) {
    assert.ok(catalog[name] && catalog[`${name}-detail-high`], name);
    const base = create({});
    const high = create({ detail: "high" });
    const low = create({ detail: "low" });
    assert.equal(high.detail, "high", name);
    assert.equal(low.detail, "low", name);
    assert.equal(Object.hasOwn(low.draw?.fixed ?? {}, "detail"), false, name);
    assert.ok(hasPartDrawing(high.part), name);
    assert.deepEqual(stripUseDetail(high), stripUseDetail(base), name);
    assert.deepEqual(stripUseDetail(low), stripUseDetail(base), name);
  }
});

test("offers a detailed capture of every family that draws a profile, and of no family that draws none", () => {
  const unpaired: string[] = [];
  for (const [name, family] of Object.entries(listArchetypeFamilies())) {
    const subject: string = name.replace("/", "-");
    assert.ok(catalog[subject], name);
    const drawn = separateModelDrawings(family.create({ detail: "high" }, 1)).drawings.length > 0;
    if (drawn !== (catalog[`${subject}-detail-high`] !== undefined)) unpaired.push(name);
  }
  assert.deepEqual(unpaired, []);
});

test.each(Object.entries(archetypeCaptureDetails(listArchetypeFamilies())))(
  "%s draws every loft within the sections that it states",
  (_name, { create }): void => {
    const high = create({ detail: "high" });
    const strays = listLoftStrays(high);
    assert.deepEqual(strays, []);
  },
);

// The suite of each family compares its two surfaces; the catalogue only has to pose both alike.
test("draws both surfaces of a specimen under their own names in the one pose", () => {
  const name = "AutoMovieArchetypeWheelFastener-middle";
  const [low, high] = [name, `${name}-detail-high`].map((key) => {
    const { members, faults } = catalog[key]!(archetypeFamilyCompiler.model);
    assert.deepEqual(errorsOf(faults), []);
    assert.deepEqual(members.map((member) => member.name), [key]);
    const { scene, pose, affordances } = members[0]!;
    assert.ok(pose, key);
    const frames = pose.parts.map(({ geometry: _geometry, material: _material, ...part }) => part);
    assert.deepEqual(pose.parts.map(({ id, material }) => [id, material]),
      scene.parts.map(({ id, material }) => [id, material]));
    return { frames, affordances, scene };
  });
  assert.ok(low && high);
  assert.deepEqual(high.frames, low.frames);
  assert.deepEqual(high.affordances, low.affordances);
  assert.notDeepEqual(high.scene.parts.map(({ geometry }) => geometry), low.scene.parts.map(({ geometry }) => geometry));
  // One turned washer covers the clamp. Only the other cells of that same clamp go clear.
  const cells = low.scene.parts.filter(({ name }) => name === "clamp");
  assert.ok(cells.length > 1);
  assert.ok(cells.every(({ material }) => material === "clamp"));
  const clamp = low.scene.materials.find(({ id }) => id === "clamp");
  assert.ok(clamp && (clamp.opacity ?? 1) > 0);
  const clear = high.scene.materials.at(-1)!;
  assert.equal(clear.opacity, 0);
  assert.deepEqual(high.scene.materials.slice(0, -1), low.scene.materials);
  for (const [i, part] of low.scene.parts.entries()) {
    const detail = high.scene.parts[i]!;
    if (part.name === "clamp" && part !== cells[0]) {
      assert.deepEqual(detail, { ...part, material: clear.id });
    } else {
      assert.equal(detail.material, part.material);
      if (part === cells[0]) assert.notDeepEqual(detail.geometry, part.geometry);
    }
  }
});

test("a case is drawn in the state it poses, and a family at rest", (): void => {
  for (const [name, posed] of [
    ["seat-office-swivel", true],
    ["seat-office-rest", false],
    ["AutoMovieArchetypeDoor-lever", false],
  ] as const) {
    const { members, faults } = catalog[name]!(archetypeFamilyCompiler.model);
    assert.deepEqual(errorsOf(faults), [], name);
    assert.deepEqual(
      members.map((member) => [member.name, member.pose !== undefined]),
      [[name, posed]],
    );
  }
});

test.each(Object.entries(archetypeCaptureBreakage()))(
  "%s stands beside its pieces",
  (_name, create): void => {
    const { members, faults } = create(archetypeFamilyCompiler.model);
    assert.deepEqual(errorsOf(faults), []);
    assert.equal(members[0]!.name, "intact");
    assert.ok(members.some(({ name }) => name.startsWith("fragment-")));
  },
);
