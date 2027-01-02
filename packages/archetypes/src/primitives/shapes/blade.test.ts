import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieModelDraw,
  IAutoMoviePart,
  IAutoMoviePartUse,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypePart } from "../assembly";
import { AutoMovieArchetypeBlade } from "./AutoMovieArchetypeBlade";
import { AutoMovieArchetypeTaper } from "./AutoMovieArchetypeTaper";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import type { IPartProducts } from "../../internal/test/part-changes/IPartProducts";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";

type ProductSite = NonNullable<IPartProducts["sites"]>[number];

const compiler = new AutoMovieCompiler();

afterAll((): void => {
  compiler.close();
});

const MATTER = { material: "wood", weight: { type: "density", kgPerM3: 1 } } as const;

function findSite(product: IPartProducts, id: string): ProductSite {
  const site = product.sites?.find((one) => one.id === id);
  assert.ok(site, id);
  return site;
}

function siteDirection(
  site: ProductSite,
  axis: { readonly x: number; readonly y: number; readonly z: number },
): [number, number, number] {
  const vector = AutoMovieGeometryQuaternion.rotateVector(site.frame.rotation, axis);
  return [vector.x, vector.y, vector.z];
}

function portDirection(product: IPartProducts, id: string): [number, number, number] {
  const frame = product.ports?.[id];
  assert.ok(frame, id);
  const [x, y, z, w] = frame.xyzw;
  const vector = AutoMovieGeometryQuaternion.rotateVector({ x, y, z, w }, { x: 0, y: 1, z: 0 });
  return [vector.x, vector.y, vector.z];
}

function volumeOf(part: IAutoMoviePart | IAutoMoviePartUse, label: string): IPartProducts {
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, [], label);
  assert.ok(product.weight !== null, `${label} has no mass`);
  return product;
}

function lineSpan(product: IPartProducts, id: string): number {
  const site = findSite(product, id);
  const surface = site.surface;
  assert.ok(surface?.type === "line", id);
  const xs = surface.points.map((point) => point.x);
  return Math.max(...xs) - Math.min(...xs);
}

test("blade single volume with edge thickness and ridge", (): void => {
  const plain = volumeOf(
    AutoMovieArchetypeBlade.single({
      matter: MATTER,
      stations: [
        { y: 0, edge: 0.03, spine: -0.01, thickness: 0.004 },
        { y: 0.2, edge: 0.03, spine: -0.01, thickness: 0.004 },
      ],
    }),
    "blade single plain",
  );
  assertNear(plain.weight!.mass, 0.000016, "blade single volume");
  assertTriple(plain.ports!.base!.xyz, [0, 0, 0], "blade base at shoulder");
  assertTriple(portDirection(plain, "base"), [0, 1, 0], "blade base faces into blade");

  const edged = volumeOf(
    AutoMovieArchetypeBlade.single({
      matter: MATTER,
      stations: [
        { y: 0, edge: 0.03, spine: -0.01, thickness: 0.004, edgeThickness: 0.002 },
        { y: 0.2, edge: 0.03, spine: -0.01, thickness: 0.004, edgeThickness: 0.002 },
      ],
    }),
    "blade single edged",
  );
  assertNear(edged.weight!.mass, 0.000024, "blade single edge-thickness volume");

  const ridged = volumeOf(
    AutoMovieArchetypeBlade.single({
      matter: MATTER,
      stations: [
        { y: 0, edge: 0.03, spine: -0.01, thickness: 0.004, ridge: 0.01, spineThickness: 0.002 },
        { y: 0.2, edge: 0.03, spine: -0.01, thickness: 0.004, ridge: 0.01, spineThickness: 0.002 },
      ],
    }),
    "blade single ridged",
  );
  assertNear(ridged.weight!.mass, 0.00002, "blade single ridge volume");

  const zeroEdge = volumeOf(
    AutoMovieArchetypeBlade.single({
      matter: MATTER,
      stations: [
        { y: 0, edge: 0.03, spine: -0.01, thickness: 0.004, edgeThickness: 0.002 },
        { y: 0.2, edge: 0.03, spine: -0.01, thickness: 0.004, edgeThickness: 0 },
      ],
    }),
    "blade single zero edge",
  );
  assertNear(zeroEdge.weight!.mass, 0.000064 / 3, "blade single zero edgeThickness volume");
});

