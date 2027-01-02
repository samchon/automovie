import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMoviePhysicalShape } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypePart } from "../assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMatter } from "../physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeBlock } from "./AutoMovieArchetypeBlock";
import { AutoMovieArchetypeCase } from "./AutoMovieArchetypeCase";
import { AutoMovieArchetypeOutline } from "./AutoMovieArchetypeOutline";
import { AutoMovieArchetypePlate } from "./AutoMovieArchetypePlate";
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
const OPEN = {
  matter: MATTER,
  width: 0.4,
  height: 0.3,
  depth: 0.2,
  wall: 0.01,
  floor: 0.02,
} as const;

function findSite(product: IPartProducts, id: string): ProductSite {
  const site = product.sites?.find((one) => one.id === id);
  assert.ok(site, id);
  return site;
}

function siteDirection(site: ProductSite, axis: { x: number; y: number; z: number }): [number, number, number] {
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

function siteSize(site: ProductSite, field: "width" | "depth"): number {
  const value = field === "width" ? site.width : site.depth;
  assert.ok(value !== undefined, field);
  return value;
}

function ySpan(shape: IAutoMoviePhysicalShape): readonly [number, number] {
  assert.ok(shape.kind === "hull", `expected hull solid, received ${shape.kind}`);
  const ys = shape.points.map(({ y }) => y);
  return [Math.min(...ys), Math.max(...ys)];
}

function totalMass(product: IPartProducts): number {
  assert.ok(product.weight !== null, "mass is required");
  return product.weight.mass;
}

test("case open volumes, missing wall and overlapping boards control", (): void => {
  const open = readPartProducts(compiler, AutoMovieArchetypeCase.open(OPEN));
  assert.deepEqual(open.errors, []);
  assertNear(totalMass(open), 0.004848, "open case volume");
  for (const [face, part] of [
    ["bottom", AutoMovieArchetypeCase.open({ ...OPEN, open: "bottom" })],
    ["back", AutoMovieArchetypeCase.open({ ...OPEN, open: "back" })],
    ["left", AutoMovieArchetypeCase.open({ ...OPEN, open: "left" })],
    ["right", AutoMovieArchetypeCase.open({ ...OPEN, open: "right" })],
  ] as const) {
    const turned = readPartProducts(compiler, part);
    assert.deepEqual(turned.errors, [], face);
    assertNear(totalMass(turned), 0.004848, `open ${face} case volume`);
  }

  const withoutFront = readPartProducts(
    compiler,
    AutoMovieArchetypeCase.open({ ...OPEN, without: "front" }),
  );
  assert.deepEqual(withoutFront.errors, []);
  assertNear(totalMass(withoutFront), 0.003784, "case without front wall volume");

  const boards = [
    AutoMovieArchetypeBlock.part({ matter: MATTER, width: 0.4, height: 0.02, depth: 0.2 }),
    AutoMovieArchetypeBlock.part({ matter: MATTER, width: 0.4, height: 0.28, depth: 0.01 }),
    AutoMovieArchetypeBlock.part({ matter: MATTER, width: 0.4, height: 0.28, depth: 0.01 }),
    AutoMovieArchetypeBlock.part({ matter: MATTER, width: 0.01, height: 0.28, depth: 0.2 }),
    AutoMovieArchetypeBlock.part({ matter: MATTER, width: 0.01, height: 0.28, depth: 0.2 }),
  ];
  const control = readPartProducts(
    compiler,
    AutoMovieArchetypePart.assemble({
      base: "floor",
      uses: {
        floor: AutoMovieArchetypePart.use(boards[0]!),
        front: AutoMovieArchetypePart.use(boards[1]!),
        back: AutoMovieArchetypePart.use(boards[2]!),
        left: AutoMovieArchetypePart.use(boards[3]!),
        right: AutoMovieArchetypePart.use(boards[4]!),
      },
      joins: {
        front: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("floor", "top"), AutoMovieArchetypePart.ref("front", "base")),
        back: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("front", "top"), AutoMovieArchetypePart.ref("back", "base")),
        left: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("back", "top"), AutoMovieArchetypePart.ref("left", "base")),
        right: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("left", "top"), AutoMovieArchetypePart.ref("right", "base")),
      },
      ports: { base: AutoMovieArchetypePart.ref("floor", "base") },
    }),
  );
  assert.deepEqual(control.errors, []);
  assertNear(totalMass(control), 0.00496, "five overlapping boards");
  assert.ok(totalMass(open) < totalMass(control), "open case uses less material than boards");
});

