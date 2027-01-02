import type { IAutoMovieArchetypeSolid } from "./IAutoMovieArchetypeSolid";
import { AutoMovieArchetypeSoundAbsorption } from "../physics/AutoMovieArchetypeSoundAbsorption";
import { AutoMovieArchetypeUnits } from "../physics/AutoMovieArchetypeUnits";
import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMoviePartLeaf } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypePart } from "../assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeTurned } from "./AutoMovieArchetypeTurned";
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

function patchRadius(product: IPartProducts, id: string): number {
  const site = findSite(product, id);
  const surface = site.surface;
  assert.ok(surface?.type === "patch", id);
  let radius: number | undefined;
  for (const corner of surface.outline) {
    const distance: number = Math.hypot(corner.x, corner.z);
    radius ??= distance;
    assert.ok(Math.abs(distance - radius) <= 1e-9, `${id} is round`);
  }
  assert.ok(radius !== undefined, id);
  return radius;
}

function rimRadius(product: IPartProducts, id: string): { radius: number; tube: number } {
  const site = findSite(product, id);
  const surface = site.surface;
  assert.ok(surface?.type === "line", id);
  let radius: number | undefined;
  for (const point of surface.points) {
    const distance: number = Math.hypot(point.x, point.z);
    radius ??= distance;
    assert.ok(Math.abs(distance - radius) <= 1e-9, `${id} is round`);
  }
  assert.ok(radius !== undefined, id);
  return { radius, tube: surface.radius };
}

function expectRoundVolume(
  part: IAutoMoviePartLeaf,
  exact: number,
  label: string,
): IPartProducts {
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, [], label);
  assert.ok(product.weight !== null, `${label} has no mass`);
  assert.ok(
    product.weight.mass >= 0.9798 * exact && product.weight.mass <= exact + 1e-12,
    `${label}: ${product.weight.mass} outside [${0.9798 * exact}, ${exact}]`,
  );
  return product;
}

test("turned vessel volume, floor control and ball on its floor", (): void => {
  const exact: number = Math.PI * (
    0.04 * 0.04 * 0.1 - 0.037 * 0.037 * 0.095
  );
  const vessel = AutoMovieArchetypeTurned.vessel({
    matter: MATTER,
    stations: [
      { y: 0, radius: 0.04 },
      { y: 0.1, radius: 0.04 },
    ],
    wall: 0.003,
    floor: 0.005,
  });
  const product = expectRoundVolume(vessel, exact, "turned vessel");
  assertNear(patchRadius(product, "rest"), 0.04, "rest radius");
  assertNear(patchRadius(product, "inside"), 0.037, "inside free radius");
  assertNear(patchRadius(product, "mouth"), 0.037, "mouth free radius");
  assertTriple(product.ports!.bottom!.xyz, [0, 0, 0], "vessel bottom port");
  assertTriple(portDirection(product, "bottom"), [0, -1, 0], "bottom faces down");
  assertTriple(product.ports!.rim!.xyz, [0, 0.1, 0], "vessel rim port");
  assertTriple(portDirection(product, "rim"), [0, 1, 0], "rim faces up");
  assertTriple(product.ports!.floor!.xyz, [0, 0.005, 0], "floor port");

  // The wall alone is an annulus: pi (0.04^2 - 0.037^2) (0.1) = 0.0000725708 m^3.
  // At density 1 kg/m^3 its mass is 0.0000725708 kg, about 0.0000726 kg.
  const wallExact: number = 0.0000725708;
  const wall = expectRoundVolume(
    AutoMovieArchetypeTurned.solid({
      matter: MATTER,
      stations: [
        { y: 0, radius: 0.04, bore: 0.037 },
        { y: 0.1, radius: 0.04, bore: 0.037 },
      ],
    }),
    wallExact,
    "turned solid wall without floor",
  );
  assert.ok(wall.weight!.mass < 0.8 * product.weight!.mass, "floor adds volume");

  const ball = AutoMovieArchetypeTurned.ball({ matter: MATTER, radius: 0.036 });
  const assembly = AutoMovieArchetypePart.assemble({
    base: "vessel",
    uses: { vessel: AutoMovieArchetypePart.use(vessel), ball: AutoMovieArchetypePart.use(ball) },
    joins: {
      seat: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("vessel", "floor"), AutoMovieArchetypePart.ref("ball", "base")),
    },
    ports: { base: AutoMovieArchetypePart.ref("vessel", "base") },
    sites: { inside: AutoMovieArchetypePart.ref("vessel", "inside") },
  });
  const seated = readPartProducts(compiler, assembly);
  assert.deepEqual(seated.errors, []);
  assert.ok(seated.bounds !== null);
  assert.ok(seated.bounds.min.y >= -1e-9, "floor at zero");
  assert.ok(seated.bounds.max.y <= 0.1 + 1e-9, "ball below rim");
});

