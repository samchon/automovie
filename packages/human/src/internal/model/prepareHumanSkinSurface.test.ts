import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanParameters,
  IAutoMovieModelProducts,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { F1_PARAMETERS } from "../../executable/F1_PARAMETERS";
import { humanBodyAnatomyResolve } from "../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { readHumanMouthRimSides } from "../skin-rig/readHumanMouthRimSides";
import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { createRegisteredHumanSurvey } from "../test/people/createRegisteredHumanSurvey";
import { prepareHumanMasterPackedSurface } from "../test/skin-rig/prepareHumanMasterPackedSurface";
import { readHumanShoulderWidth } from "../test/skin-rig/readHumanShoulderWidth";
import { readHumanSkinMeasures } from "../test/skin-rig/readHumanSkinMeasures";
import { useHumanTestSharedStore } from "../test/skin-rig/useHumanTestSharedStore";
import { windHumanOralCavity } from "../test/skin-rig/windHumanOralCavity";
import { windHumanSurface } from "../test/skin-rig/windHumanSurface";
import { prepareHumanSkinSurface } from "./prepareHumanSkinSurface";

type IPreparation = IAutoMovieModelProducts.ISkinPreparation;

useHumanTestSharedStore();

let defaultSurvey: IPreparation | undefined;
let defaultSurface: ReturnType<typeof prepareHumanMasterPackedSurface> | undefined;
const getDefaultSurvey = (): IPreparation => (defaultSurvey ??= createRegisteredHumanSurvey());
const getDefaultSurface = (): ReturnType<typeof prepareHumanMasterPackedSurface> =>
  (defaultSurface ??= prepareHumanMasterPackedSurface(HUMAN_TEST_PEOPLE.averageMan));

test("a preparation without a needed bind station is refused", (): void => {
  const input: IPreparation = getDefaultSurvey();
  const kinds = (result: ReturnType<typeof prepareHumanSkinSurface>): unknown[] =>
    result.success ? [] : result.errors.map(({ kind, segments, value }) => [kind, segments, value]);

  const { bind, ...loose } = input;
  assert.ok(bind);
  for (const none of [loose, { ...loose, bind: [] }])
    assert.deepEqual(kinds(prepareHumanSkinSurface(none)), [["unsupported", ["human", "observations"], null]]);
  const [first] = bind;
  assert.deepEqual(kinds(prepareHumanSkinSurface({ ...loose, bind: bind.slice(1) })), [["reference", ["bind"], first!.id]]);
});

test("the measures of a person close one skin round the bind", (): void => {
  const input: IPreparation = getDefaultSurvey();
  const { mesh: { positions, indices, coordinates, owners }, options } = getDefaultSurface();
  assertClosed(indices);

  // The skin holds every joint of the bind and spreads no further than twice their height.
  const joints: AutoMovieVector3Tuple[] = input.bind!.flatMap(({ stations }) => stations)
    .map(({ position: { x, y, z } }) => [z, y, -x]);
  const heights: number[] = joints.map((joint) => joint[1]);
  const tall: number = Math.max(...heights) - Math.min(...heights);
  for (const axis of [0, 1, 2] as const) {
    let [low, high] = [Infinity, -Infinity];
    for (let i = axis; i < positions.length; i += 3)
      [low, high] = [Math.min(low, positions[i]!), Math.max(high, positions[i]!)];
    assert.ok(high - low < 2 * tall, `axis ${axis} spans ${high - low}`);
    for (const joint of joints)
      assert.ok(low < joint[axis] && joint[axis] < high, `${joint} lies outside ${low} to ${high} on axis ${axis}`);
  }
  assert.ok(positions.length / 3 >= 40_000, `${positions.length / 3} vertices`);

  // One sheet: every vertex is reached from the first one.
  const root: Uint32Array = Uint32Array.from({ length: positions.length / 3 }, (_, i) => i);
  const find = (i: number): number => {
    while (root[i] !== i) i = root[i] = root[root[i]!]!;
    return i;
  };
  for (let i = 0; i < indices.length; i += 3)
    for (const k of [1, 2]) root[find(indices[i + k]!)] = find(indices[i]!);
  assert.equal(new Set(Array.from(root, (_, i) => find(i))).size, 1);

  // Every part comes to the surface but the hollow of the head behind each ear, whose walls the ear covers.
  const shown: Set<number> = new Set();
  for (let i = 0; i < coordinates.length; i += 3) shown.add(coordinates[i]!);
  assert.deepEqual(owners.filter((_, i) => !shown.has(i)).sort(), ["auricle.left.hollow", "auricle.right.hollow"]);
  assert.deepEqual(options.eyePieces!.map(({ name }) => name), ["eye.globe.mirror", "eye.globe"]);
});

