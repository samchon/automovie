import type {
  IAutoMovieCompilerEnvironment, IAutoMovieQuaternion, IAutoMovieRigSolid, IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryQuaternion as Q } from "../../math/algebra/AutoMovieGeometryQuaternion";

import { firstTouch } from "./firstTouch";

type Traveller = IAutoMovieCompilerEnvironment.ITraveller;
type Stop = readonly [time: number, position: IAutoMovieVector3, rotation?: IAutoMovieQuaternion];

const MARGIN: number = 0.001;
const STILL: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const at = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });
const base = (id: string, position: IAutoMovieVector3 = at(0, 0, 0)) => ({ id, material: "wood", transform: { position, rotation: STILL } });
const box = (id: string, half: IAutoMovieVector3, position?: IAutoMovieVector3): IAutoMovieRigSolid =>
  ({ ...base(id, position), kind: "box", halfExtents: half });
const ball = (id: string, radius: number, position?: IAutoMovieVector3): IAutoMovieRigSolid =>
  ({ ...base(id, position), kind: "sphere", radius });
const goes = (id: string, solids: readonly IAutoMovieRigSolid[], ...stops: readonly Stop[]): Traveller =>
  ({ id, solids, stops: stops.map(([time, position, rotation = STILL]) => ({ time, place: { position, rotation } })) });

/** The touch of a request in which nothing may be told. */
function touch(body: Traveller, others: readonly Traveller[]): IAutoMovieCompilerEnvironment.ITouch | null {
  return firstTouch({ body, others }, (fault) => { throw fault; });
}

/** Whether something was met within the margin before the exact second, and never after it. */
function meets(found: IAutoMovieCompilerEnvironment.ITouch | null, second: number, speed: number): boolean {
  return !!found && found.time <= second + 1e-12 && found.time >= second - MARGIN / speed - 1e-12;
}

test("a body meets the nearest solid in its way, at the place and the second of its speed", (): void => {
  const crate = goes("crate", [ball("wheel", 0.5)], [0, at(0, 0, 0)], [10, at(20, 0, 0)]);
  const near = goes("near", [box("wall", at(0.5, 1, 1))], [0, at(6, 0, 0)]);
  const far = goes("far", [box("wall", at(0.5, 1, 1))], [0, at(12, 0, 0)]);
  // The ball reaches x = 5.5 with its middle at 5, at two metres a second.
  const found = touch(crate, [far, near]);
  assert.ok(meets(found, 2.5, 2));
  assert.deepEqual([found!.id, found!.own, found!.solid], ["near", "wheel", "wall"]);
  assert.ok(Math.abs(found!.at.x - 5.5) < 1e-12 && Math.abs(found!.normal.x - 1) < 1e-9);
  assert.ok(found!.gap < MARGIN && found!.gap > -1e-9);
});

test("a way with a corner goes round what the straight way hits", (): void => {
  const pillar = goes("pillar", [box("stone", at(1, 1, 1))], [0, at(5, 0, 5)]);
  const cart = [ball("bed", 0.5)];
  assert.equal(touch(goes("cart", cart, [0, at(0, 0, 0)], [1, at(10, 0, 0)], [2, at(10, 0, 10)]), [pillar]), null);
  // Straight across, the ball meets the edge at x = z = 4 when its middle is 0.5 before it.
  const speed: number = 10 * Math.SQRT2;
  const straight = touch(goes("cart", cart, [0, at(0, 0, 0)], [1, at(10, 0, 10)]), [pillar]);
  assert.ok(meets(straight, (4 * Math.SQRT2 - 0.5) / speed, speed));
});

test("a turning body meets what only its turn reaches", (): void => {
  // A bar of two metres turns ten degrees a second about its middle, towards a post beside it.
  const bar = goes("bar", [box("beam", at(1, 0.05, 0.05))], [0, at(0, 0, 0)], [9, at(0, 0, 0), Q.prepareAxisAngle(at(0, 1, 0))(90)]);
  const post = goes("post", [ball("top", 0.1, at(0, 0, 0.9))], [0, at(0, 0, 0)]);
  // The post is met when its middle lies 0.15 beside the middle line of the bar.
  const degrees: number = 90 - Math.asin(0.15 / 0.9) * 180 / Math.PI;
  const found = touch(bar, [post]);
  assert.ok(found && found.time <= degrees / 10 + 1e-9);
  assert.ok(found.time >= (90 - Math.asin((0.15 + MARGIN) / 0.9) * 180 / Math.PI) / 10 - 1e-9);
  assert.equal(touch(bar, [goes("post", [ball("top", 0.1, at(0, 0, 1.2))], [0, at(0, 0, 0)])]), null);
});

test("two bodies that move are measured against each other", (): void => {
  const one = goes("one", [ball("a", 0.5)], [0, at(0, 0, 0)], [10, at(10, 0, 0)]);
  const towards = goes("two", [ball("b", 0.5)], [0, at(10, 0, 0)], [10, at(0, 0, 0)]);
  const beside = goes("two", [ball("b", 0.5)], [0, at(1.5, 0, 0)], [10, at(11.5, 0, 0)]);
  assert.ok(meets(touch(one, [towards]), 4.5, 2));
  assert.equal(touch(one, [beside]), null);
  // One that stands is met by what comes to it, after its own only stop.
  assert.ok(meets(touch(goes("one", [ball("a", 0.5)], [0, at(0, 0, 0)]), [towards]), 9, 1));
});

