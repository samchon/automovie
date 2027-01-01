import type {
  IAutoMovieModelPlace,
  IAutoMovieModelProducts,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { comparePartPhysics } from "./comparePartPhysics";

const empty: Parameters<typeof comparePartPhysics>[0] = {
  key: "coin", owner: "AC36", target: "coin",
  lowProps: null, highProps: null,
  lowJoints: [], highJoints: [],
  lowSites: [], highSites: [],
  lowSolids: {}, highSolids: {},
};

const frame = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

test("detects a doubled coin inertia and a small change of a heavy one", () => {
  const mass = 0.00567;
  const radius = 0.01213;
  const polar = mass * radius * radius / 2;
  const properties = (zz: number) => ({
    mass, centerOfMass: frame.translation,
    inertia: { xx: zz / 2, yy: zz / 2, zz, xy: 0, xz: 0, yz: 0 },
  });
  for (const [low, high] of [[polar, 2 * polar], [100, 100.000002]] as const) {
    const lowProps = properties(low);
    const highProps = { ...lowProps, inertia: { ...lowProps.inertia, zz: high } };
    assert.deepEqual(comparePartPhysics({ ...empty, lowProps, highProps: lowProps }), []);
    const findings = comparePartPhysics({ ...empty, lowProps, highProps });
    assert.deepEqual(findings.map(({ kind }) => kind), ["mass-mismatch"]);
    assert.match(findings[0]!.detail, /inertia\.zz/);
  }
});

test("reports a small change of mass or site", () => {
  const props = {
    mass: 2, centerOfMass: frame.translation,
    inertia: { xx: 1, yy: 1, zz: 1, xy: 0, xz: 0, yz: 0 },
  };
  const site = { id: "grip", frame, extent: null };
  const compare = (change: Partial<typeof empty>) => comparePartPhysics({
    ...empty, lowProps: props, highProps: props, lowSites: [site], highSites: [site], ...change,
  }).map(({ kind }) => kind);
  assert.deepEqual(compare({}), []);
  assert.deepEqual(compare({ highProps: { ...props, mass: 2 + 5e-7 } }), ["mass-mismatch"]);
  assert.deepEqual(compare({
    highSites: [{ ...site, frame: { ...frame, translation: { x: 5e-7, y: 0, z: 0 } } }],
  }), ["sites-mismatch"]);
  // A zero keeps its sign: -0 and +0 are different values.
  assert.deepEqual(compare({
    highSites: [{ ...site, frame: { ...frame, translation: { x: -0, y: 0, z: 0 } } }],
  }), ["sites-mismatch"]);
});

test("compares finding values structurally with signed zero and missing keys", () => {
  const finding = (value: unknown) =>
    ({ severity: "warning" as const, kind: "range", path: "$.root", value, reason: "reason" });
  const compare = (low: unknown, high: unknown) =>
    comparePartPhysics({ ...empty, lowFindings: [finding(low)], highFindings: [finding(high)] }).map(({ kind }) => kind);
  assert.deepEqual(compare({ x: 0, y: [1, 2] }, { x: 0, y: [1, 2] }), []);
  assert.deepEqual(compare({ x: 0 }, { x: -0 }), ["findings-mismatch"]);
  assert.deepEqual(compare({ x: undefined }, {}), ["findings-mismatch"]);
  assert.deepEqual(compare([0, { a: -0 }], [0, { a: 0 }]), ["findings-mismatch"]);
});

test("reports findings that one detail lacks or tells in another order", () => {
  const [loose, thin] = ["loose", "thin"].map((reason) =>
    ({ severity: "warning", kind: "range", path: "$.root", value: 1, reason }) as const);
  const compare = (highFindings: (typeof empty)["highFindings"]) =>
    comparePartPhysics({ ...empty, lowFindings: [loose!, thin!], highFindings }).map(({ detail }) => detail);
  assert.deepEqual(compare([loose!, thin!]), []);
  assert.match(compare([thin!, loose!])[0]!, /^finding\[0\] /);
  assert.match(compare([loose!])[0]!, /^finding\[1\] .* vs high=none$/);
});

test("detects joint attachment and motion changes with identical axes and rest frames", () => {
  const joint: IAutoMovieModelProducts.IJoint = {
    id: "turn", kind: "hinge", parent: null, rest: frame, parts: ["coin"],
    axes: [{ channel: "spin", unit: "deg", direction: { x: 0, y: 0, z: 1 }, range: null }],
  };
  const compare = (other: IAutoMovieModelProducts.IJoint) =>
    comparePartPhysics({ ...empty, lowJoints: [joint], highJoints: [other] }).map(({ kind }) => kind);
  assert.deepEqual(compare({ ...joint, parts: ["coin"] }), []);
  assert.deepEqual(compare({ ...joint, parent: "arm" }), ["joints-mismatch"]);
  assert.deepEqual(compare({ ...joint, parts: ["arm"] }), ["joints-mismatch"]);
  assert.deepEqual(compare({ ...joint, motion: { type: "axes", axes: [] } }), ["joints-mismatch"]);
});

test("keeps the lexical site error and pairs repeated names in source order", () => {
  const site = { id: "grip", frame, extent: null };
  const other = { ...site, rides: "arm" };
  const tip = { ...site, id: "tip" };
  const lowSites = [tip, site, other];
  const compare = (highSites: IAutoMovieModelPlace[]) =>
    comparePartPhysics({ ...empty, lowSites, highSites }).map(({ detail }) => detail);
  assert.deepEqual(compare([site, other, tip]), []);
  assert.deepEqual(compare([other, site, tip]), ["site grip carrier differs"]);
  assert.deepEqual(compare([site, tip, { ...site, id: "pad" }]), ["site[1] id differs: low=grip vs high=pad"]);
});

test("detects a changed site carrier even when the frame at rest matches", () => {
  const site = { id: "grip", frame, extent: null };
  for (const change of [{ rides: "arm" }, { materialPart: "coin" }, { load: 1 }, { gate: "lid" }]) {
    const findings = comparePartPhysics({
      ...empty, lowSites: [site], highSites: [{ ...site, ...change }],
    });
    assert.deepEqual(findings.map(({ kind }) => kind), ["sites-mismatch"]);
  }
});

for (const count of [8, 16])
  test(`compares ${count} sites in either order without sorting equal sets`, () => {
    let reads = 0;
    const sites = (): IAutoMovieModelPlace[] => Array.from({ length: count }, (_, i) => ({
      get id() {
        ++reads;
        return `mount${i}`;
      },
      frame, extent: null,
    }));
    const lowSites = sites();
    const highSites = sites().reverse();
    const compare = () => comparePartPhysics({ ...empty, lowSites, highSites });
    assert.deepEqual(compare(), []);
    assert.ok(reads <= 4 * count, `${reads} site id reads`);
    highSites[0] = { ...highSites[0]!, rides: "other" };
    highSites[count - 1] = { ...highSites[count - 1]!, materialPart: "other" };
    assert.match(compare()[0]!.detail, /site mount0 /);
    highSites[count - 1] = lowSites[0]!;
    assert.match(compare()[0]!.detail, new RegExp(`site mount${count - 1} `));
  });

const ball: IAutoMoviePhysicalShape = {
  kind: "sphere",
  id: "ball",
  radius: 1,
  material: "wood",
  transform: {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
};

for (const count of [8, 16])
  test(`matches ${count} links in either order and reports the first differing key`, () => {
    const keys = Array.from({ length: count }, (_, i) => `link${i}`);
    const lowSolids = Object.fromEntries(keys.map((key) => [key, [ball]]).reverse());
    const highSolids = Object.fromEntries(keys.map((key) => [key, [ball]]));
    const compare = () => comparePartPhysics({
      key: "ball",
      owner: "AC14",
      target: "ball",
      lowProps: null,
      highProps: null,
      lowJoints: [],
      highJoints: [],
      lowSites: [],
      highSites: [],
      lowSolids,
      highSolids,
    }).map(({ detail }) => detail);
    assert.deepEqual(compare(), []);
    highSolids.link7 = [];
    highSolids.link2 = [{ ...ball, radius: 2 }];
    assert.deepEqual(compare(), ["solids[link2][0] (sphere) differs between low and high"]);
    delete highSolids.link2;
    highSolids.extra = [ball];
    assert.deepEqual(compare(), [`solid link keys differ: low=${count} vs high=${count}`]);
  });