test("turned vessel by rim turns its mouth down", (): void => {
  const stations = [
    { y: 0, radius: 0.04 },
    { y: 0.1, radius: 0.04 },
  ] as const;
  const rimmed = AutoMovieArchetypeTurned.vessel({
    matter: MATTER,
    stations,
    wall: 0.003,
    floor: 0.005,
    by: "rim",
  });
  const product = readPartProducts(compiler, rimmed);
  assert.deepEqual(product.errors, []);
  assertTriple(product.ports!.base!.xyz, [0, 0.1, 0], "base at rim");
  assertTriple(portDirection(product, "base"), [0, -1, 0], "base faces down");
  assertTriple(siteDirection(findSite(product, "mouth"), { x: 0, y: 1, z: 0 }), [0, 1, 0], "local mouth up");

  const upright = AutoMovieArchetypeTurned.vessel({ matter: MATTER, stations, wall: 0.003, floor: 0.005 });
  const control = readPartProducts(compiler, upright);
  assert.deepEqual(control.errors, []);
  assertTriple(control.ports!.base!.xyz, [0, 0, 0], "control base at foot");
  assertTriple(portDirection(control, "base"), [0, 1, 0], "control base faces up");
});

test("turned vessel flared inside, floor port and slanted grip", (): void => {
  const flared = AutoMovieArchetypeTurned.vessel({
    matter: MATTER,
    stations: [
      { y: 0, radius: 0.03 },
      { y: 0.1, radius: 0.05 },
    ],
    wall: 0.003,
    floor: 0.01,
    grips: { palm: { at: 0.05, toward: 0, width: 0.02, height: 0.04 } },
  });
  const product = readPartProducts(compiler, flared);
  assert.deepEqual(product.errors, []);
  assertNear(patchRadius(product, "inside"), 0.029, "flared inside radius");
  assertNear(patchRadius(product, "mouth"), 0.047, "flared mouth radius");
  assertTriple(product.ports!.floor!.xyz, [0, 0.01, 0], "flared floor port");
  const palm = findSite(product, "palm");
  assertTriple(
    [palm.frame.translation.x, palm.frame.translation.y, palm.frame.translation.z],
    [0.04, 0.05, 0],
    "slanted grip on outside",
    1e-6,
  );
  const normal = Math.hypot(1, 0.2);
  assertTriple(
    siteDirection(palm, { x: 0, y: 1, z: 0 }),
    [1 / normal, -0.2 / normal, 0],
    "grip normal square to wall",
    1e-6,
  );
  assertTriple(
    siteDirection(palm, { x: 1, y: 0, z: 0 }),
    [0.2 / normal, 1 / normal, 0],
    "grip along up the wall",
    1e-6,
  );

  const straight = AutoMovieArchetypeTurned.vessel({
    matter: MATTER,
    stations: [
      { y: 0, radius: 0.04 },
      { y: 0.1, radius: 0.04 },
    ],
    wall: 0.003,
    floor: 0.01,
    grips: { palm: { at: 0.05, toward: 0, width: 0.02, height: 0.04 } },
  });
  const control = readPartProducts(compiler, straight);
  assert.deepEqual(control.errors, []);
  const level = findSite(control, "palm");
  assertTriple(
    [level.frame.translation.x, level.frame.translation.y, level.frame.translation.z],
    [0.04, 0.05, 0],
    "straight grip on outside",
    1e-6,
  );
  assertTriple(
    siteDirection(level, { x: 0, y: 1, z: 0 }),
    [1, 0, 0],
    "straight grip level",
    1e-6,
  );
});