test("blade single and double volumes and centres across ridge", (): void => {
  const single = volumeOf(
    AutoMovieArchetypeBlade.single({
      matter: MATTER,
      stations: [
        { y: 0, edge: 0.03, spine: -0.01, thickness: 0.004 },
        { y: 0.2, edge: 0.03, spine: -0.01, thickness: 0.004 },
      ],
    }),
    "blade single centre",
  );
  const double = volumeOf(
    AutoMovieArchetypeBlade.double({
      matter: MATTER,
      stations: [
        { y: 0, edge: 0.03, back: -0.01, thickness: 0.004 },
        { y: 0.2, edge: 0.03, back: -0.01, thickness: 0.004 },
      ],
    }),
    "blade double centre",
  );
  assertNear(single.weight!.mass, 0.000016, "single volume");
  assertNear(double.weight!.mass, 0.000016, "double volume");
  assertNear(single.weight!.centerOfMass.z, 0.01 / 3, "single centre");
  assertNear(double.weight!.centerOfMass.z, 0.01, "double centre");

  const midpoint = volumeOf(
    AutoMovieArchetypeBlade.double({
      matter: MATTER,
      stations: [
        { y: 0, edge: 0.03, back: -0.01, thickness: 0.004, ridge: 0.01 },
        { y: 0.2, edge: 0.03, back: -0.01, thickness: 0.004, ridge: 0.01 },
      ],
    }),
    "blade double midpoint ridge",
  );
  assertNear(midpoint.weight!.mass, 0.000016, "midpoint ridge volume");
  assertNear(midpoint.weight!.centerOfMass.z, 0.01, "midpoint ridge centre");

  const forward = volumeOf(
    AutoMovieArchetypeBlade.double({
      matter: MATTER,
      stations: [
        { y: 0, edge: 0.03, back: -0.01, thickness: 0.004, ridge: 0.02 },
        { y: 0.2, edge: 0.03, back: -0.01, thickness: 0.004, ridge: 0.02 },
      ],
    }),
    "blade double forward ridge",
  );
  assertNear(forward.weight!.mass, 0.000016, "forward ridge volume");
  assertNear(forward.weight!.centerOfMass.z, 0.04 / 3, "forward ridge centre");
});

