import { AutoMovieArchetypeBicycle } from "../../templates/vehicles/AutoMovieArchetypeBicycle";
import { AutoMovieArchetypeCanoePaddle } from "../../templates/vehicles/AutoMovieArchetypeCanoePaddle";
import { AutoMovieArchetypeUprightPiano } from "../../templates/music/AutoMovieArchetypeUprightPiano";
import { AutoMovieArchetypeBox } from "../../templates/props/AutoMovieArchetypeBox";
import { AutoMovieArchetypeHammer } from "../../templates/props/tool/AutoMovieArchetypeHammer";
import { AutoMovieArchetypeFeedingBottle } from "../../templates/props/AutoMovieArchetypeFeedingBottle";
import { AutoMovieArchetypeWall } from "../../templates/architecture/AutoMovieArchetypeWall";
import { BICYCLE_INPUTS } from "../cases/internal/BICYCLE_INPUTS";
import { INSTRUMENT_INPUTS } from "../cases/internal/INSTRUMENT_INPUTS";
import { AutoMovieArchetypeSeat } from "../../templates/furniture/AutoMovieArchetypeSeat";
import { AutoMovieArchetypeTable } from "../../templates/furniture/AutoMovieArchetypeTable";
import { AutoMovieArchetypeDrinkware } from "../../templates/props/AutoMovieArchetypeDrinkware";
import { AutoMovieArchetypeShield } from "../../templates/weapons/AutoMovieArchetypeShield";
import { AutoMovieArchetypeQuadruped } from "../../templates/animals/AutoMovieArchetypeQuadruped";
import { QUADRUPED_INPUTS } from "../cases/internal/QUADRUPED_INPUTS";
import { AutoMovieArchetypeCrab } from "../../templates/animals/AutoMovieArchetypeCrab";
import { AutoMovieArchetypeSquid } from "../../templates/animals/AutoMovieArchetypeSquid";
import { AutoMovieArchetypeFrog } from "../../templates/animals/AutoMovieArchetypeFrog";
import { AutoMovieArchetypeMyriapod } from "../../templates/animals/AutoMovieArchetypeMyriapod";
import { AutoMovieArchetypeNematode } from "../../templates/animals/AutoMovieArchetypeNematode";
import { AutoMovieArchetypeSpider } from "../../templates/animals/AutoMovieArchetypeSpider";
import { AutoMovieArchetypeEquid } from "../../templates/animals/AutoMovieArchetypeEquid";
import { AutoMovieArchetypeBird } from "../../templates/animals/AutoMovieArchetypeBird";
import { AutoMovieArchetypeFish } from "../../templates/animals/AutoMovieArchetypeFish";
import { AutoMovieArchetypeFoal } from "../../templates/animals/AutoMovieArchetypeFoal";
import { AutoMovieArchetypeDog } from "../../templates/animals/AutoMovieArchetypeDog";
import { AutoMovieArchetypePackLoad } from "../../templates/animals/AutoMovieArchetypePackLoad";
import { AutoMovieArchetypeTree } from "../../templates/nature/AutoMovieArchetypeTree";
import { AutoMovieArchetypeKayakPaddle } from "../../templates/vehicles/AutoMovieArchetypeKayakPaddle";
import { CHAIN_INPUTS } from "../cases/internal/CHAIN_INPUTS";
import { EQUID_INPUTS } from "../cases/internal/EQUID_INPUTS";
import type { IArchetypeCase } from "../cases/IArchetypeCase";
import { captureArchetypeCase } from "./capture-subjects/captureArchetypeCase";
import { listLoftStrays } from "../../internal/test/archetypes/listLoftStrays";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { archetypeCaptureDetails } from "./archetypeCaptureDetails";
import type { IAutoMoviePartAssembly, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler } from "../cases/internal/archetypeFamilyCompiler";
import { listArchetypeCases } from "../cases/listArchetypeCases";
import { archetypeCaptureBreakage } from "./archetypeCaptureBreakage";
import { archetypeCaptureCatalog } from "./archetypeCaptureCatalog";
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