test("turned vessel bore wall radii and edge", (): void => {
  const stations = [
    { y: 0, radius: 0.02 },
    { y: 0.03, radius: 0.02 },
    { y: 0.05, radius: 0.015 },
  ] as const;
  const product = readPartProducts(
    compiler,
    AutoMovieArchetypeTurned.vessel({
      matter: MATTER,
      stations,
      wall: { bore: 0.01 },
      floor: 0.01,
    }),
  );
  assert.deepEqual(product.errors, []);
  assertNear(patchRadius(product, "inside"), 0.01, "bore inside radius");
  assertNear(patchRadius(product, "mouth"), 0.01, "bore mouth radius");
  const edge = rimRadius(product, "edge");
  assertNear(edge.radius, 0.0125, "edge middle radius");
  assertNear(edge.tube, 0.0025, "edge half thickness");

  const control = readPartProducts(
    compiler,
    AutoMovieArchetypeTurned.vessel({
      matter: MATTER,
      stations,
      wall: 0.005,
      floor: 0.01,
    }),
  );
  assert.deepEqual(control.errors, []);
  assertNear(patchRadius(control, "inside"), 0.015, "thickness inside radius");
  assertNear(patchRadius(control, "mouth"), 0.01, "thickness mouth radius");
});

test("turned vessel lips site follows rim angle", (): void => {
  const product = readPartProducts(
    compiler,
    AutoMovieArchetypeTurned.vessel({
      matter: MATTER,
      stations: [
        { y: 0, radius: 0.04 },
        { y: 0.1, radius: 0.04 },
      ],
      wall: 0.003,
      floor: 0.005,
      lips: { sip: 90 },
    }),
  );
  assert.deepEqual(product.errors, []);
  const sip = findSite(product, "sip");
  assertTriple(
    [sip.frame.translation.x, sip.frame.translation.y, sip.frame.translation.z],
    [0, 0.1, 0.0385],
    "lip on middle of rim",
    1e-6,
  );
  assertTriple(siteDirection(sip, { x: 0, y: 1, z: 0 }), [0, 1, 0], "lip up", 1e-6);
  assertTriple(siteDirection(sip, { x: 1, y: 0, z: 0 }), [-1, 0, 0], "lip along growing angle", 1e-6);
});