test("blade curved edge and falseEdge sites project to surfaces", (): void => {
  const single = volumeOf(
    AutoMovieArchetypeBlade.single({
      matter: MATTER,
      stations: [
        { y: 0, edge: 0.03, spine: -0.01, thickness: 0.004, edgeThickness: 0.002 },
        { y: 0.1, edge: 0.05, spine: -0.01, thickness: 0.004, edgeThickness: 0.002 },
        { y: 0.2, edge: 0.03, spine: -0.01, thickness: 0.004, edgeThickness: 0.002 },
      ],
    }),
    "blade single curved",
  );
  const edge = findSite(single, "edge");
  assertTriple(
    [edge.frame.translation.x, edge.frame.translation.y, edge.frame.translation.z],
    [0, 0.1, 0.05],
    "curved single edge surface",
    1e-6,
  );
  assertTriple(siteDirection(edge, { x: 0, y: 1, z: 0 }), [0, 0, 1], "edge outward");
  assertTriple(siteDirection(edge, { x: 1, y: 0, z: 0 }), [0, 1, 0], "edge toward tip");
  assertNear(lineSpan(single, "edge"), 0.2, "edge length");
  const tip = findSite(single, "tip");
  assert.ok(Math.abs(tip.frame.translation.y - 0.2) <= 1e-6, "tip at farthest +Y");
  assertTriple(siteDirection(tip, { x: 0, y: 1, z: 0 }), [0, 1, 0], "tip outward");

  const double = volumeOf(
    AutoMovieArchetypeBlade.double({
      matter: MATTER,
      stations: [
        { y: 0, edge: 0.03, back: -0.01, thickness: 0.004, edgeThickness: 0.002 },
        { y: 0.1, edge: 0.05, back: -0.03, thickness: 0.004, edgeThickness: 0.002 },
        { y: 0.2, edge: 0.03, back: -0.01, thickness: 0.004, edgeThickness: 0.002 },
      ],
    }),
    "blade double curved",
  );
  const doubleEdge = findSite(double, "edge");
  const falseEdge = findSite(double, "falseEdge");
  assertTriple(
    [doubleEdge.frame.translation.x, doubleEdge.frame.translation.y, doubleEdge.frame.translation.z],
    [0, 0.1, 0.05],
    "double edge surface",
    1e-6,
  );
  assertTriple(
    [falseEdge.frame.translation.x, falseEdge.frame.translation.y, falseEdge.frame.translation.z],
    [0, 0.1, -0.03],
    "double falseEdge surface",
    1e-6,
  );
  assertTriple(siteDirection(doubleEdge, { x: 0, y: 1, z: 0 }), [0, 0, 1], "edge outward");
  assertTriple(siteDirection(falseEdge, { x: 0, y: 1, z: 0 }), [0, 0, -1], "falseEdge faces other way");
  assertTriple(siteDirection(falseEdge, { x: 1, y: 0, z: 0 }), [0, 1, 0], "falseEdge toward tip");
  assertNear(lineSpan(double, "edge"), 0.2, "double edge length");
  assertNear(lineSpan(double, "falseEdge"), 0.2, "double falseEdge length");
});

test("blade single composes with a taper square handle", (): void => {
  const handle = AutoMovieArchetypeTaper.square({
    matter: MATTER,
    stations: [
      { y: 0, width: 0.03, depth: 0.02 },
      { y: 0.12, width: 0.035, depth: 0.025 },
    ],
    handles: { grip: { at: 0.06, length: 0.1, radius: 0.02, palm: [0, 0, 1] } },
  });
  const blade = AutoMovieArchetypeBlade.single({
    matter: MATTER,
    stations: [
      { y: 0, edge: 0.03, spine: -0.01, thickness: 0.004 },
      { y: 0.2, edge: 0.03, spine: -0.01, thickness: 0.004 },
    ],
  });
  const assembly = AutoMovieArchetypePart.assemble({
    base: "handle",
    uses: { handle: AutoMovieArchetypePart.use(handle), blade: AutoMovieArchetypePart.use(blade) },
    joins: {
      mount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("handle", "top"), AutoMovieArchetypePart.ref("blade", "base")),
    },
    ports: { base: AutoMovieArchetypePart.ref("handle", "base") },
    sites: { grip: AutoMovieArchetypePart.ref("handle", "grip") },
  });
  const product = readPartProducts(compiler, assembly);
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null && product.weight.mass > 0);
});

test("blade single reports its source station out of order and keeps a valid double sibling", (): void => {
  const bad = AutoMovieArchetypeBlade.single({
    matter: MATTER,
    stations: [
      { y: 0.2, edge: 0.03, spine: -0.01, thickness: 0.004 },
      { y: 0.1, edge: 0.03, spine: -0.01, thickness: 0.004 },
    ],
  });
  const good = AutoMovieArchetypeBlade.double({
    matter: { material: "wood", weight: { type: "measured", kg: 1 } },
    stations: [
      { y: 0, edge: 0.03, back: -0.01, thickness: 0.004 },
      { y: 0.2, edge: 0.03, back: -0.01, thickness: 0.004 },
    ],
  });
  const result = readPartProducts(compiler, AutoMovieArchetypePart.assemble({
    base: "good",
    uses: { good: AutoMovieArchetypePart.use(good), bad: AutoMovieArchetypePart.use(bad) },
    joins: { mount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("good", "base"), AutoMovieArchetypePart.ref("bad", "base")) },
  }));
  const faults = result.errors
    .filter(({ kind, path }) =>
      kind === "range" && /^\$\.root\.uses\.bad\.(?:stations\[\d+\]\.y|floor)$/.test(path))
    .map(({ path, value }) => [path, value]);
  assert.deepEqual(faults, [["$.root.uses.bad.stations[1].y", 0.1]]);
  assert.deepEqual(result.errors.filter(({ kind }) => kind === "reference"), []);
  assert.deepEqual(result.errors.filter(({ path }) => path.startsWith("$.root.uses.good")), []);
  assert.ok(
    Object.entries(result.masses ?? {}).some(([id, mass]) =>
      id.includes("good") && Math.abs(mass - 1) <= 1e-9),
    "valid double sibling is compiled",
  );
});

