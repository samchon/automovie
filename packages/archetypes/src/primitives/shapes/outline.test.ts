import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryPhysicalHull } from "@automovie/geometry";
import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypePart } from "../assembly";
import { AutoMovieArchetypeOutline } from "./AutoMovieArchetypeOutline";
import { AutoMovieArchetypePlate } from "./AutoMovieArchetypePlate";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import type { IPartProducts } from "../../internal/test/part-changes/IPartProducts";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";

const compiler = new AutoMovieCompiler();
afterAll((): void => {
  compiler.close();
});

const MATTER = { material: "wood", weight: { type: "density", kgPerM3: 1 } } as const;

function readVolume(part: IAutoMoviePart | IAutoMoviePartUse, label: string): IPartProducts {
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, [], label);
  assert.ok(product.weight !== null, `${label} has no mass`);
  return product;
}

function solidDistance(product: IPartProducts, x: number, y: number, z: number): number {
  const point = { x, y, z };
  let nearest = Infinity;
  for (const shape of Object.values(product.solids ?? {}).flat()) {
    assert.ok(shape.kind === "hull", `expected hull solid, received ${shape.kind}`);
    nearest = Math.min(
      nearest,
      AutoMovieGeometryPhysicalHull.prepareNearest(shape.points, false)(point),
    );
  }
  assert.ok(Number.isFinite(nearest), "a solid is required");
  return nearest;
}

test("outline rectangle rounds uniform, named and two-axis corners", (): void => {
  const sharp = readVolume(
    AutoMovieArchetypePlate.part({
      matter: MATTER,
      outline: AutoMovieArchetypeOutline.rectangle({ width: 0.4, height: 0.2 }),
      thickness: 0.01,
    }),
    "sharp plate",
  );
  assertNear(sharp.weight!.mass, 0.0008, "sharp plate volume");

  const uniform = readVolume(
    AutoMovieArchetypePlate.part({
      matter: MATTER,
      outline: AutoMovieArchetypeOutline.rectangle({ width: 0.4, height: 0.2, corner: 0.05 }),
      thickness: 0.01,
    }),
    "rounded plate",
  );
  assert.ok(uniform.weight!.mass >= 0.000777, `${uniform.weight!.mass} below 0.000777`);
  assert.ok(uniform.weight!.mass <= 0.0007786, `${uniform.weight!.mass} above 0.0007786`);

  const named = readVolume(
    AutoMovieArchetypePlate.part({
      matter: MATTER,
      outline: AutoMovieArchetypeOutline.rectangle({
        width: 0.4,
        height: 0.2,
        corner: { upperLeft: 0.05 },
      }),
      thickness: 0.01,
    }),
    "one rounded corner",
  );
  assert.ok(named.weight!.mass >= 0.00079424, `${named.weight!.mass} below 0.00079424`);
  assert.ok(named.weight!.mass <= 0.00079464, `${named.weight!.mass} above 0.00079464`);
  assert.ok(solidDistance(named, 0.19, 0.09, 0) < 0, "upperRight corner stays sharp");
  assert.ok(solidDistance(named, -0.19, -0.09, 0) < 0, "lowerLeft corner stays sharp");
  assert.ok(solidDistance(named, 0.19, -0.09, 0) < 0, "lowerRight corner stays sharp");
  assert.ok(solidDistance(named, -0.19, 0.09, 0) > 0, "upperLeft corner is rounded");

  const both = readVolume(
    AutoMovieArchetypePlate.part({
      matter: MATTER,
      outline: AutoMovieArchetypeOutline.rectangle({
        width: 0.4,
        height: 0.2,
        corner: { upperLeft: [0.1, 0.05] },
      }),
      thickness: 0.01,
    }),
    "two-axis corner",
  );
  assert.ok(solidDistance(both, -0.15, 0.099, 0) > 0, "top rounding starts 0.1 along the top");
  assert.ok(solidDistance(both, -0.09, 0.099, 0) < 0, "top edge starts after 0.1");
  assert.ok(solidDistance(both, -0.199, 0.06, 0) > 0, "side rounding reaches 0.05 down");
  assert.ok(solidDistance(both, -0.199, 0.04, 0) < 0, "side stays sharp below 0.05");
});