test("turned solid arc, bore, top mount and grip", (): void => {
  const full = AutoMovieArchetypeTurned.solid({
    matter: MATTER,
    stations: [
      { y: 0, radius: 0.04 },
      { y: 0.1, radius: 0.04 },
    ],
  });
  const exact: number = Math.PI * 0.04 * 0.04 * 0.1;
  const whole = expectRoundVolume(full, exact, "turned solid");
  const quarter = expectRoundVolume(
    AutoMovieArchetypeTurned.solid({
      matter: MATTER,
      stations: [
        { y: 0, radius: 0.04 },
        { y: 0.1, radius: 0.04 },
      ],
      arc: { from: 0, to: 90 },
    }),
    exact / 4,
    "turned solid quarter arc",
  );
  assert.ok(quarter.weight!.mass <= whole.weight!.mass / 4 + 1e-12);

  const annularExact: number = Math.PI * (0.04 * 0.04 - 0.02 * 0.02) * 0.1;
  const annular = expectRoundVolume(
    AutoMovieArchetypeTurned.solid({
      matter: MATTER,
      stations: [
        { y: 0, radius: 0.04, bore: 0.02 },
        { y: 0.1, radius: 0.04, bore: 0.02 },
      ],
    }),
    annularExact,
    "turned solid with bore",
  );
  assert.ok(annular.weight!.mass < 0.8 * whole.weight!.mass, "bore removes volume");

  const mounted = readPartProducts(
    compiler,
    AutoMovieArchetypeTurned.solid({
      matter: MATTER,
      stations: [
        { y: 0, radius: 0.04 },
        { y: 0.1, radius: 0.04 },
      ],
      by: "top",
      grips: { hold: { at: 0.06, length: 0.05, radius: 0.025 } },
    }),
  );
  assert.deepEqual(mounted.errors, []);
  assertTriple(mounted.ports!.base!.xyz, [0, 0.1, 0], "top-mounted base at top");
  assertTriple(portDirection(mounted, "base"), [0, -1, 0], "top-mounted base faces in");
  assertTriple(mounted.ports!.bottom!.xyz, [0, 0, 0], "bottom away from carrier");
  assertTriple(portDirection(mounted, "bottom"), [0, -1, 0], "bottom faces down");
  assertTriple(mounted.ports!.top!.xyz, [0, 0.1, 0], "top at upper end");
  assertTriple(portDirection(mounted, "top"), [0, 1, 0], "top faces up");
  const hold = findSite(mounted, "hold");
  assertTriple(
    [hold.frame.translation.x, hold.frame.translation.y, hold.frame.translation.z],
    [0, 0.06, 0],
    "grip middle",
  );
  assert.ok(hold.surface?.type === "line");
  assertNear(hold.surface.radius, 0.025, "grip radius");
});

test("turned ball mounts at bottom, middle and top", (): void => {
  const exact: number = (4 / 3) * Math.PI * 0.05 * 0.05 * 0.05;
  const product = expectRoundVolume(
    AutoMovieArchetypeTurned.ball({ matter: MATTER, radius: 0.05, by: "middle" }),
    exact,
    "turned ball",
  );
  assertTriple(product.ports!.base!.xyz, [0, 0, 0], "middle mount");
  assertTriple(product.ports!.bottom!.xyz, [0, -0.05, 0], "bottom port");
  assertTriple(portDirection(product, "bottom"), [0, -1, 0], "bottom faces down");
  assertTriple(product.ports!.top!.xyz, [0, 0.05, 0], "top port");
  assertTriple(portDirection(product, "top"), [0, 1, 0], "top faces up");

  const bottom = readPartProducts(compiler, AutoMovieArchetypeTurned.ball({ matter: MATTER, radius: 0.05 }));
  assert.deepEqual(bottom.errors, []);
  assertTriple(bottom.ports!.base!.xyz, [0, -0.05, 0], "bottom mount");
  assertTriple(portDirection(bottom, "base"), [0, 1, 0], "bottom mount faces in");
});

