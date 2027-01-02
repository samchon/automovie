import type { IAutoMoviePhysicalShape } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import type { ISeparation } from "./ISeparation";
import type { ISeparationCore } from "./ISeparationCore";
import { createSeparation } from "./createSeparation";
import { createSeparationWorkspace } from "./createSeparationWorkspace";
import { prepareSeparationCore } from "./prepareSeparationCore";
import { separateCores } from "./separateCores";

const STILL = { x: 0, y: 0, z: 0, w: 1 } as const;
const FLIPPED = { x: 0, y: 0, z: 1, w: 0 } as const;
const base = { id: "capsule", material: "skin", transform: { position: { x: 0, y: 0, z: 0 }, rotation: STILL } };
const capsule = (halfLength: number, radius: number): IAutoMoviePhysicalShape =>
  ({ ...base, kind: "capsule", halfLength, radius });
const pack = (x: number, y: number, z: number, q = FLIPPED): Float64Array =>
  Float64Array.of(x, y, z, q.x, q.y, q.z, q.w);

interface IWatched {
  readonly core: ISeparationCore;
  girths: number;
  axes: number;
}

function watch(core: ISeparationCore): IWatched {
  const state: IWatched = { core: undefined as never, girths: 0, axes: 0 };
  const watched: ISeparationCore = {
    ...core,
    get girth(): number {
      ++state.girths;
      return core.girth;
    },
    get axis(): Float64Array {
      ++state.axes;
      return core.axis;
    },
  };
  Object.defineProperty(state, "core", { value: watched, enumerable: true });
  return state;
}

test("sphere rejection reads neither girth nor axis; a real capsule search reads both", () => {
  const a = watch(prepareSeparationCore(capsule(1, 0.25)));
  const b = watch(prepareSeparationCore(capsule(1, 0.25)));
  const work = createSeparationWorkspace([a.core, b.core]);
  const far = createSeparation();
  assert.equal(
    separateCores(a.core, pack(0, 0, 0), 0, b.core, pack(3, 0, 0), 0, 0.4, work, far),
    false,
  );
  assert.deepEqual([a.girths, a.axes, b.girths, b.axes], [0, 0, 0, 0]);

  const near = createSeparation();
  assert.equal(
    separateCores(a.core, pack(0, 0, 0), 0, b.core, pack(3, 0, 0), 0, 4, work, near),
    true,
  );
  assert.ok(a.girths + b.girths > 0 && (a.girths + b.girths) % 2 === 0);
  assert.ok(a.axes + b.axes > 0);
});

for (const { name, scale, offset, dx } of [
  { name: "ordinary", scale: 1, offset: 0, dx: 4 },
  { name: "subnormal-adjacent", scale: 2 ** -500, offset: 0, dx: 4 * 2 ** -500 },
  { name: "large", scale: 2 ** 500, offset: 0, dx: 4 * 2 ** 500 },
  { name: "rotated translated centres", scale: 1, offset: 2 ** 40, dx: 4 },
])
  test(`adjacent cutoffs and ties agree with the exact capsule gap (${name})`, () => {
    const half = scale;
    const radius = 0.5 * scale;
    const gap = dx - 2 * radius;
    const a = prepareSeparationCore(capsule(half, radius));
    const b = prepareSeparationCore(capsule(half, radius));
    const work = createSeparationWorkspace([a, b]);
    const exact = createSeparation();
    assert.equal(
      separateCores(a, pack(offset, offset, 0), 0, b, pack(offset + dx, offset, 0), 0, Infinity, work, exact),
      true,
    );
    assert.ok(Math.abs(exact.distance - gap) <= 8 * Number.EPSILON * Math.abs(gap));

    const within = (limit: number): { closer: boolean; out: ISeparation } => {
      const out = createSeparation();
      const closer = separateCores(a, pack(offset, offset, 0), 0, b, pack(offset + dx, offset, 0), 0, limit, work, out);
      return { closer, out };
    };
    assert.equal(within(gap).closer, false);
    assert.equal(within(AutoMovieGeometryMath.adjacentFloat64(gap, false)).closer, false);
    assert.equal(within(AutoMovieGeometryMath.adjacentFloat64(gap, true)).closer, true);
    assert.equal(within(gap / 2).closer, false);
    const above = within(gap * 2);
    assert.equal(above.closer, true);
    assert.ok(Math.abs(above.out.distance - gap) <= 8 * Number.EPSILON * Math.abs(gap));
  });