test("blade fuller recesses both faces symbolically without changing its ports", (): void => {
  const plain = AutoMovieArchetypeBlade.single({
    matter: MATTER,
    stations: [
      { y: 0, edge: 0.02, spine: -0.02, thickness: 0.004, edgeThickness: 0.004 },
      { y: 0.2, edge: 0.02, spine: -0.02, thickness: 0.004, edgeThickness: 0.004 },
    ],
  });
  const fullered = AutoMovieArchetypeBlade.single({
    matter: MATTER,
    stations: [
      { y: 0, edge: 0.02, spine: -0.02, thickness: 0.004, edgeThickness: 0.004 },
      { y: 0.2, edge: 0.02, spine: -0.02, thickness: 0.004, edgeThickness: 0.004 },
    ],
    fuller: {
      place: 0,
      width: { dimension: "grooveWidth" },
      depth: { dimension: "grooveDepth" },
    },
  });
  const draw: IAutoMovieModelDraw = {
    family: "blade-fuller-symbolic",
    units: { grooveWidth: "", grooveDepth: "" },
    fixed: { grooveWidth: 0.5, grooveDepth: 0.5 },
  };
  const base = volumeOf(plain, "blade plain rectangular");
  const result = volumeOf(AutoMovieArchetypePart.use(fullered, { draw }), "blade fuller symbolic");
  assertNear(base.weight!.mass, 0.000032, "plain rectangular blade volume");
  assertNear(result.weight!.mass, 0.000028, "fullered blade volume");
  assert.deepEqual(result.ports, base.ports);
  assert.deepEqual(result.sites, base.sites);
  assert.notDeepEqual(result.weight!.inertia, base.weight!.inertia);
});

test("blade fuller runout fades to the original profile at the last station", (): void => {
  const fullered = AutoMovieArchetypeBlade.single({
    matter: MATTER,
    stations: [
      { y: 0, edge: 0.02, spine: -0.02, thickness: 0.004, edgeThickness: 0.004 },
      { y: 0.2, edge: 0.02, spine: -0.02, thickness: 0.004, edgeThickness: 0.004 },
    ],
    fuller: { place: 0, width: 0.5, depth: 0.5, full: 0, ends: 1 },
  });
  const result = volumeOf(fullered, "blade fuller runout");
  assertNear(result.weight!.mass, 0.00003, "blade runout removes half the groove volume");
});

test("blade fuller retains an off-centre ridge and a ridge on the shoulder", (): void => {
  const offCentre = volumeOf(
    AutoMovieArchetypeBlade.double({
      matter: MATTER,
      stations: [
        { y: 0, edge: 0.02, back: -0.02, thickness: 0.004 },
        { y: 0.2, edge: 0.02, back: -0.02, thickness: 0.004 },
      ],
      fuller: { place: 0.25, width: 0.2, depth: 0.5 },
    }),
    "blade fuller off-centre ridge",
  );
  assertNear(offCentre.weight!.mass, 0.0000152, "off-centre fuller volume");
  const shoulderRidge = volumeOf(
    AutoMovieArchetypeBlade.double({
      matter: MATTER,
      stations: [
        { y: 0, edge: 0.02, back: -0.02, thickness: 0.004, ridge: 0 },
        { y: 0.2, edge: 0.02, back: -0.02, thickness: 0.004, ridge: 0 },
      ],
      fuller: { place: 0.2, width: 0.4, depth: 0.5 },
    }),
    "blade fuller ridge on shoulder",
  );
  assertNear(shoulderRidge.weight!.mass, 0.00001408, "shoulder-ridge fuller volume");
});