test("case open front keeps volume, moves mass behind and faces mouth to +Z", (): void => {
  const top = readPartProducts(compiler, AutoMovieArchetypeCase.open(OPEN));
  const front = readPartProducts(compiler, AutoMovieArchetypeCase.open({ ...OPEN, open: "front" }));
  assert.deepEqual(top.errors, []);
  assert.deepEqual(front.errors, []);
  assertNear(totalMass(front), 0.004848, "front-open case volume");
  assert.ok(top.weight !== null && front.weight !== null);
  assertNear(top.weight.centerOfMass.z, 0, "top-open case is symmetric in Z");
  assert.ok(top.weight.centerOfMass.y < 0.15 - 1e-3, "top-open mass lies below the middle");
  assertNear(front.weight.centerOfMass.y, 0.15, "front-open case is symmetric in Y");
  assert.ok(front.weight.centerOfMass.z < -1e-3, "front-open mass lies behind its middle");
  assertTriple(
    siteDirection(findSite(front, "mouth"), { x: 0, y: 1, z: 0 }),
    [0, 0, 1],
    "front mouth faces +Z",
  );
});

test("case open exposes all face ports, floor and free inside sizes", (): void => {
  const top = readPartProducts(compiler, AutoMovieArchetypeCase.open(OPEN));
  assert.deepEqual(top.errors, []);
  assert.deepEqual(Object.keys(top.ports ?? {}).sort(), [
    "back", "base", "bottom", "floor", "front", "left", "right", "top",
  ]);
  assertTriple(top.ports!.top!.xyz, [0, 0.3, 0], "top rim plane");
  assertTriple(top.ports!.floor!.xyz, [0, 0.02, 0], "inside floor port");
  assertTriple(top.ports!.base!.xyz, [0, 0, 0], "base on the outer floor");
  assertTriple(portDirection(top, "top"), [0, 1, 0], "top faces out");
  assertTriple(portDirection(top, "floor"), [0, 1, 0], "floor port faces the mouth");
  assertTriple(portDirection(top, "base"), [0, 1, 0], "base faces into the case");
  assertTriple(portDirection(top, "front"), [0, 0, 1], "front faces +Z");
  assertTriple(portDirection(top, "left"), [1, 0, 0], "left faces +X");

  const inside = findSite(top, "inside");
  const rest = findSite(top, "rest");
  const mouth = findSite(top, "mouth");
  assertNear(siteSize(inside, "width"), 0.38, "inside width");
  assertNear(siteSize(inside, "depth"), 0.18, "inside depth");
  assertTriple(
    [inside.frame.translation.x, inside.frame.translation.y, inside.frame.translation.z],
    [0, 0.02, 0],
    "inside middle",
  );
  assertNear(siteSize(rest, "width"), 0.4, "rest width");
  assertNear(siteSize(rest, "depth"), 0.2, "rest depth");
  assertTriple(
    [rest.frame.translation.x, rest.frame.translation.y, rest.frame.translation.z],
    [0, 0, 0],
    "rest middle",
  );
  assertTriple(
    [mouth.frame.translation.x, mouth.frame.translation.y, mouth.frame.translation.z],
    [0, 0.3, 0],
    "mouth middle",
  );

  const missing = readPartProducts(compiler, AutoMovieArchetypeCase.open({ ...OPEN, without: "front" }));
  assert.deepEqual(missing.errors, []);
  const openInside = findSite(missing, "inside");
  assertNear(siteSize(openInside, "width"), 0.38, "missing side inside width");
  assertNear(siteSize(openInside, "depth"), 0.19, "missing side inside depth");
  assertTriple(
    [
      openInside.frame.translation.x,
      openInside.frame.translation.y,
      openInside.frame.translation.z,
    ],
    [0, 0.02, 0.005],
    "missing side inside middle shifts forward",
  );
  const openMouth = findSite(missing, "mouth");
  assertTriple(
    [openMouth.frame.translation.x, openMouth.frame.translation.y, openMouth.frame.translation.z],
    [0, 0.3, 0.005],
    "missing side mouth shifts forward",
  );
});