test("a case is drawn in the state it poses", (): void => {
  for (const [name, posed] of [
    ["seat-office-swivel", true],
    ["seat-office-rest", false],
    ["door-hardware-knob", false],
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

test("the loft probe follows nested bindings and reports only the section that bows out", () => {
  const outline = [
    { point: [-1, -1], corner: true }, { point: [1, -1], corner: true },
    { point: [1, 1], corner: true }, { point: [-1, 1], corner: true },
  ] as const;
  const leaf = AutoMovieArchetypePart.leaf({
    ports: {},
    element: { shape: { type: "box", width: 2, height: 1, depth: 2 }, weight: { type: "drawing" } },
    drawing: {
      type: "loft", name: "panel", axis: { type: "level", origin: null },
      loops: [{ name: "rim", sections: [
        { station: 0, outline, curve: { segments: 2, bow: [{ dimension: "offset" }, 0] } },
        { station: 1, outline },
      ] }],
    },
  });
  const sample = (bulge: number) => AutoMovieArchetypePart.use(AutoMovieArchetypePart.assemble({
    base: "board", joins: {},
    uses: {
      board: AutoMovieArchetypePart.use(leaf, {
        draw: { family: "outline", units: { offset: "m" } },
        bindings: { offset: { dimension: "bulge" } },
      }),
    },
  }), { detail: "high", draw: { family: "probe", units: { bulge: "m" }, fixed: { bulge } } });
  assert.deepEqual(listLoftStrays(sample(0)), []);
  const strays = listLoftStrays(sample(0.125));
  assert.equal(strays.length, 1);
  assert.match(strays[0]!, /board panel\.rim reaches 1\.125 for 1 toward u at 0\.5/);
  assert.deepEqual(listLoftStrays(sample(0)), []);
});

test.each(Object.entries(archetypeCaptureDetails()))(
  "%s keeps the same specimen and stated loft sections in both captures",
  (name, { create, state }) => {
    const high = create({ detail: "high" });
    const low = create({ detail: "low" });
    assert.equal(high.detail, "high");
    assert.equal(low.detail, "low");
    assert.deepEqual(stripUseDetail(high), stripUseDetail(low));
    assert.deepEqual(stripUseDetail(high), stripUseDetail(create({})));
    assert.deepEqual(listLoftStrays(high), []);
    const frames = [name, name + "-detail-high"].map((key) => {
      assert.ok(catalog[key], key);
      const { members, faults } = catalog[key]!(archetypeFamilyCompiler.model);
      assert.deepEqual(errorsOf(faults), [], key);
      assert.deepEqual(members.map((member) => member.name), [key]);
      const member = members[0]!;
      if (state !== undefined) assert.ok(member.pose, key);
      return member.affordances.map(({ id, frame }) => ({ id, frame }));
    });
    assert.deepEqual(frames[1], frames[0]);
  },
);

function specimen(
  suffix: string,
  seed: number | undefined,
  build: () => IAutoMoviePartAssembly,
  state?: IArchetypeCase.IBase["state"],
): void {
  const name = "AutoMovieArchetype" + suffix;
  test(name + " retains its original capture input, seed, pose and scene", () => {
    const expected = build();
    const record = archetypeCaptureDetails()[name];
    for (const detail of ["low", "high"] as const) {
      const key = detail === "low" ? name : name + "-detail-high";
      const use = { part: expected, detail, ...(seed === undefined ? {} : { seed }) };
      const original = captureArchetypeCase(key, { create: () => use, state })(archetypeFamilyCompiler.model);
      assert.deepEqual(errorsOf(original.faults), [], key);
      assert.ok(record, name);
      assert.equal(record.create({ detail }).seed, seed);
      assert.deepEqual(record.state, state);
      assert.ok(catalog[key], key);
      const actual = catalog[key]!(archetypeFamilyCompiler.model);
      assert.deepEqual(errorsOf(actual.faults), [], key);
      assert.deepEqual(actual.members.map(({ name, scene, pose, affordances }) => ({ name, scene, pose, affordances })),
        original.members.map(({ name, scene, pose, affordances }) => ({ name, scene, pose, affordances })));
    }
  });
}

specimen("Crab", 1, () => AutoMovieArchetypeCrab.part());
specimen("Squid", 1, () => AutoMovieArchetypeSquid.part());
specimen("Frog", 1, () => AutoMovieArchetypeFrog.part());
specimen("Myriapod", 1, () => AutoMovieArchetypeMyriapod.part());
specimen("Nematode", 1, () => AutoMovieArchetypeNematode.part());
specimen("Spider", 1, () => AutoMovieArchetypeSpider.part());
specimen("Foal", 11, () => AutoMovieArchetypeFoal.part());
specimen("Dog-collar", 7, () => AutoMovieArchetypeDog.part({
  massKg: 23, collar: { width: 0.03, thickness: 0.005, leadLength: 1.2, leadRadius: 0.005 },
}));
specimen("PackLoad", undefined, () => AutoMovieArchetypePackLoad.part({
  length: 0.5, height: 0.3, thickness: 0.2, leftKg: 30, rightKg: null,
}));
specimen("Tree-whiteOak-branched", 5, () => AutoMovieArchetypeTree.part({
  kind: "whiteOak", branches: 2, branchHeight: 2, branchGap: 0.75,
  branchLength: 2, branchDiameter: 0.14, divergence: 137.5, seatOut: 0.45, rupture: 57e6,
}));
specimen("KayakPaddle-feathered", 1, () => AutoMovieArchetypeKayakPaddle.part({
  length: 2.4, gripSpacing: 0.54,
}), { feather: [90] });

for (const [pose, fold, stroke] of [["spread", 0, 0], ["folding", 45, 0], ["folded", 90, 0], ["downstroke", 90, -90]] as const)
  specimen("Bird-" + pose, 13, () => AutoMovieArchetypeBird.part({ length: 0.3, span: 0.67 }), {
    leftWrist: [fold], rightWrist: [fold], leftShoulder: [stroke], rightShoulder: [stroke],
  });
for (const [pose, turn] of [["straight", 0], ["turn", 45]] as const)
  specimen("Fish-" + pose, 13, () => AutoMovieArchetypeFish.part(CHAIN_INPUTS.fish), {
    segment1: [turn], leftPectoral: [turn], rightPectoral: [-turn],
  });
const saddled = (size: "horse" | "pony") => {
  const { withersHeight, girth, mass, saddleBehind } = EQUID_INPUTS[size];
  return AutoMovieArchetypeEquid.part({ withersHeight, girth, massKg: mass, saddleBehind, tack: EQUID_INPUTS.equipment.saddle });
};
specimen("Equid", 17, () => saddled("horse"));
for (const [pose, tilt] of [["raised", -30], ["lowered", 15]] as const)
  specimen("Equid-" + pose, 17, () => saddled("horse"), { head: [tilt, 0, 0] });
for (const size of ["horse", "pony"] as const)
  for (const [pose, flexion] of [["extended", -20], ["flexed", 20]] as const)
    specimen("Equid-" + size + "-" + pose, 17, () => saddled(size), {
      leftForePastern: [flexion, 0, 0], rightForePastern: [flexion, 0, 0],
      leftHindPastern: [flexion, 0, 0], rightHindPastern: [flexion, 0, 0],
    });

for (const params of [
  { kind: "buckler" }, { kind: "round", diameter: 0.82, kg: 4.2 }, { kind: "strapped", diameter: 0.82, kg: 0.45 },
] as const)
  specimen("Shield-" + params.kind, 1, () => AutoMovieArchetypeShield.part(params));
for (const params of [
  { kind: "dining", mass: 5, seatWidth: 0.39 },
  { kind: "office", mass: 15, seatWidth: 0.48, recline: 25 },
  { kind: "sofa", places: 3, mass: 20, seatWidth: 0.63 },
  { kind: "stool", mass: 3, seatWidth: 0.32 },
] as const)
  specimen("Seat-" + params.kind, 17, () => AutoMovieArchetypeSeat.part(params));
for (const params of [
  { kind: "dining", length: 1.1, depth: 0.74, mass: 32 },
  { kind: "counter", length: 2.4, depth: 0.65, mass: 70 },
  { kind: "altar", length: 1.8, depth: 0.83, mass: 145 },
] as const)
  specimen("Table-" + params.kind, 21, () => AutoMovieArchetypeTable.part(params));
for (const params of [
  { kind: "mug", mass: 0.31, diameter: 0.09 },
  { kind: "wineGlass", mass: 0.19, baseDiameter: 0.07 },
  { kind: "waterBottle", mass: 0.024, diameter: 0.068, fill: 0.5, fullContents: 0.5 },
] as const)
  specimen("Drinkware-" + params.kind, 33, () => AutoMovieArchetypeDrinkware.part(params));
for (const [seed, params] of Object.values(QUADRUPED_INPUTS).entries())
  specimen("Quadruped-" + params.kind, seed, () => {
    const mass = "mass" in params ? { massKg: params.mass } : {};
    return AutoMovieArchetypeQuadruped.part({ ...params, ...mass });
  });
for (const kind of ["double", "surcingle", "harness", "sidesaddle"] as const)
  specimen("Equid-" + kind, 17, () => AutoMovieArchetypeEquid.part({
    withersHeight: 1.72, girth: 2.04, massKg: 640, saddleBehind: 0.45, tack: EQUID_INPUTS.equipment[kind],
  }));

specimen("Bicycle", 5, () => AutoMovieArchetypeBicycle.part({ ...BICYCLE_INPUTS, stem: 0.105 }));
specimen("UprightPiano", 1, () => {
  const { mass, ...sizes } = INSTRUMENT_INPUTS.uprightPiano;
  return AutoMovieArchetypeUprightPiano.part({ ...sizes, kg: mass });
});
specimen("Box", 5, () => AutoMovieArchetypeBox.part({
  width: 0.62, height: 0.26, depth: 0.3, kg: 0.8, flaps: { board: 0.005, minorReach: 0.12 },
}));
specimen("Hammer", 3, () => AutoMovieArchetypeHammer.part({
  length: 0.3302, gripDiameter: 0.035, kg: 0.675, headMass: 0.448,
}));
specimen("CanoePaddle", 1, () => AutoMovieArchetypeCanoePaddle.part({ gripSetback: 0.24 }));
specimen("Wall-low", 11, () => AutoMovieArchetypeWall.part({ kind: "low", height: 0.8, length: 2, thickness: 0.3, mass: 600 }));
specimen("FeedingBottle", 29, () => AutoMovieArchetypeFeedingBottle.part({
  height: 0.18, diameter: 0.06, teatLength: 0.03, teatDiameter: 0.016, kg: 0.22, teatMass: 0.012,
}));