test.each([
  ["the child", HUMAN_TEST_PEOPLE.child.params],
  ["the average woman", HUMAN_TEST_PEOPLE.averageWoman.params],
  ["the large man", HUMAN_TEST_PEOPLE.largeMan.params],
] satisfies [string, IAutoMovieHumanParameters][])("the skin of %s has the measures that were asked for and holds every joint", (label, person): void => {
  // Every other measure is asked for a little beside the one that the others predict,
  // so a measure that the skin does not follow cannot hide behind the prediction.
  const known: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(person);
  // Nothing predicts the calipers of the forearm. Perry et al. 2021 (Front. Robot. AI 8:576783, Table 3) give the half axes of six people.
  // Nor does anything predict the top hip, whose level lies midway between the waist and the hip. The width over the shoulders has a test of its own.
  const usual: Omit<Required<IAutoMovieHumanBodyMeasures>, "acrossBackShoulderWidth"> = {
    ...known, highHipCircumference: (known.waistCircumference + known.hipCircumference) / 2, forearmBreadth: 2 * 0.1749 * known.forearmCircumference, forearmDepth: 2 * 0.1365 * known.forearmCircumference,
  };
  const stated: typeof usual = { ...usual };
  (Object.keys(usual) as (keyof typeof usual)[]).forEach((name, i) => {
    if (name !== "sex" && /Circumference|Breadth|Depth/u.test(name)) stated[name] = usual[name] * (i % 2 ? 1.03 : 0.97);
  });
  const parameters: IAutoMovieHumanParameters = { ...person, body: { ...person.body, anatomy: stated } };
  const result: ReturnType<typeof prepareHumanSkinSurface> = prepareHumanSkinSurface(createRegisteredHumanSurvey({ params: parameters }));
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
  const { positions, indices, coordinates, owners } = result.value.mesh;
  const joints: ReturnType<typeof humanCanonicalJointsOf> = humanCanonicalJointsOf(parameters);
  // An eyeball lies in its socket, before the skin. Canonical joints are
  // [left, up, forward] in mm; the skin mesh is [forward, up, right] in m.
  for (const [name, [x, y, z]] of Object.entries(joints)) if (!name.endsWith("Eye")) {
    const point: AutoMovieVector3Tuple = [z / 1000, y / 1000, -x / 1000];
    if (Math.abs(windHumanSurface(positions, indices, point)) > 0.5) continue;
    // The midline mandibular opening centre (Mehl et al. 2025) can lie inside
    // the subtracted oral cavity air space; verify true volumetric enclosure
    // against the closed oral lining + rim cap via solid-angle winding.
    if (name === "jaw") {
      const oral = windHumanOralCavity({ positions, indices, coordinates, owners, point });
      assert.ok(
        oral.closed && oral.inside,
        `jaw lies outside both solid skin and closed oral cavity (${oral.reason ?? `winding=${oral.winding.toFixed(3)}`})`,
      );
      continue;
    }
    assert.fail(`${name} lies outside the skin`);
  }
  const sections = new Map<string, string>();
  const read: ReturnType<typeof readHumanSkinMeasures> = readHumanSkinMeasures({
    positions, indices, joints, stated, trace: { coordinates, owners, sections },
  });
  // Known female adult mound fixture must produce a numeric bust-point width rather than skipping.
  if (label === "the average woman") {
    assert.equal(
      typeof read.bustPointWidth,
      "number",
      `${label}: expected numeric bustPointWidth, got ${String(read.bustPointWidth)}`,
    );
  }
  const wrong: string[] = [];
  // Several measurements share the same cut. Use its existing provenance.
  const cut: Readonly<Record<string, string>> = {
    chestCircumference: "bustPointWidth", chestBreadth: "bustPointWidth", chestDepth: "bustPointWidth",
    waistHeight: "waistBreadth", waistDepth: "waistBreadth", waistCircumference: "waistBreadth",
    wristSkinBreadth: "wristCircumference", wristDepth: "wristCircumference",
    buttockDepth: "hipCircumference", calfHeight: "calfCircumference",
  };
  for (const [name, value] of Object.entries(read)) {
    if (typeof value === "string" || name === "acrossBackShoulderWidth") continue;
    const asked: number = stated[name as Exclude<keyof typeof stated, "sex">];
    // A chord of 5 mm leaves a round of 40 mm by 0.08 mm, and a cut misses its landmark by half an edge.
    if (Math.abs(value - asked) > Math.max(2, 0.005 * asked)) {
      const where: string | undefined = sections.get(cut[name] ?? name);
      wrong.push(`${name}: ${asked.toFixed(1)} asked, ${value.toFixed(1)} read, ${(value - asked).toFixed(1)} mm` +
        (where ? ` (${where})` : ""));
    }
  }
  assert.deepEqual(wrong, []);
});