test("case open composes a lid on the rim without entering the wall", (): void => {
  const body = AutoMovieArchetypeCase.open(OPEN);
  const lid = AutoMovieArchetypePlate.part({
    matter: MATTER,
    outline: AutoMovieArchetypeOutline.rectangle({ width: 0.4, height: 0.2 }),
    thickness: 0.02,
  });
  const chest = AutoMovieArchetypePart.assemble({
    base: "body",
    uses: { body: AutoMovieArchetypePart.use(body), lid: AutoMovieArchetypePart.use(lid) },
    joins: { lidOnRim: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "top"), AutoMovieArchetypePart.ref("lid", "base")) },
    ports: { base: AutoMovieArchetypePart.ref("body", "base") },
  });
  const result = readPartProducts(compiler, chest);
  assert.deepEqual(result.errors, []);
  assert.ok(result.bounds !== null);
  assertNear(result.bounds.min.y, 0, "chest bottom");
  assertNear(result.bounds.max.y, 0.32, "lid top");
  const lidSolids = Object.entries(result.solids ?? {})
    .filter(([id]) => id.includes("lid"))
    .flatMap(([, shapes]) => shapes);
  assert.ok(lidSolids.length > 0, "lid solids exist");
  for (const shape of lidSolids) {
    const [low, high] = ySpan(shape);
    assert.ok(low >= 0.3 - 1e-9, `lid enters the case below its rim at ${low}`);
    assert.ok(high <= 0.32 + 1e-9, `lid top above 0.32 at ${high}`);
  }
});

test("case open mounted by top hangs below a ceiling carrier", (): void => {
  const rig = AutoMovieArchetypePart.frame({
    ceiling: {
      frame: {
        type: "facing",
        xyz: [0, 2.4, 0],
        out: [0, -1, 0],
        along: [1, 0, 0],
      },
      accepts: "both",
    },
  });
  const hanging = AutoMovieArchetypePart.assemble({
    base: "rig",
    uses: { rig: AutoMovieArchetypePart.use(rig), case: AutoMovieArchetypePart.use(AutoMovieArchetypeCase.open({ ...OPEN, by: "top" })) },
    joins: { hang: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "ceiling"), AutoMovieArchetypePart.ref("case", "base")) },
    ports: { base: AutoMovieArchetypePart.ref("rig", "ceiling") },
  });
  const result = readPartProducts(compiler, hanging);
  assert.deepEqual(result.errors, []);
  assert.ok(result.bounds !== null);
  assertNear(result.bounds.min.y, 2.1, "hanging case bottom");
  assertNear(result.bounds.max.y, 2.4, "hanging case rim at the ceiling");
});

test("case open shared mass divides totalKg while weighed matter ignores it", (): void => {
  const shared = readPartProducts(
    compiler,
    { ...AutoMovieArchetypeCase.open({ ...OPEN, matter: AutoMovieArchetypeMatter.shared("oak") }), totalKg: 2 },
  );
  assert.deepEqual(shared.errors, []);
  assertNear(totalMass(shared), 2, "shared total mass");
  const sharedMasses = Object.values(shared.masses ?? {}).filter((mass) => mass > 0);
  // Floor leaf (1 cell) plus closed hollow wall loft (4 convex cells).
  assert.equal(sharedMasses.length, 5, "floor and four wall cells take the shared total");
  assertNear(sharedMasses.reduce((sum, mass) => sum + mass, 0), 2, "shared cell masses sum");

  const weighed = (totalKg: number): IPartProducts =>
    readPartProducts(
      compiler,
      { ...AutoMovieArchetypeCase.open({ ...OPEN, matter: AutoMovieArchetypeMatter.weighed("oak") }), totalKg },
    );
  const two = weighed(2);
  const eight = weighed(8);
  assert.ok(two.errors.some(({ kind, path, reason }) =>
    kind === "range" && path === "$.root.totalKg" && reason.includes("less than known child masses"),
  ), JSON.stringify(two.errors));
  assert.ok(eight.errors.some(({ kind, path, reason }) =>
    kind === "range" && path === "$.root.totalKg" && reason.includes("no allocated recipient"),
  ), JSON.stringify(eight.errors));
  assertNear(totalMass(two), totalMass(eight), "weighed matter ignores totalKg");
  assert.ok(Math.abs(totalMass(two) - 2) > 1e-6, "weighed mass is not totalKg");
});