test("blade fuller compiles in mirrored and rotated occurrences", (): void => {
  const blade = AutoMovieArchetypeBlade.single({
    matter: MATTER,
    stations: [
      { y: 0, edge: 0.02, spine: -0.02, thickness: 0.004, edgeThickness: 0.004 },
      { y: 0.2, edge: 0.02, spine: -0.02, thickness: 0.004, edgeThickness: 0.004 },
    ],
    fuller: { place: 0, width: 0.5, depth: 0.5 },
  });
  const mirrored = AutoMovieArchetypePart.assemble({
    base: "rig",
    uses: {
      rig: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
        mount: {
          frame: { type: "turns", xyz: [0, 0, 0], turns: [] },
          accepts: "both",
        },
      })),
      blade: AutoMovieArchetypePart.use(blade, { mirror: "x" }),
    },
    joins: { mount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "mount"), AutoMovieArchetypePart.ref("blade", "base")) },
  });
  const reflected = volumeOf(mirrored, "mirrored blade fuller");
  assertNear(reflected.weight!.mass, 0.000028, "mirrored fuller volume");
  const rotated = AutoMovieArchetypePart.assemble({
    base: "rig",
    uses: {
      rig: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
        mount: {
          frame: {
            type: "turns",
            xyz: [0, 0, 0],
            turns: [{ axis: "z", degrees: 90 }],
          },
          accepts: "both",
        },
      })),
      blade: AutoMovieArchetypePart.use(blade),
    },
    joins: { mount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "mount"), AutoMovieArchetypePart.ref("blade", "base")) },
  });
  const turned = volumeOf(rotated, "rotated blade fuller");
  assertNear(turned.bounds!.size.x, 0.2, "rotated blade length lies along X");
  assertNear(turned.bounds!.size.y, 0.004, "rotated blade thickness lies along Y");
});

test("blade double reports its source station out of order and keeps a valid single sibling", (): void => {
  const bad = AutoMovieArchetypeBlade.double({
    matter: MATTER,
    stations: [
      { y: 0.2, edge: 0.03, back: -0.01, thickness: 0.004 },
      { y: 0.1, edge: 0.03, back: -0.01, thickness: 0.004 },
    ],
  });
  const good = AutoMovieArchetypeBlade.single({
    matter: { material: "wood", weight: { type: "measured", kg: 1 } },
    stations: [
      { y: 0, edge: 0.03, spine: -0.01, thickness: 0.004 },
      { y: 0.2, edge: 0.03, spine: -0.01, thickness: 0.004 },
    ],
  });
  const result = readPartProducts(compiler, AutoMovieArchetypePart.assemble({
    base: "good",
    uses: { good: AutoMovieArchetypePart.use(good), bad: AutoMovieArchetypePart.use(bad) },
    joins: { mount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("good", "base"), AutoMovieArchetypePart.ref("bad", "base")) },
  }));
  const faults = result.errors
    .filter(({ kind, path }) =>
      kind === "range" && /^\$\.root\.uses\.bad\.(?:stations\[\d+\]\.y|floor)$/.test(path))
    .map(({ path, value }) => [path, value]);
  assert.deepEqual(faults, [["$.root.uses.bad.stations[1].y", 0.1]]);
  assert.deepEqual(result.errors.filter(({ kind }) => kind === "reference"), []);
  assert.deepEqual(result.errors.filter(({ path }) => path.startsWith("$.root.uses.good")), []);
  assert.ok(
    Object.entries(result.masses ?? {}).some(([id, mass]) =>
      id.includes("good") && Math.abs(mass - 1) <= 1e-9),
    "valid single sibling is compiled",
  );
});