test("turned dome, cone, capsule and torus declare round solids with station ports", (): void => {
  const dome = readPartProducts(
    compiler,
    AutoMovieArchetypeTurned.dome({
      matter: MATTER,
      radii: { x: 0.2, y: 0.1, z: 0.3 },
      wall: 0.01,
      latitude: { from: -90, to: 90 },
    }),
  );
  assert.deepEqual(dome.errors, []);
  assert.ok(dome.bounds !== null && dome.weight !== null);
  assert.ok(Math.abs(dome.bounds.size.x - 0.4) <= 1e-3, `dome x extent ${dome.bounds.size.x}`);
  assert.ok(Math.abs(dome.bounds.size.y - 0.2) <= 1e-3, `dome y extent ${dome.bounds.size.y}`);
  assert.ok(Math.abs(dome.bounds.size.z - 0.6) <= 1e-3, `dome z extent ${dome.bounds.size.z}`);
  assert.ok(dome.weight.mass > 0, "dome has wall mass");
  assertTriple(dome.ports!.bottom!.xyz, [0, -0.1, 0], "dome bottom at lower latitude");
  assertTriple(dome.ports!.top!.xyz, [0, 0.1, 0], "dome top at upper latitude");
  assertTriple(portDirection(dome, "bottom"), [0, -1, 0], "dome bottom faces down");
  assertTriple(portDirection(dome, "top"), [0, 1, 0], "dome top faces up");

  const cone = expectRoundVolume(
    AutoMovieArchetypeTurned.cone({ matter: MATTER, radius: 0.1, height: 0.2 }),
    Math.PI * 0.1 * 0.1 * 0.2 / 3,
    "turned cone",
  );
  assertTriple(cone.ports!.top!.xyz, [0, 0.1, 0], "cone flat base at +height/2");
  assertTriple(cone.ports!.bottom!.xyz, [0, -0.1, 0], "cone apex at -height/2");
  assertTriple(portDirection(cone, "top"), [0, 1, 0], "cone base faces up");
  assertTriple(portDirection(cone, "bottom"), [0, -1, 0], "cone apex faces down");
  assertTriple(portDirection(cone, "base"), [0, -1, 0], "cone base mount faces into the cone");
  const apexMounted = readPartProducts(
    compiler,
    AutoMovieArchetypeTurned.cone({ matter: MATTER, radius: 0.1, height: 0.2, by: "apex" }),
  );
  assert.deepEqual(apexMounted.errors, []);
  assertTriple(portDirection(apexMounted, "base"), [0, 1, 0], "apex mount faces into the cone");

  const capsule = expectRoundVolume(
    AutoMovieArchetypeTurned.capsule({ matter: MATTER, radius: 0.05, height: 0.2 }),
    Math.PI * 0.05 * 0.05 * 0.2 + (4 / 3) * Math.PI * 0.05 * 0.05 * 0.05,
    "turned capsule",
  );
  assertTriple(capsule.ports!.bottom!.xyz, [0, -0.15, 0], "capsule bottom pole");
  assertTriple(capsule.ports!.top!.xyz, [0, 0.15, 0], "capsule top pole");
  assertTriple(portDirection(capsule, "top"), [0, 1, 0], "capsule top faces up");
  const middleCapsule = readPartProducts(
    compiler,
    AutoMovieArchetypeTurned.capsule({ matter: MATTER, radius: 0.05, height: 0.2, by: "middle" }),
  );
  assert.deepEqual(middleCapsule.errors, []);
  assertTriple(middleCapsule.ports!.base!.xyz, [0, 0, 0], "capsule middle mount");

  const torus = expectRoundVolume(
    AutoMovieArchetypeTurned.torus({ matter: MATTER, radius: 0.1, tube: 0.02 }),
    2 * Math.PI * Math.PI * 0.1 * 0.02 * 0.02,
    "turned torus",
  );
  assertTriple(torus.ports!.base!.xyz, [0, 0, 0], "torus base at ring middle");
  assertTriple(portDirection(torus, "base"), [0, 1, 0], "torus base faces along +Y");
});