test("outline polygon gives an exact hexagon and the round control stays inside its circle", (): void => {
  const hexagon = readVolume(
    AutoMovieArchetypePlate.part({
      matter: MATTER,
      outline: AutoMovieArchetypeOutline.polygon({ sides: 6, across: 0.1 }),
      thickness: 0.01,
    }),
    "hexagon plate",
  );
  const exact = Math.sqrt(3) / 2 * 0.1 * 0.1 * 0.01;
  assertNear(hexagon.weight!.mass, 0.0000866025, "hexagon volume");
  assertNear(hexagon.weight!.mass, exact, "hexagon closed-form volume");
  assert.ok(hexagon.bounds !== null);
  assertNear(hexagon.bounds.size.y, 0.1, "hexagon height");
  assertNear(hexagon.bounds.size.x, 2 * 0.1 / Math.sqrt(3), "hexagon width");
  assert.ok(hexagon.bounds.size.x >= 0.11547 - 1e-6 && hexagon.bounds.size.x <= 0.11548);

  const round = readVolume(
    AutoMovieArchetypePlate.part({
      matter: MATTER,
      outline: AutoMovieArchetypeOutline.oval({ width: 0.1, height: 0.1 }),
      thickness: 0.01,
    }),
    "round control",
  );
  assert.ok(round.weight!.mass <= 0.0000785398, `${round.weight!.mass} above the round bound`);
  const exactCircle = Math.PI * 0.05 * 0.05 * 0.01;
  assert.ok(round.weight!.mass >= 0.9798 * exactCircle, `${round.weight!.mass} below the polygon interval`);
  assert.ok(round.weight!.mass <= exactCircle + 1e-12, `${round.weight!.mass} above the exact circle`);
});

test("outline bore clears its circle while an oval hole leaves material inside it", (): void => {
  const plate = (hole: AutoMovieArchetypeOutline.Ring): IPartProducts =>
    readPartProducts(
      compiler,
      AutoMovieArchetypePlate.part({
        matter: MATTER,
        outline: AutoMovieArchetypeOutline.rectangle({ width: 0.1, height: 0.1 }),
        holes: [hole],
        thickness: 0.01,
      }),
    );
  const bore = plate(AutoMovieArchetypeOutline.bore({ diameter: 0.02 }));
  const oval = plate(AutoMovieArchetypeOutline.oval({ width: 0.02, height: 0.02 }));
  assert.deepEqual(bore.errors, []);
  assert.deepEqual(oval.errors, []);
  assert.ok(bore.weight !== null && oval.weight !== null);
  assert.ok(bore.weight.mass < oval.weight.mass, "bore removes more material than the oval");

  for (const radius of [0.005, 0.009, 0.0099]) {
    for (let degrees = 0; degrees < 360; degrees += 15) {
      const angle = degrees * Math.PI / 180;
      const x = radius * Math.cos(angle);
      const y = radius * Math.sin(angle);
      assert.ok(
        solidDistance(bore, x, y, 0) > 0,
        `bore point at radius ${radius} and ${degrees} degrees must lie outside the solid`,
      );
    }
  }
  const angle = 9 * Math.PI / 180;
  const x = 0.00995 * Math.cos(angle);
  const y = 0.00995 * Math.sin(angle);
  assert.ok(solidDistance(oval, x, y, 0) < 0, "oval hole leaves material inside its circle");
});