test("case flared volumes with cut corners, sites and shifted middle", (): void => {
  const stations = [
    { y: 0, width: 0.2, depth: 0.1 },
    { y: 0.02, width: 0.2, depth: 0.1 },
    { y: 0.12, width: 0.3, depth: 0.2 },
  ] as const;
  const flared = readPartProducts(compiler, AutoMovieArchetypeCase.flared({ matter: MATTER, stations, wall: 0.01 }));
  assert.deepEqual(flared.errors, []);
  assertNear(totalMass(flared), 0.00116, "flared case volume");
  const inside = findSite(flared, "inside");
  const mouth = findSite(flared, "mouth");
  assertNear(siteSize(inside, "width"), 0.18, "flared inside width");
  assertNear(siteSize(inside, "depth"), 0.08, "flared inside depth");
  assertNear(siteSize(mouth, "width"), 0.28, "flared mouth width");
  assertNear(siteSize(mouth, "depth"), 0.18, "flared mouth depth");
  assertTriple(flared.ports!.bottom!.xyz, [0, 0, 0], "flared bottom port");
  assertTriple(flared.ports!.floor!.xyz, [0, 0.02, 0], "flared floor port");
  assertTriple(flared.ports!.rim!.xyz, [0, 0.12, 0], "flared rim port");
  assertTriple(portDirection(flared, "rim"), [0, 1, 0], "flared rim faces up");

  const cutStations = [
    { y: 0, width: 0.2, depth: 0.1, cut: 0.01 },
    { y: 0.02, width: 0.2, depth: 0.1, cut: 0.01 },
    { y: 0.12, width: 0.3, depth: 0.2, cut: 0.01 },
  ] as const;
  const cut = readPartProducts(compiler, AutoMovieArchetypeCase.flared({ matter: MATTER, stations: cutStations, wall: 0.01 }));
  assert.deepEqual(cut.errors, []);
  assertNear(totalMass(cut), 0.001156, "cut flared case volume");
  assertNear(siteSize(findSite(cut, "inside"), "width"), 0.18, "cut inside width");
  assertNear(siteSize(findSite(cut, "mouth"), "depth"), 0.18, "cut mouth depth");

  const shiftedStations = [
    { y: 0, width: 0.2, depth: 0.1 },
    { y: 0.02, width: 0.2, depth: 0.1 },
    { y: 0.12, width: 0.3, depth: 0.2, middle: [0.05, 0] as const },
  ] as const;
  const shifted = readPartProducts(
    compiler,
    AutoMovieArchetypeCase.flared({ matter: MATTER, stations: shiftedStations, wall: 0.01 }),
  );
  assert.deepEqual(shifted.errors, []);
  assertNear(totalMass(shifted), 0.00116, "shifted flared case keeps volume");
  assertTriple(shifted.ports!.rim!.xyz, [0.05, 0.12, 0], "shifted rim port");
  const shiftedMouth = findSite(shifted, "mouth");
  assertTriple(
    [
      shiftedMouth.frame.translation.x,
      shiftedMouth.frame.translation.y,
      shiftedMouth.frame.translation.z,
    ],
    [0.05, 0.12, 0],
    "shifted mouth",
  );
  const rimBase = readPartProducts(
    compiler,
    AutoMovieArchetypeCase.flared({ matter: MATTER, stations, wall: 0.01, by: "rim" }),
  );
  assert.deepEqual(rimBase.errors, []);
  assertTriple(rimBase.ports!.base!.xyz, [0, 0.12, 0], "flared base by rim");
  assertTriple(portDirection(rimBase, "base"), [0, -1, 0], "rim base faces into the case");
});