test("turned new solids bind symbolic sizes and follow rotated and mirrored uses", (): void => {
  const literal = readPartProducts(
    compiler,
    AutoMovieArchetypeTurned.cone({ matter: MATTER, radius: 0.1, height: 0.2 }),
  );
  const symbolic = readPartProducts(
    compiler,
    AutoMovieArchetypePart.use(
      AutoMovieArchetypeTurned.cone({
        matter: MATTER,
        radius: { dimension: "radius" },
        height: { dimension: "height" },
      }),
      {
        draw: {
          family: "turned-symbolic",
          units: { radius: "m", height: "m" },
          fixed: { radius: 0.1, height: 0.2 },
        },
      },
    ),
  );
  assert.deepEqual(symbolic.errors, []);
  assert.ok(literal.weight !== null && symbolic.weight !== null);
  assertNear(symbolic.weight.mass, literal.weight.mass, "symbolic cone volume");

  const capsule = AutoMovieArchetypeTurned.capsule({ matter: MATTER, radius: 0.05, height: 0.2, by: "middle" });
  const turned = readPartProducts(
    compiler,
    AutoMovieArchetypePart.assemble({
      base: "rig",
      uses: {
        rig: AutoMovieArchetypePart.use(
          AutoMovieArchetypePart.frame({
            mount: {
              frame: { type: "turns", xyz: [0, 0, 0], turns: [{ axis: "x", degrees: 90 }] },
              accepts: "both",
            },
          }),
        ),
        capsule: AutoMovieArchetypePart.use(capsule),
      },
      joins: { mount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "mount"), AutoMovieArchetypePart.ref("capsule", "base")) },
      ports: { top: AutoMovieArchetypePart.ref("capsule", "top") },
    }),
  );
  assert.deepEqual(turned.errors, []);
  assertTriple(turned.ports!.top!.xyz, [0, 0, 0.15], "rotated capsule top follows its parent");

  const vessel = AutoMovieArchetypeTurned.vessel({
    matter: MATTER,
    stations: [{ y: 0, radius: 0.04 }, { y: 0.1, radius: 0.04 }],
    wall: 0.003,
    floor: 0.005,
    lips: { sip: 0 },
  });
  const mirrored = readPartProducts(
    compiler,
    AutoMovieArchetypePart.assemble({
      base: "rig",
      uses: {
        rig: AutoMovieArchetypePart.use(
          AutoMovieArchetypePart.frame({
            mount: {
              frame: { type: "turns", xyz: [0, 0, 0], turns: [] },
              accepts: "both",
            },
          }),
        ),
        vessel: AutoMovieArchetypePart.use(vessel, { mirror: "x" }),
      },
      joins: { mount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "mount"), AutoMovieArchetypePart.ref("vessel", "base")) },
      sites: { sip: AutoMovieArchetypePart.ref("vessel", "sip") },
    }),
  );
  assert.deepEqual(mirrored.errors, []);
  const sip = findSite(mirrored, "sip");
  assertNear(sip.frame.translation.x, -0.0385, "mirrored lip crosses X");
  assertNear(sip.frame.translation.z, 0, "mirrored lip stays on plane");
});

test("turned reports two independent faults and keeps a sibling ball", (): void => {
  const good = AutoMovieArchetypeTurned.ball({
    matter: { material: "wood", weight: { type: "measured", kg: 1 } },
    radius: 0.1,
  });
  const bad = AutoMovieArchetypeTurned.ball({
    matter: { material: "wood", weight: { type: "measured", kg: -1 } },
    radius: -0.1,
  });
  const assembly = AutoMovieArchetypePart.assemble({
    base: "good",
    uses: { good: AutoMovieArchetypePart.use(good), bad: AutoMovieArchetypePart.use(bad) },
    joins: { stacked: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("good", "top"), AutoMovieArchetypePart.ref("bad", "base")) },
    ports: { base: AutoMovieArchetypePart.ref("good", "base") },
  });
  const result = readPartProducts(compiler, assembly);
  const findings = result.errors
    .filter(({ kind, path }) =>
      kind === "range" &&
      (path.endsWith("element.shape.radius") || path.endsWith("element.weight.kg")),
    )
    .map(({ kind, path }) => [
      kind,
      path.endsWith("element.shape.radius") ? "element.shape.radius" : "element.weight.kg",
    ]);
  assert.deepEqual(findings, [
    ["range", "element.shape.radius"],
    ["range", "element.weight.kg"],
  ]);
  assert.ok(result.weight !== null && Math.abs(result.weight.mass - 1) <= 1e-9);
});

