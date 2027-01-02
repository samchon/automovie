import type {
  IAutoMoviePartAssembly, IAutoMoviePartLeaf, IAutoMoviePhysicalShape, IAutoMovieQuaternion,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieGeometryPartSpaceCompiled } from "../../model/IAutoMovieGeometryPartSpaceCompiled";
import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { saloonSpace } from "../test/part-model/saloonSpace";
import { evaluatePartOpeningPassage } from "./evaluatePartOpeningPassage";
import { preparePartOpeningPassage } from "./preparePartOpeningPassage";
import { resolvePartSpace } from "./resolvePartSpace";

type Opening = IAutoMovieGeometryPartSpaceCompiled.IOpening;
type Ring = readonly (readonly [number, number])[];

const OPEN = { left: 90, right: -90 };
const LEVEL: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

function install(options?: Parameters<typeof saloonSpace>[1]): Opening {
  const { success, value } = resolvePartSpace({ space: saloonSpace("plan", options) });
  assert.ok(success);
  return value.openings[0]!;
}

/** The wall stands at x = 4 of the world, and its +X runs along -Z from z = 2. */
const place = (x: number, y: number) => ({ x: 4, y, z: 2 - x });

const crate = (x: number, y: number, half: number, rotation: IAutoMovieQuaternion = LEVEL): IAutoMoviePhysicalShape => ({
  id: "crate", kind: "box", material: "wood", halfExtents: { x: half, y: half, z: half },
  transform: { position: place(x, y), rotation },
});