test("case oval volume lies in its round interval and keeps the thin leaf mass low", (): void => {
  const stations = [
    { y: 0, width: 0.2, depth: 0.1 },
    { y: 0.02, width: 0.2, depth: 0.1 },
    { y: 0.1, width: 0.2, depth: 0.1 },
  ] as const;
  const product = readPartProducts(compiler, AutoMovieArchetypeCase.oval({ matter: MATTER, stations, wall: 0.01 }));
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null);
  assert.ok(product.weight.mass >= 0.000634, `${product.weight.mass} below 0.000634`);
  assert.ok(product.weight.mass <= 0.000685, `${product.weight.mass} above 0.000685`);
  const positiveMasses = Object.values(product.masses ?? {}).filter((mass) => mass > 0);
  assert.ok(positiveMasses.length >= 1, "oval case produces positive cell masses");
  assertNear(
    positiveMasses.reduce((sum, mass) => sum + mass, 0),
    product.weight.mass,
    "oval cell masses match total",
  );
});

test("case oval passes off-axis middles to sections, ports and rising checks", (): void => {
  const product = readPartProducts(
    compiler,
    AutoMovieArchetypeCase.oval({
      matter: MATTER,
      stations: [
        { y: 0, width: 0.2, depth: 0.1 },
        { y: 0.02, width: 0.2, depth: 0.1 },
        { y: 0.1, width: 0.2, depth: 0.1, middle: [0.05, 0] },
      ],
      wall: 0.01,
    }),
  );
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null && product.weight !== null);
  assertTriple(product.ports!.rim!.xyz, [0.05, 0.1, 0], "oval rim follows its middle");
  assertTriple(product.ports!.bottom!.xyz, [0, 0, 0], "oval bottom stays on axis");
  assertTriple(portDirection(product, "rim"), [0, 1, 0], "oval rim faces up");
  assert.ok(product.weight.mass >= 0.000634 && product.weight.mass <= 0.000685, "oval middle keeps volume");
});

test("case flared and oval bind symbolic sizes and follow rotated and mirrored parents", (): void => {
  const stations = [
    { y: 0, width: 0.2, depth: 0.1 },
    { y: 0.02, width: 0.2, depth: 0.1 },
    { y: 0.12, width: 0.3, depth: 0.2 },
  ] as const;
  const literal = readPartProducts(
    compiler,
    AutoMovieArchetypeCase.flared({ matter: MATTER, stations, wall: 0.01 }),
  );
  const symbolic = readPartProducts(
    compiler,
    AutoMovieArchetypePart.use(
      AutoMovieArchetypeCase.flared({
        matter: MATTER,
        stations: [
          { y: 0, width: { dimension: "width" }, depth: 0.1 },
          { y: 0.02, width: { dimension: "width" }, depth: 0.1 },
          { y: 0.12, width: 0.3, depth: 0.2 },
        ],
        wall: 0.01,
      }),
      {
        draw: {
          family: "case-symbolic",
          units: { width: "m" },
          fixed: { width: 0.2 },
        },
      },
    ),
  );
  assert.deepEqual(symbolic.errors, []);
  assert.ok(literal.weight !== null && symbolic.weight !== null);
  assertNear(symbolic.weight.mass, literal.weight.mass, "symbolic flared case mass");

  const shifted = AutoMovieArchetypeCase.flared({
    matter: MATTER,
    stations: [
      { y: 0, width: 0.2, depth: 0.1 },
      { y: 0.02, width: 0.2, depth: 0.1 },
      { y: 0.12, width: 0.3, depth: 0.2, middle: [0.05, 0] },
    ],
    wall: 0.01,
  });
  const turned = readPartProducts(
    compiler,
    AutoMovieArchetypePart.assemble({
      base: "rig",
      uses: {
        rig: AutoMovieArchetypePart.use(
          AutoMovieArchetypePart.frame({
            mount: {
              frame: { type: "turns", xyz: [0, 0, 0], turns: [{ axis: "y", degrees: 90 }] },
              accepts: "both",
            },
          }),
        ),
        case: AutoMovieArchetypePart.use(shifted),
      },
      joins: { mount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "mount"), AutoMovieArchetypePart.ref("case", "base")) },
      ports: { rim: AutoMovieArchetypePart.ref("case", "rim") },
    }),
  );
  assert.deepEqual(turned.errors, []);
  assertTriple(turned.ports!.rim!.xyz, [0, 0.12, -0.05], "rotated case rim follows the parent");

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
        case: AutoMovieArchetypePart.use(shifted, { mirror: "x" }),
      },
      joins: { mount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "mount"), AutoMovieArchetypePart.ref("case", "base")) },
      ports: { rim: AutoMovieArchetypePart.ref("case", "rim") },
    }),
  );
  assert.deepEqual(mirrored.errors, []);
  assertTriple(mirrored.ports!.rim!.xyz, [-0.05, 0.12, 0], "mirrored case rim crosses X");
});