describe.each([
  ["the average woman", HUMAN_TEST_PEOPLE.averageWoman.params],
  ["the large man", HUMAN_TEST_PEOPLE.largeMan.params],
] satisfies [string, IAutoMovieHumanParameters][])("the skin of %s follows the width over the shoulders where the bones are not stated", (_, person): void => {
  const readSurface = (
    params: IAutoMovieHumanParameters,
    packed: ReturnType<typeof prepareHumanMasterPackedSurface>,
  ): number => {
    const { positions, indices } = packed.mesh;
    return readHumanShoulderWidth({
      positions, indices, joints: humanCanonicalJointsOf(params), stated: humanBodyAnatomyResolve(params),
    });
  };
  const read = (anatomy: IAutoMovieHumanParameters["body"]["anatomy"]): number => {
    const params: IAutoMovieHumanParameters = { ...person, body: { ...person.body, anatomy } };
    const result: ReturnType<typeof prepareHumanSkinSurface> = prepareHumanSkinSurface(createRegisteredHumanSurvey({ params }));
    assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
    return readSurface(params, result.value);
  };
  const { acrossBackShoulderWidth: _none, biacromialBreadth: _bones, ...anatomy } = person.body.anatomy;
  const unstatedParams: IAutoMovieHumanParameters = { ...person, body: { ...person.body, anatomy } };
  let usual: number;
  let narrow: number;

  // Stage each full skin build in its own hook/test so no single step exceeds HANG_LIMIT_MS (120 s).
  beforeAll((): void => {
    assert.equal(humanBodyAnatomyResolve(unstatedParams).acrossBackShoulderWidth, undefined);
    usual = readSurface(unstatedParams, prepareHumanMasterPackedSurface({ params: unstatedParams }));
  }, 120_000);

  beforeAll((): void => {
    narrow = read({ ...anatomy, acrossBackShoulderWidth: usual - 20 });
  }, 120_000);

  test("the narrower and wider asked shoulder widths separate by the 40 mm span", (): void => {
    // How the breadth of the bones follows the width is an estimate, so two widths are compared.
    const wide: number = read({ ...anatomy, acrossBackShoulderWidth: usual + 20 });
    assert.ok(Math.abs(wide - narrow - 40) <= Math.max(2, 0.005 * usual), `40 mm asked, ${wide - narrow} read`);
  });
});

test("the mouth of every person opens in one rim between lips that touch", (): void => {
  for (const params of [undefined, F1_PARAMETERS]) {
    const packed = params === undefined
      ? getDefaultSurface()
      : prepareHumanMasterPackedSurface({ params });
    const { mesh: { positions, indices, coordinates, owners } } = packed;
    // The reader refuses a rim of several loops.
    const sides: Int8Array = readHumanMouthRimSides(Array.from(indices), coordinates, owners, positions);
    const [upper, lower]: (readonly [across: number, up: number])[][] = [1, -1].map((side) => Array.from(sides.keys())
      .filter((v) => sides[v] === side && Math.abs(positions[3 * v + 2]!) < 0.01)
      .map((v) => [positions[3 * v + 2]!, positions[3 * v + 1]!] as const).sort((a, b) => a[0] - b[0]));
    assert.ok(upper!.length > 4 && lower!.length > 4, `${upper!.length} and ${lower!.length} places of the rim`);
    // The line between the lips is a curve, so both are read at one place across.
    const gaps: number[] = upper!.flatMap(([across, up]) => {
      const next: number = lower!.findIndex(([at]) => at > across);
      if (next < 1) return [];
      const [[from, low], [to, high]] = [lower![next - 1]!, lower![next]!];
      return [up - low - (high - low) * (across - from) / (to - from)];
    });
    assert.ok(gaps.length > 4 && Math.min(...gaps) > 0, `The closed lips cross by ${-1000 * Math.min(...gaps)} mm.`);
    const mean: number = gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length;
    assert.ok(mean < 0.0005, `The closed lips stand ${1000 * mean} mm apart.`);
  }
});

/** Every edge of a closed skin runs once each way. */
function assertClosed(indices: Uint32Array): void {
  const edges: Map<string, number> = new Map();
  for (let i = 0; i < indices.length; i += 3)
    for (let k = 0; k < 3; ++k) {
      const [a, b] = [indices[i + k]!, indices[i + (k + 1) % 3]!];
      const key: string = `${Math.min(a, b)}:${Math.max(a, b)}`;
      edges.set(key, (edges.get(key) ?? 0) + (a < b ? 1 : -1));
    }
  assert.ok([...edges.values()].every((count) => count === 0));
}