test("outline arc binds symbolic ellipse sizes and compiles a rounded plate", (): void => {
  const outline = AutoMovieArchetypeOutline.arc({
    width: { dimension: "width" },
    height: { dimension: "height" },
    from: 0,
    to: 360,
  });
  const plate = AutoMovieArchetypePlate.part({ matter: MATTER, outline, thickness: 0.01 });
  const result = readVolume(
    AutoMovieArchetypePart.use(plate, {
      draw: {
        family: "outline-arc",
        units: { width: "m", height: "m" },
        fixed: { width: 0.1, height: 0.06 },
      },
    }),
    "symbolic ellipse arc plate",
  );
  assert.ok(result.bounds !== null);
  assert.ok(result.bounds.size.x <= 0.1 + 1e-9 && result.bounds.size.x >= 0.099);
  assert.ok(result.bounds.size.y <= 0.06 + 1e-9 && result.bounds.size.y >= 0.058);
  const exact = Math.PI * 0.05 * 0.03 * 0.01;
  assert.ok(result.weight!.mass >= 0.9798 * exact, "arc plate within polygon interval");
  assert.ok(result.weight!.mass <= exact + 1e-12, "arc plate within exact circle");
});

test("outline mirror closes a half outline into a whole plate and mirrors with its use", (): void => {
  const outline = [
    { x: 0, y: 0 },
    { x: 0.1, y: 0.05 },
    { x: 0, y: 0.1 },
    ...AutoMovieArchetypeOutline.mirror({ across: "x" }),
  ];
  const plate = AutoMovieArchetypePlate.part({ matter: MATTER, outline, thickness: 0.01 });
  const whole = readVolume(plate, "mirrored outline plate");
  assertNear(whole.weight!.mass, 0.0001, "mirrored diamond volume");
  assert.ok(whole.bounds !== null);
  assertNear(whole.bounds.size.x, 0.2, "mirror doubles the half width");
  assertNear(whole.bounds.size.y, 0.1, "mirror keeps the height");
  const reflected = readVolume(AutoMovieArchetypePart.use(plate, { mirror: "x" }), "mirrored outline use");
  assertNear(reflected.weight!.mass, whole.weight!.mass, "mirrored use keeps the volume");
});

test("outline faulty dimensions pass unchanged to compiler findings", (): void => {
  const part = AutoMovieArchetypePlate.part({
    matter: MATTER,
    outline: AutoMovieArchetypeOutline.rectangle({ width: 0.1, height: 0.1 }),
    thickness: -0.01,
  });
  const shape = part.element.shape;
  assert.ok(shape.type === "extrusion");
  assert.equal(shape.depth, -0.01);
  const result = readPartProducts(compiler, part);
  assert.ok(result.errors.length > 0);
  assert.ok(result.errors.some(({ kind }) => kind === "range"), JSON.stringify(result.errors));
  assert.deepEqual(
    readPartProducts(
      compiler,
      AutoMovieArchetypePlate.part({
        matter: MATTER,
        outline: AutoMovieArchetypeOutline.rectangle({ width: 0.1, height: 0.1 }),
        thickness: 0.01,
      }),
    ).errors,
    [],
  );
});

test("outline middle moves the solid without moving the ports", (): void => {
  const centered = readVolume(
    AutoMovieArchetypePlate.part({
      matter: MATTER,
      outline: AutoMovieArchetypeOutline.rectangle({ width: 0.1, height: 0.06 }),
      thickness: 0.02,
    }),
    "centered outline",
  );
  const moved = readVolume(
    AutoMovieArchetypePlate.part({
      matter: MATTER,
      outline: AutoMovieArchetypeOutline.rectangle({ width: 0.1, height: 0.06, middle: [0.05, 0] }),
      thickness: 0.02,
    }),
    "moved outline",
  );
  assert.ok(centered.bounds !== null && moved.bounds !== null);
  assertNear((centered.bounds.min.x + centered.bounds.max.x) / 2, 0, "centered outline middle");
  assertNear((moved.bounds.min.x + moved.bounds.max.x) / 2, 0.05, "moved outline middle");
  assertNear(moved.bounds.size.x, centered.bounds.size.x, "moved outline width");
  assertNear(moved.weight!.mass, centered.weight!.mass, "moved outline volume");
  assertTriple(moved.ports!.back!.xyz, [0, 0, -0.01], "back port stays at outline origin");
  assertTriple(moved.ports!.front!.xyz, [0, 0, 0.01], "front port stays at outline origin");
  assertTriple(moved.ports!.base!.xyz, [0, 0, -0.01], "base port stays at outline origin");
});