const area = (ring: Ring): number => measurePlanarArea(ring.map(([x, y]) => ({ x, y })));
const total = (rings: readonly Ring[]): number => rings.reduce((sum, ring) => sum + area(ring), 0);

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} against ${expected}`);
}

/** How often the rings run around a point against the clock. */
function turns(rings: readonly Ring[], x: number, y: number): number {
  let count: number = 0;
  for (const ring of rings)
    ring.forEach(([ax, ay], i) => {
      const [bx, by] = ring[(i + 1) % ring.length]!;
      if (ay <= y === by <= y) return;
      if ((ax + ((y - ay) * (bx - ax)) / (by - ay)) > x) count += by > ay ? 1 : -1;
    });
  return count;
}

test("the free rings hold the points that no silhouette covers, once each", (): void => {
  const opening: Opening = install();
  const tilted: IAutoMovieQuaternion = { x: Math.sin(Math.PI / 8), y: 0, z: 0, w: Math.cos(Math.PI / 8) };
  const diamond = preparePartOpeningPassage(opening, [crate(0.1, 1.3, 0.1, tilted)])(OPEN);
  assert.ok(diamond.success, JSON.stringify(diamond.success ? [] : diamond.errors));
  near(total(diamond.value), 0.86 * 1.2 - 0.04);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const)
    for (const side of [-1, 1]) {
      const radius = 0.1 * Math.SQRT2 + side * 1e-8;
      assert.equal(turns(diamond.value, 0.1 + dx * radius, 1.3 + dy * radius), side < 0 ? 0 : 1);
    }
  const at = preparePartOpeningPassage(opening, [crate(-0.1, 0.8, 0.1), crate(0.1, 1.3, 0.1, tilted), crate(0.15, 1.25, 0.05)]);
  const inBox = (x: number, y: number, cx: number, cy: number, half: number): boolean =>
    Math.abs(x - cx) < half && Math.abs(y - cy) < half;
  for (const state of [OPEN, { left: 60, right: -75 }, { left: 90, right: -45 }]) {
    const read = at(state);
    assert.ok(read.success, JSON.stringify({ state, errors: read.success ? [] : read.errors }));
    // A leaf of 0.45 m by 40 mm turns about its end, which stands on the edge of the cut.
    const width = (degrees: number): number =>
      0.45 * Math.cos((degrees * Math.PI) / 180) + 0.02 * Math.abs(Math.sin((degrees * Math.PI) / 180));
    const [left, right] = [width(state.left), width(state.right)];
    let free: number = 0;
    let covered: number = 0;
    for (let i: number = 0; i < 46; ++i)
      for (let j: number = 0; j < 58; ++j) {
        const x: number = -0.4487 + i * 0.0193;
        const y: number = 0.4071 + j * 0.0201;
        const open: boolean = x > left - 0.45 && x < 0.45 - right &&
          !inBox(x, y, -0.1, 0.8, 0.1) && !inBox(x, y, 0.15, 1.25, 0.05) &&
          // The tilted box stands on a corner.
          Math.abs(x - 0.1) + Math.abs(y - 1.3) >= 0.1 * Math.SQRT2;
        assert.equal(turns(read.value, x, y), open ? 1 : 0, `${x}, ${y} at ${JSON.stringify(state)}`);
        if (open) ++free;
        else ++covered;
      }
    assert.ok(free > 0 && covered > 0);
  }
});

test("a round blocker near a jamb never states the passage wider than it is", (): void => {
  const opening: Opening = install();
  const radius: number = 0.1;
  const whole: number = 0.86 * 1.2;
  const disk: number = Math.PI * radius * radius;
  // The enclosing polygon has 32 sides, and its corner towards the jamb lies 0.48 mm out.
  const polygon: number = 32 * radius * radius * Math.tan(Math.PI / 32);
  const read = (gap: number): readonly Ring[] => {
    // Open, the leaf leaves the passage up to 0.43 m from its middle.
    const { success, value } = evaluatePartOpeningPassage(opening, OPEN, [{
      id: "ball", kind: "sphere", material: "wood", radius,
      transform: { position: place(0.43 - radius - gap, 1), rotation: LEVEL },
    }]);
    assert.ok(success);
    return value;
  };
  // A gap of 1 mm stays open, and the ball leaves a hole.
  const open: readonly Ring[] = read(1e-3);
  assert.equal(open.length, 2);
  assert.deepEqual(open.map((ring) => Math.sign(area(ring))), [1, -1]);
  near(total(open), whole - polygon);
  // A gap of 0.2 mm closes, which only takes away from the passage.
  const shut: readonly Ring[] = read(2e-4);
  assert.equal(shut.length, 1);
  for (const rings of [open, shut]) {
    const lost: number = whole - disk - total(rings);
    assert.ok(lost > 0 && lost <= polygon - disk + 1e-12, `${lost} m2 lost`);
  }
});

const bar = (height: number) => ({
  type: "extrusion" as const,
  depth: 0.04,
  outer: [{ x: -0.4, y: 0 }, { x: 0.4, y: 0 }, { x: 0.4, y: height }, { x: -0.4, y: height }],
});

const port = (x: number, y: number) =>
  ({ frame: { xyz: [x, y, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" }) as const;

const leaf = (shape: IAutoMoviePartLeaf.Shape, name: string): IAutoMoviePartLeaf => ({
  type: "leaf",
  element: { shape, weight: { type: "measured", kg: 1 }, color: "#808080", roughness: 0.5 },
  ports: { [name]: port(0, 0) },
});

/** A shutter that rises from 0.5 m to 1.5 m beside a post 0.1 m wide, both fixed to the frame. */
const shutter = (): IAutoMoviePartAssembly => ({
  type: "assembly",
  base: "install",
  uses: {
    install: { part: { type: "frame", ports: { mount: port(0, 0), sill: port(0.05, 0), jamb: port(-0.4, 1) } } },
    shutter: { part: {
      ...leaf(bar(0.5), "bottom"),
      form: {
        control: "rise", follows: { solid: true, ports: true, mass: "kept" },
        rows: [{ at: 0 }, { at: 1, shape: bar(1.5) }],
      },
    } },
    post: { part: leaf({ type: "box", width: 0.1, height: 2, depth: 0.04 }, "middle") },
  },
  joins: {
    seat: { type: "fixed", from: { use: "install", name: "sill" }, to: { use: "shutter", name: "bottom" } },
    side: { type: "fixed", from: { use: "install", name: "jamb" }, to: { use: "post", name: "middle" } },
  },
  ports: { mount: { use: "install", name: "mount" } },
  controls: { rise: { use: "shutter", name: "rise" } },
});

/** The opening with a count of the readings of each stored solid, one for each projection. */
function watch(opening: Opening): { readonly opening: Opening; readonly reads: Record<string, number> } {
  const reads: Record<string, number> = {};
  const solids = Object.fromEntries(Object.entries(opening.compiled.solids).map(([id, shapes]) => {
    reads[id] = 0;
    return [id, shapes.map((shape): IAutoMoviePhysicalShape => ({
      ...shape,
      get transform() {
        ++reads[id]!;
        return shape.transform;
      },
    }))];
  }));
  return { opening: { ...opening, compiled: { ...opening.compiled, solids } }, reads };
}

test("a changing solid of the root covers what it holds at each state, and a still one is projected once", (): void => {
  const opening: Opening = install({ fills: { use: { part: shutter() }, controls: ["rise"], passage: undefined } });
  const [moving] = opening.compiled.forms![0]!.form.replace;
  const still: string = Object.keys(opening.compiled.solids).find((id) => id !== moving)!;
  const states: readonly number[] = [0, 0.5, 1, 0.5, 0];
  const prepared = watch(opening);
  const direct = watch(opening);
  const at = preparePartOpeningPassage(prepared.opening);
  for (const rise of states) {
    const read = at({ rise });
    assert.ok(read.success);
    assert.equal(read.value.length, 1);
    near(total(read.value), 0.8 * (1.5 - rise));
    assert.deepEqual(evaluatePartOpeningPassage(direct.opening, { rise }), read);
  }
  assert.equal(prepared.reads[still], 1);
  assert.equal(direct.reads[still], states.length);
  // The stored solid of the shutter counts at rest alone, twice here.
  assert.equal(prepared.reads[moving!], 2);
});

test("faults of a state are told before those of its pose, and leave the rings of the nearest pose", (): void => {
  const opening: Opening = install({ fills: { controls: ["left"] } });
  // A computed name states a property of its own.
  const read = evaluatePartOpeningPassage(opening, { left: 91, right: 10, ["__proto__"]: 1 });
  assert.ok(!read.success);
  assert.deepEqual(read.errors.map(({ kind, segments }) => [kind, segments]), [
    ["reference", ["state", "right"]],
    ["reference", ["state", "__proto__"]],
    ["range", ["values", "left"]],
  ]);
  assert.ok(read.value !== null);
});

test("a moved blocker changes the passage, and its return gives the first rings", (): void => {
  const opening: Opening = install();
  const whole: number = 0.86 * 1.2;
  const read = (x: number) => preparePartOpeningPassage(opening, [crate(x, 1, 0.1)])(OPEN);
  const first = read(0);
  assert.ok(first.success);
  near(total(first.value), whole - 0.04);
  const away = read(2);
  assert.ok(away.success);
  near(total(away.value), whole);
  assert.deepEqual(read(0), first);
  assert.deepEqual(preparePartOpeningPassage(install(), [crate(0, 1, 0.1)])(OPEN), first);
});