test("a body passes through the opening that its parts leave free", (): void => {
  const gate = goes("gate", [box("left", at(0.2, 1, 0.5), at(0, 0, -1.5)), box("right", at(0.2, 1, 0.5), at(0, 0, 1.5))], [0, at(5, 0, 0)]);
  const through = (radius: number) => touch(goes("cart", [ball("bed", radius)], [0, at(0, 0, 0)], [1, at(10, 0, 0)]), [gate]);
  assert.equal(through(0.9), null);
  assert.equal(through(1.1)?.id, "gate");
});

test("what cannot be read is told, and the rest is measured", (): void => {
  const told: (readonly (string | number)[])[] = [];
  const wall = [box("wall", at(0.5, 1, 1))];
  const found = firstTouch({
    body: goes("cart", [ball("bed", 0.5)], [0, at(0, 0, 0)], [0, at(3, 0, 0)], [5, at(10, 0, 0)]), margin: -1,
    others: [goes("nowhere", wall), goes("empty", [], [0, at(2, 0, 0)]), goes("broken", [], [0, at(3, 0, 0)]), goes("wall", wall, [0, at(6, 0, 0)])],
  }, ({ segments }) => { told.push(segments); });
  assert.ok(meets(found, 2.5, 2));
  assert.equal(found!.id, "wall");
  assert.deepEqual(told, [["margin"], ["body", "stops", 1, "time"], ["others", 0, "stops"], ["others", 1, "solids"], ["others", 2, "solids"]]);
  assert.equal(touch(goes("cart", [ball("bed", 0.5)], [0, at(0, 0, 0)], [5, at(10, 0, 0)]),
    [goes("near", wall, [0, at(3, 0, 0)]), goes("wall", wall, [0, at(6, 0, 0)])])?.id, "near");
  assert.equal(firstTouch({ body: goes("cart", wall), others: [goes("wall", wall, [0, at(0, 0, 0)])] }, () => {}), null);
});

test("a foot that goes down finds the floor on which it is, and none over a shaft", (): void => {
  /** A floor of eight metres that ends at a shaft of one metre in its middle. */
  const storey = (id: string, top: number): Traveller =>
    goes(id, [box("left", at(2, 0.1, 4), at(-2.5, -0.1, 0)), box("right", at(2, 0.1, 4), at(2.5, -0.1, 0))], [0, at(0, top, 0)]);
  const ladder = goes("ladder", [box("rung", at(0.5, 0.02, 4), at(0, -0.02, 0))], [0, at(0, 0, 0)]);
  const under = (x: number, height: number, ...floors: readonly Traveller[]) =>
    touch(goes("foot", [ball("sole", 0.05)], [0, at(x, height, 0)], [1, at(x, height - 9, 0)]), floors);
  // The order of the floors decides nothing.
  for (const floors of [[storey("low", 0), storey("high", 3)], [storey("high", 3), storey("low", 0)]]) {
    assert.deepEqual([1, 4].map((height) => under(2, height, ...floors)?.id), ["low", "high"]);
    assert.ok(Math.abs(under(2, 1, ...floors)!.at.y) < 1e-9 && Math.abs(under(2, 4, ...floors)!.at.y - 3) < 1e-9);
    assert.equal(under(0, 4, ...floors), null);
    assert.equal(under(0, 4, ...floors, ladder)?.id, "ladder");
  }
});

test("each of four feet on a slope finds its own place and the normal of the slope", (): void => {
  const [angle, radius, height]: readonly [number, number, number] = [20 * Math.PI / 180, 0.05, 1.5];
  const up: IAutoMovieVector3 = at(-Math.sin(angle), Math.cos(angle), 0);
  // The upper side of the hill goes through the origin and rises along x.
  const hill = goes("hill", [box("side", at(5, 0.5, 5))],
    [0, at(-0.5 * up.x, -0.5 * up.y, 0), Q.prepareAxisAngle(at(0, 0, 1))(20)]);
  for (const x of [-0.8, 0.8])
    for (const z of [-0.2, 0.2]) {
      const found = touch(goes("hoof", [ball("sole", radius)], [0, at(x, height, z)], [1, at(x, height - 3, z)]), [hill]);
      // Its middle stands one radius off the slope when it touches.
      assert.ok(meets(found, (height - x * Math.tan(angle) - radius / Math.cos(angle)) / 3, 3 * Math.cos(angle)));
      const { at: place, normal } = found!;
      assert.ok(Math.abs(place.x * up.x + place.y * up.y) < 1e-9 && Math.abs(place.z - z) < 1e-9);
      // It leads from the foot into the hill.
      assert.ok(Math.hypot(normal.x + up.x, normal.y + up.y, normal.z) < 1e-9);
    }
});

test("two bodies that overlap from the first second on touch there, by the depth of their overlap", (): void => {
  const found = touch(goes("a", [ball("a", 1)], [2, at(0, 0, 0)], [3, at(9, 0, 0)]), [goes("b", [ball("b", 1)], [0, at(1.5, 0, 0)])]);
  assert.equal(found!.time, 2);
  assert.ok(Math.abs(found!.gap + 0.5) < 1e-9);
});
