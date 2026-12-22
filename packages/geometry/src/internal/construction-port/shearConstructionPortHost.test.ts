import { AutoMovieGeometryResultOperations } from "../../operations/AutoMovieGeometryResultOperations";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionPortLoop,
  IAutoMovieGeometryError,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import type { ISolidSurfaceJet1 } from "../solid-join/ISolidSurfaceJet1";

import { solidSurfaceJet1 } from "../solid-join/solidSurfaceJet1";
import { shearConstructionPortHost } from "./shearConstructionPortHost";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

describe("shearConstructionPortHost", () => {
  // A cylinder of radius 80 mm about +y, station u in millimetres down -y, phase v from +x toward +z.
  const R: number = 80;
  const at = (u: number, v: number): AutoMovieVector3Tuple => [R * Math.cos(v), -u, R * Math.sin(v)];
  const cylinder: IAutoMovieSolidSurface = {
    name: "wall",
    orientation: 1,
    period: 2 * Math.PI,
    domain: [0, 200],
    jet: (u: number, v: number) => ({
      success: true as const,
      value: {
        p: at(u, v),
        u: [0, -1, 0] as AutoMovieVector3Tuple,
        v: [-R * Math.sin(v), 0, R * Math.cos(v)] as AutoMovieVector3Tuple,
        uu: [0, 0, 0] as AutoMovieVector3Tuple,
        uv: [0, 0, 0] as AutoMovieVector3Tuple,
        vv: [-R * Math.cos(v), 0, -R * Math.sin(v)] as AutoMovieVector3Tuple,
      },
    }),
  };
  const readJet = (surface: IAutoMovieSolidSurface, u: number, v: number): IAutoMovieSolidSurface.IJet => {
    const res = surface.jet(u, v);
    assert.ok(res.success);
    return res.value;
  };
  const loop: IAutoMovieConstructionPortLoop = {
    centre: { station: 0.1, phase: 0.2 },
    semi: { stationMetres: 0.00002, phaseRadians: 0.3 },
    sense: 1,
    bend: [-0.0027, -0.0003, 0, -0.0003, -0.0027],
  };

  test("reads the host at the station moved by the bend", () => {
    const shear = shearConstructionPortHost(cylinder, loop, 1);
    for (const v of [0.2, 0.35, 0.5, -0.1, 0.2 + 2 * Math.PI]) {
      const [u] = shear.toHost([100, v]);
      const p = readJet(shear.surface, 100, v).p;
      const q = readJet(cylinder, u, v).p;
      p.forEach((x, i) => assert.ok(Math.abs(x - q[i]!) < 1e-12, `${v}: ${p} vs ${q}`));
      const back = shear.fromHost(u, v);
      assert.ok(Math.abs(back[0] - 100) < 1e-12 && back[1] === v);
    }
    // The centre's phase reads the middle offset; a semi-axis away, the last.
    assert.ok(Math.abs(shear.toHost([100, 0.2])[0] - 100) < 1e-12);
    assert.ok(Math.abs(shear.toHost([100, 0.5])[0] - 97.3) < 1e-9);
    assert.ok(Math.abs(shear.toHost([100, 0.2 + 2 * Math.PI])[0] - 100) < 1e-9, "a whole turn away reads the same branch");
  });

  test("a sheared point keeps its fallback jet's warning and original station", (): void => {
    const warning: IAutoMovieGeometryError = {
      ...refuseGeometry("surface", "host station").errors[0]!, severity: "warning",
    };
    const host: IAutoMovieSolidSurface = {
      ...cylinder,
      jet: (u, v) => ({ ...cylinder.jet(u, v), warnings: [warning] }),
    };
    const shear: ReturnType<typeof shearConstructionPortHost> = shearConstructionPortHost(host, loop, 1);
    const sampled: ReturnType<NonNullable<IAutoMovieSolidSurface["point"]>> =
      shear.surface.point!(100, 0.2);
    assert.ok(sampled.success);
    assert.deepEqual(sampled.warnings, [warning]);
    // The centre knot has zero bend. Its y coordinate is exactly -station in mm.
    assert.equal(sampled.value[1], -100);
  });

  test("gives the chain rule's 2-jet, matching central differences", () => {
    const shear = shearConstructionPortHost(cylinder, loop, 1);
    const h: number = 1e-4;
    for (const v of [0.06, 0.27, 0.44]) {
      const u: number = 100;
      const j = readJet(shear.surface, u, v);
      const P = (a: number, b: number) => readJet(shear.surface, a, b).p;
      const d = (f: (s: number) => AutoMovieVector3Tuple): AutoMovieVector3Tuple => {
        const a = f(h), b = f(-h);
        return [0, 1, 2].map((i) => (a[i]! - b[i]!) / (2 * h)) as AutoMovieVector3Tuple;
      };
      const pv = d((s) => P(u, v + s));
      const pvv = d((s) => readJet(shear.surface, u, v + s).v);
      const puv = d((s) => readJet(shear.surface, u + s, v).v);
      for (const [name, a, b, tol] of [
        ["v", j.v, pv, 1e-5],
        ["vv", j.vv, pvv, 1e-4],
        ["uv", j.uv, puv, 1e-6],
      ] as const)
        a.forEach((x, i) => assert.ok(Math.abs(x - b[i]!) < tol, `${name} at ${v}: ${a} vs ${b}`));
    }
  });

  test("shrinks the host's station domain by the bend's range over the reach", () => {
    const shear = shearConstructionPortHost(cylinder, loop, 1);
    const [d0, d1] = shear.surface.domain!;
    // The bend sampled densely over shares -1 to 1, millimetres.
    const offsets: number[] = Array.from({ length: 4001 }, (_, i) => shear.toHost([0, 0.2 + 0.3 * (-1 + i / 2000)])[0]);
    const low: number = Math.min(...offsets);
    const high: number = Math.max(...offsets);
    assert.ok(low <= -2.7 + 1e-9 && high >= -1e-9, `${low} ${high}`);
    assert.ok(Math.abs(d0 - (0 - low)) < 1e-6 && Math.abs(d1 - (200 - high)) < 1e-6, `${d0} ${d1}`);
  });

  test("registers solidSurfaceJet1 delegating to host D1 with 0-ULP parity and zero D2 host calls", (): void => {
    let d2Calls: number = 0;
    let d1Calls: number = 0;
    const tracked: IAutoMovieSolidSurface = {
      ...cylinder,
      jet: (u: number, v: number) => {
        ++d2Calls;
        return cylinder.jet(u, v);
      },
    };
    solidSurfaceJet1.set(tracked, (u: number, v: number) => {
      ++d1Calls;
      return {
        success: true,
        value: {
          p: at(u, v),
          u: [0, -1, 0],
          v: [-R * Math.sin(v), 0, R * Math.cos(v)],
        },
      };
    });
    const shear = shearConstructionPortHost(tracked, loop, 1);
    const read1: ReturnType<typeof solidSurfaceJet1.get> =
      solidSurfaceJet1.get(shear.surface);
    assert.ok(read1 !== undefined);
    const reference = shearConstructionPortHost(cylinder, loop, 1);
    const phases: readonly number[] = [0.06, 0.27, 0.44];
    for (const v of phases) {
      const res = read1(100, v);
      assert.ok(res.success);
      const actual: ISolidSurfaceJet1 = res.value;
      const expected: IAutoMovieSolidSurface.IJet = readJet(
        reference.surface,
        100,
        v,
      );
      for (let k: number = 0; k < 3; ++k) {
        assert.ok(Object.is(actual.p[k], expected.p[k]));
        assert.ok(Object.is(actual.u[k], expected.u[k]));
        assert.ok(Object.is(actual.v[k], expected.v[k]));
      }
    }
    assert.equal(d2Calls, 0);
    assert.equal(d1Calls, phases.length);
  });
});