test("turned solid reports its source station out of order and keeps a valid vessel sibling", (): void => {
  const bad = AutoMovieArchetypeTurned.solid({
    matter: MATTER,
    stations: [
      { y: 0, radius: 0.04 },
      { y: 0.1, radius: 0.04 },
      { y: 0.05, radius: 0.03 },
      { y: 0.2, radius: 0.03 },
    ],
  });
  const good = AutoMovieArchetypeTurned.vessel({
    matter: { material: "wood", weight: { type: "measured", kg: 1 } },
    stations: [
      { y: 0, radius: 0.04 },
      { y: 0.1, radius: 0.04 },
    ],
    wall: 0.003,
    floor: 0.005,
  });
  const result = readPartProducts(compiler, AutoMovieArchetypePart.assemble({
    base: "good",
    uses: { good: AutoMovieArchetypePart.use(good), bad: AutoMovieArchetypePart.use(bad) },
    joins: { mount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("good", "rim"), AutoMovieArchetypePart.ref("bad", "base")) },
  }));
  const faults = result.errors
    .filter(({ kind, path }) =>
      kind === "range" && /^\$\.root\.(?:part\.)?uses\.bad\.(?:part\.)?element\.shape\.stations\[\d+\]\.y$/.test(path))
    .map(({ path, value }) => [path.replace(/\.part\./g, "."), value]);
  assert.deepEqual(faults, [["$.root.uses.bad.element.shape.stations[2].y", 0.05]]);
  assert.deepEqual(result.errors.filter(({ kind }) => kind === "reference"), []);
  assert.deepEqual(result.errors.filter(({ path }) => path.startsWith("$.root.uses.good")), []);
  const goodMass = Object.entries(result.masses ?? {})
    .filter(([id]) => id.includes("good"))
    .reduce((sum, [, mass]) => sum + mass, 0);
  assert.ok(
    Math.abs(goodMass - 1) <= 1e-9,
    `valid vessel sibling is compiled (${goodMass})`,
  );
});

test("turned vessel reports its source station out of order and keeps a valid solid sibling", (): void => {
  const bad = AutoMovieArchetypeTurned.vessel({
    matter: MATTER,
    stations: [
      { y: 0, radius: 0.04 },
      { y: 0.1, radius: 0.045 },
      { y: 0.05, radius: 0.03 },
    ],
    wall: 0.003,
    floor: 0.005,
  });
  const good = AutoMovieArchetypeTurned.solid({
    matter: { material: "wood", weight: { type: "measured", kg: 1 } },
    stations: [
      { y: 0, radius: 0.04 },
      { y: 0.1, radius: 0.04 },
    ],
  });
  const result = readPartProducts(compiler, AutoMovieArchetypePart.assemble({
    base: "good",
    uses: { good: AutoMovieArchetypePart.use(good), bad: AutoMovieArchetypePart.use(bad) },
    joins: { mount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("good", "top"), AutoMovieArchetypePart.ref("bad", "base")) },
  }));
  const faults = result.errors
    .filter(({ kind, path }) =>
      kind === "range" && /^\$\.root\.uses\.bad\.(?:stations\[\d+\]\.y|floor)$/.test(path))
    .map(({ path, value }) => [path, value]);
  assert.deepEqual(faults, [["$.root.uses.bad.stations[2].y", 0.05]]);
  assert.deepEqual(result.errors.filter(({ kind }) => kind === "reference"), []);
  assert.deepEqual(result.errors.filter(({ path }) => path.startsWith("$.root.uses.good")), []);
  assert.ok(
    Object.entries(result.masses ?? {}).some(([id, mass]) =>
      id.includes("good") && Math.abs(mass - 1) <= 1e-9),
    "valid solid sibling is compiled",
  );
});

test("one-foot wooden sphere binds a measured pound and its catalogued octave response", () => {
  const solid: IAutoMovieArchetypeSolid = {
    matter: { material: "wood", weight: { type: "measured", kg: 16 * AutoMovieArchetypeUnits.OUNCE } },
  };
  const sphere = AutoMovieArchetypeTurned.ball({ ...solid, radius: 6 * AutoMovieArchetypeUnits.INCH });
  const product = readPartProducts(compiler, sphere);
  assert.deepEqual(product.errors, []);
  assertNear(product.bounds!.size.x, 0.3048, "one foot");
  assertNear(product.weight!.mass, 0.45359237, "avoirdupois pound");
  const material = sphere.element.material;
  assert.equal(material, "wood");
  const surface: AutoMovieArchetypeSoundAbsorption.Surface | null | undefined =
    AutoMovieArchetypeSoundAbsorption.MATERIALS[material];
  assert.equal(surface, "woodenDoor");
  assert.deepEqual(AutoMovieArchetypeSoundAbsorption.SURFACES[surface].bands.map(({ hz, absorption }) => [hz, absorption]), [
    [125, 0.14], [250, 0.1], [500, 0.06], [1000, 0.08], [2000, 0.1], [4000, 0.1], [8000, 0.1],
  ]);
  assert.equal(AutoMovieArchetypeSoundAbsorption.MATERIALS.steel, null);
});