test("case flared composes a hopper on a block stand with a plate hatch", (): void => {
  const stand = AutoMovieArchetypeBlock.part({ matter: MATTER, width: 0.16, height: 0.5, depth: 0.16 });
  const hopper = AutoMovieArchetypeCase.flared({
    matter: MATTER,
    stations: [
      { y: 0, width: 0.16, depth: 0.16 },
      { y: 0.02, width: 0.16, depth: 0.16 },
      { y: 0.12, width: 0.3, depth: 0.3 },
    ],
    wall: 0.01,
  });
  const hatch = AutoMovieArchetypePlate.part({
    matter: MATTER,
    outline: AutoMovieArchetypeOutline.rectangle({ width: 0.3, height: 0.3 }),
    thickness: 0.02,
  });
  const feeder = AutoMovieArchetypePart.assemble({
    base: "stand",
    uses: { stand: AutoMovieArchetypePart.use(stand), hopper: AutoMovieArchetypePart.use(hopper), hatch: AutoMovieArchetypePart.use(hatch) },
    joins: {
      hopperOnStand: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("stand", "top"), AutoMovieArchetypePart.ref("hopper", "base")),
      hatchOnHopper: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("hopper", "rim"), AutoMovieArchetypePart.ref("hatch", "base")),
    },
    ports: { base: AutoMovieArchetypePart.ref("stand", "base") },
  });
  const result = readPartProducts(compiler, feeder);
  assert.deepEqual(result.errors, []);
  assert.ok(result.bounds !== null && result.weight !== null);
  assertNear(result.bounds.size.y, 0.64, "feeder height");
  assertNear(result.bounds.size.x, 0.3, "hatch width");
  assertNear(result.bounds.size.z, 0.3, "hatch depth");
  assert.ok(result.weight.mass > 0, "feeder has mass");
});

test("case flared reports station order at the leaf rising path and keeps a 1 kg sibling", (): void => {
  const good = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 },
      material: "wood",
      weight: { type: "measured", kg: 1 },
    },
    ports: {
      base: {
        frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
        accepts: "both",
      },
    },
  });
  const bad = AutoMovieArchetypeCase.flared({
    matter: MATTER,
    stations: [
      { y: 0.1, width: 0.2, depth: 0.1 },
      { y: 0.05, width: 0.2, depth: 0.1 },
      { y: 0.2, width: 0.2, depth: 0.1 },
    ],
    wall: 0.01,
  });
  const result = readPartProducts(
    compiler,
    AutoMovieArchetypePart.assemble({
      base: "good",
      uses: { good: AutoMovieArchetypePart.use(good), bad: AutoMovieArchetypePart.use(bad) },
      joins: { connected: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("good", "base"), AutoMovieArchetypePart.ref("bad", "base")) },
    }),
  );
  assert.deepEqual(
    result.errors.map(({ kind, path, value }) => ({ kind, path, value })),
    [
      {
        kind: "range",
        path: "$.root.part.uses.bad.part.element.shape.floorThickness",
        value: { left: 0.05, operator: "-", right: 0.1 },
      },
      {
        kind: "range",
        path: "$.root.uses.bad.stations[1].y",
        value: 0.05,
      },
    ],
  );
  assert.deepEqual(result.errors.filter(({ path }) => path.startsWith("$.root.uses.good")), []);
  const goodMass = Object.entries(result.masses ?? {})
    .find(([id]) => id.includes("good"))?.[1];
  assert.ok(goodMass !== undefined && Math.abs(goodMass - 1) <= 1e-9, `good mass ${goodMass}`);
});

