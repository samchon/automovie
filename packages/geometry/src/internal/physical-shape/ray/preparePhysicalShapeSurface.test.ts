import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type { IAutoMoviePhysicalShape, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { preparePhysicalShapeSurface } from "./preparePhysicalShapeSurface";

const p = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

function ball(id: string, position: IAutoMovieVector3, radius: number): IAutoMoviePhysicalShape {
  return { id, material: "steel", kind: "sphere", radius, transform: { position, rotation: IDENTITY } };
}

function box(id: string, position: IAutoMovieVector3, halfExtents: IAutoMovieVector3, rotation = IDENTITY): IAutoMoviePhysicalShape {
  return { id, material: "steel", kind: "box", halfExtents, transform: { position, rotation } };
}

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  for (const axis of ["x", "y", "z"] as const)
    assert.ok(Math.abs(actual[axis] - expected[axis]) <= 1e-12, `${axis}: ${actual[axis]} against ${expected[axis]}`);
}

describe("preparePhysicalShapeSurface", () => {
  // A chassis with a wheel at each corner: a body that carries four others.
  const surface = preparePhysicalShapeSurface([
    box("chassis", p(0, 1, 0), p(1, 0.25, 2)),
    ball("mast", p(0, 2, 0), 0.5),
  ]);

  it.each([8, 16])("visits each of %i spans once and keeps a true grazing hit", (count) => {
    const surface = preparePhysicalShapeSurface(Array.from({ length: count }, (_, i) =>
      ball(String(i), p(i + 1, 1, 0), 1)));
    // A miss reads one query origin per local span, with no output point to place.
    let visits = 0;
    const start = { get x() { ++visits; return 0; }, y: -1, z: 0 };
    assert.equal(surface.read(start, p(1, 0, 0)), undefined);
    assert.equal(visits, count);
    const hit = surface.read(p(0, 0, 0), p(1, 0, 0));
    assert.ok(hit);
    assert.equal(hit.shape, String(count - 1));
    assert.equal(hit.distance, count);
    near(hit.point, p(count, 0, 0));
    near(hit.normal, p(0, -1, 0));
  });

  it("reads every side of a body, the outermost shape first", () => {
    const side = surface.read(p(0, 1, 0), p(1, 0, 0))!;
    assert.equal(side.shape, "chassis");
    assert.ok(Math.abs(side.distance - 1) <= 1e-12);
    near(side.point, p(1, 1, 0));
    near(side.normal, p(1, 0, 0));
    // Upward the ball stands over the roof, so its top answers.
    const top = surface.read(p(0, 1, 0), p(0, 1, 0))!;
    assert.equal(top.shape, "mast");
    near(top.point, p(0, 2.5, 0));
    near(top.normal, p(0, 1, 0));
    const floor = surface.read(p(0, 1, 0), p(0, -1, 0))!;
    assert.equal(floor.shape, "chassis");
    near(floor.point, p(0, 0.75, 0));
  });

  it("reads a slanting direction of any length", () => {
    // From the centre of the box along (3, 0, 4) / 5 the side x = 1 is met at 5 / 3 m, z = 4 / 3.
    const hit = surface.read(p(0, 1, 0), p(30, 0, 40))!;
    assert.ok(Math.abs(hit.distance - 5 / 3) <= 1e-12);
    near(hit.point, p(1, 1, 4 / 3));
    near(hit.normal, p(1, 0, 0));
  });

  it("keeps the point and the normal of its query after the caller moves the start", () => {
    // At the height 0.6 a unit ball is a disk of radius 0.8, met along (3, 0, 4) / 5.
    const start = p(0, 0.6, 0);
    const along = p(3, 0, 4);
    const hit = preparePhysicalShapeSurface([ball("ball", p(0, 0, 0), 1)]).read(start, along)!;
    start.y = 9;
    along.y = 1;
    assert.ok(Math.abs(hit.distance - 0.8) <= 1e-12);
    near(hit.point, p(0.48, 0.6, 0.64));
    near(hit.normal, p(0.48, 0.6, 0.64));
  });

  it("reads a turned box by its own planes", () => {
    // An eighth of a turn about Y brings an edge of the square to the front, sqrt(2) m away.
    const eighth: IAutoMovieQuaternion = { x: 0, y: Math.sin(Math.PI / 8), z: 0, w: Math.cos(Math.PI / 8) };
    const hit = preparePhysicalShapeSurface([box("post", p(0, 0, 0), p(1, 1, 1), eighth)]).read(p(0.5, 0, 0), p(0, 0, 1))!;
    near(hit.point, p(0.5, 0, Math.SQRT2 - 0.5));
    near(hit.normal, p(Math.SQRT1_2, 0, Math.SQRT1_2));
  });

  it("has nothing where no shape lies that way", () => {
    assert.equal(surface.read(p(0, 1, 5), p(0, 0, 1)), undefined);
    assert.equal(surface.read(p(0, 9, 5), p(1, 0, 0)), undefined);
    assert.equal(preparePhysicalShapeSurface([]).read(p(0, 0, 0), p(1, 0, 0)), undefined);
    // Seen from the same point the other way, the body is met on its near side.
    const back = preparePhysicalShapeSurface([ball("ball", p(0, 0, 0), 1)]).read(p(0, 0, 0.5), p(0, 0, 1))!;
    assert.ok(Math.abs(back.distance - 0.5) <= 1e-12);
  });

  it("reads the other shapes beside those without a surface, and names these", () => {
    // A ball turned inside out and a sheet without thickness, both farther out than the box.
    const bad: IAutoMoviePhysicalShape = ball("bad", p(5, 0, 0), -1);
    const sheet: IAutoMoviePhysicalShape = box("sheet", p(3, 0, 0), p(0, 1, 1));
    const mixed = preparePhysicalShapeSurface([bad, box("chassis", p(0, 0, 0), p(1, 1, 1)), sheet]);
    assert.deepEqual(mixed.without.map(({ shape }) => shape), ["bad", "sheet"]);
    const side = mixed.read(p(0, 0, 0), p(1, 0, 0))!;
    assert.equal(side.shape, "chassis");
    near(side.point, p(1, 0, 0));
    assert.deepEqual(surface.without, []);
  });

  it("names a shape without volume however it is turned", () => {
    // Askew, each of these fills a box of its own, so its bounds look like those of a solid.
    const askew: IAutoMovieQuaternion = { x: 0, y: 0, z: Math.sin(Math.PI / 8), w: Math.cos(Math.PI / 8) };
    const transform = { position: p(4, 0, 0), rotation: askew };
    const flat: readonly IAutoMovieVector3[] = [p(-1, 0, -1), p(1, 0, -1), p(1, 0, 1), p(-1, 0, 1)];
    const mixed = preparePhysicalShapeSurface([
      box("sheet", p(4, 0, 0), p(0, 1, 1), askew),
      { id: "rod", material: "steel", kind: "capsule", radius: -0.1, halfLength: 5, transform },
      { id: "tile", material: "steel", kind: "hull", points: [...flat], transform },
      { id: "slab", material: "steel", kind: "hull", points: [...flat, ...flat.map(({ x, z }) => p(x, 0.5, z))],
        transform: { position: p(0, 0, 0), rotation: IDENTITY } },
    ]);
    assert.deepEqual(mixed.without.map(({ shape }) => shape), ["sheet", "rod", "tile"]);
    const side = mixed.read(p(0, 0.25, 0), p(1, 0, 0))!;
    assert.equal(side.shape, "slab");
    near(side.point, p(1, 0.25, 0));
  });

  it("refuses a body of which no shape has a surface, and names each", () => {
    assert.throws(
      () => preparePhysicalShapeSurface([ball("bad", p(0, 0, 0), -1), box("sheet", p(0, 0, 0), p(0, 1, 1))]),
      (error: unknown) => error instanceof RangeError && /bad/u.test(error.message) && /sheet/u.test(error.message),
    );
  });
});