test("translated vessel floors use thickness from the first station and the local free radius", () => {
  for (const [upper, floorRadius, mouth] of [[0.05, 0.029, 0.047], [0.03, 0.027, 0.027], [0.02, 0.026, 0.017]] as const) {
    const part = AutoMovieArchetypeTurned.vessel({
      matter: MATTER,
      stations: [{ y: 0.2, radius: 0.03 }, { y: 0.3, radius: upper }],
      wall: 0.003,
      floor: 0.01,
    });
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertTriple(product.ports!.floor!.xyz, [0, 0.21, 0], "floor above foot");
    assertNear(patchRadius(product, "inside"), floorRadius, "bore at floor");
    assertNear(patchRadius(product, "mouth"), mouth, "opening at rim");
  }
});

test("turned vessel reports a floor above the second station and keeps a valid solid sibling", (): void => {
  const bad = AutoMovieArchetypeTurned.vessel({
    matter: MATTER,
    stations: [
      { y: 0, radius: 0.04 },
      { y: 0.1, radius: 0.04 },
    ],
    wall: 0.003,
    floor: 0.12,
  });
  const good = AutoMovieArchetypeTurned.solid({
    matter: { material: "wood", weight: { type: "measured", kg: 1 } },
    stations: [
      { y: 0, radius: 0.04 },
      { y: 0.1, radius: 0.04 },
    ],
  });
  const result = readPartProducts(compiler, AutoMovieArchetypePart.assemble({
    base: "good",
    uses: { good: AutoMovieArchetypePart.use(good), bad: AutoMovieArchetypePart.use(bad) },
    joins: { mount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("good", "top"), AutoMovieArchetypePart.ref("bad", "base")) },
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
    "valid solid sibling is compiled",
  );
});

test("turned vessel reports a floor level with the first station and keeps a valid solid sibling", (): void => {
  const bad = AutoMovieArchetypeTurned.vessel({
    matter: MATTER,
    stations: [
      { y: 0, radius: 0.04 },
      { y: 0.1, radius: 0.04 },
    ],
    wall: 0.003,
    floor: 0,
  });
  const good = AutoMovieArchetypeTurned.solid({
    matter: { material: "wood", weight: { type: "measured", kg: 1 } },
    stations: [
      { y: 0, radius: 0.04 },
      { y: 0.1, radius: 0.04 },
    ],
  });
  const result = readPartProducts(compiler, AutoMovieArchetypePart.assemble({
    base: "good",
    uses: { good: AutoMovieArchetypePart.use(good), bad: AutoMovieArchetypePart.use(bad) },
    joins: { mount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("good", "top"), AutoMovieArchetypePart.ref("bad", "base")) },
  }));
  const faults = result.errors
    .filter(({ kind, path }) =>
      kind === "range" && /^\$\.root\.uses\.bad\.(?:stations\[\d+\]\.y|floor)$/.test(path))
    .map(({ path, value }) => [path, value]);
  assert.deepEqual(faults, [["$.root.uses.bad.floor", 0]]);
  assert.deepEqual(result.errors.filter(({ kind }) => kind === "reference"), []);
  assert.deepEqual(result.errors.filter(({ path }) => path.startsWith("$.root.uses.good")), []);
  assert.ok(
    Object.entries(result.masses ?? {}).some(([id, mass]) =>
      id.includes("good") && Math.abs(mass - 1) <= 1e-9),
    "valid solid sibling is compiled",
  );
});