test("case oval reports station order at the leaf rising path and keeps a 1 kg sibling", (): void => {
  const good = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 },
      material: "wood",
      weight: { type: "measured", kg: 1 },
    },
    ports: {
      base: {
        frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
        accepts: "both",
      },
    },
  });
  const bad = AutoMovieArchetypeCase.oval({
    matter: MATTER,
    stations: [
      { y: 0.1, width: 0.2, depth: 0.1 },
      { y: 0.05, width: 0.2, depth: 0.1 },
      { y: 0.2, width: 0.2, depth: 0.1 },
    ],
    wall: 0.01,
  });
  const result = readPartProducts(
    compiler,
    AutoMovieArchetypePart.assemble({
      base: "good",
      uses: { good: AutoMovieArchetypePart.use(good), bad: AutoMovieArchetypePart.use(bad) },
      joins: { connected: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("good", "base"), AutoMovieArchetypePart.ref("bad", "base")) },
    }),
  );
  assert.deepEqual(
    result.errors.map(({ kind, path, value }) => ({ kind, path, value })),
    [
      {
        kind: "range",
        path: "$.root.part.uses.bad.part.element.shape.floorThickness",
        value: { left: 0.05, operator: "-", right: 0.1 },
      },
      {
        kind: "range",
        path: "$.root.uses.bad.stations[1].y",
        value: 0.05,
      },
    ],
  );
  assert.deepEqual(result.errors.filter(({ path }) => path.startsWith("$.root.uses.good")), []);
  const goodMass = Object.entries(result.masses ?? {})
    .find(([id]) => id.includes("good"))?.[1];
  assert.ok(goodMass !== undefined && Math.abs(goodMass - 1) <= 1e-9, `good mass ${goodMass}`);
});

test("case around runs inward along Z and closes with a plate end", (): void => {
  const outline = AutoMovieArchetypeOutline.rectangle({ width: 0.1, height: 0.06 });
  const band = readPartProducts(
    compiler,
    AutoMovieArchetypeCase.around({ matter: MATTER, outline, height: 0.2, wall: 0.01 }),
  );
  assert.deepEqual(band.errors, []);
  assertNear(totalMass(band), 0.00056, "case around volume");
  assertTriple(band.ports!.front!.xyz, [0, 0, 0.1], "around front port");
  assertTriple(band.ports!.back!.xyz, [0, 0, -0.1], "around back port");
  assertNear(band.ports!.front!.xyz[2] - band.ports!.back!.xyz[2], 0.2, "front before back");
  assertTriple(portDirection(band, "front"), [0, 0, 1], "around front faces +Z");
  assertTriple(portDirection(band, "back"), [0, 0, -1], "around back faces -Z");
  assertTriple(band.ports!.base!.xyz, [0, 0, -0.1], "around base on the back");
  assertTriple(portDirection(band, "base"), [0, 0, 1], "around base faces into the band");

  const closed = readPartProducts(
    compiler,
    AutoMovieArchetypePart.assemble({
      base: "band",
      uses: {
        band: AutoMovieArchetypePart.use(AutoMovieArchetypeCase.around({ matter: MATTER, outline, height: 0.19, wall: 0.01 })),
        end: AutoMovieArchetypePart.use(AutoMovieArchetypePlate.part({ matter: MATTER, outline, thickness: 0.01 })),
      },
      joins: { endOnBack: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("band", "back"), AutoMovieArchetypePart.ref("end", "base")) },
      ports: { base: AutoMovieArchetypePart.ref("band", "base") },
    }),
  );
  assert.deepEqual(closed.errors, []);
  assertNear(totalMass(closed), 0.000592, "band and plate volume");
  assert.ok(closed.bounds !== null);
  assertNear(closed.bounds.size.z, 0.2, "band with closed end height");
});
