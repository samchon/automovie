import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionSplit } from "@automovie/interface";

import { readGeometryRefusal } from "../test/engine/geometry/readGeometryRefusal";
import { requireGeometryValue } from "../test/engine/geometry/requireGeometryValue";
import { deriveConstructionSplitCompose } from "./deriveConstructionSplitCompose";
import type {
  IAutoMovieConstructionSplitCompose,
} from "../../geometry/construction/IAutoMovieConstructionSplitCompose";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";

/*
 * Two cylinders of radius 9 mm cross the end plane z = -30 mm about x = +-7.5
 * mm, leaning apart by b, under an elliptic host ring through their two forks
 * (0, +-y*, -30), y* = sqrt(81 - (7.5 cos b)^2). Millimetres throughout; the
 * declared plane is in metres, as authored.
 */
const B: number = 0.3;
const TURN: number = 2 * Math.PI;
const RAIL: number = 6;
const FORK_X: number = 7.5 * AutoMovieGeometryMath.cos(B);
const FORK_Y: number = Math.sqrt(81 - FORK_X * FORK_X);
const STATIONS: number[] = Array.from({ length: 10 }, (_: unknown, k: number): number => -12 + 8 * k);
const COMPOSE: IAutoMovieConstructionSplit.ICompose = { frame: "tree", plane: { point: [0, 0, -0.03], normal: [0, 0, -1] } };

const add = (a: readonly number[], b: readonly number[], s: number = 1): AutoMovieVector3Tuple => [a[0]! + s * b[0]!, a[1]! + s * b[1]!, a[2]! + s * b[2]!];
const dot = (a: readonly number[], b: readonly number[]): number => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;

/* A cylinder of radius 9 about (x, 0, -30) whose stations run along its leaning axis away from the host. */
function finger(name: string, x: number, lean: number): IAutoMovieConstructionSplitCompose.IChild {
  const axis: AutoMovieVector3Tuple = [AutoMovieGeometryMath.sin(lean), 0, -AutoMovieGeometryMath.cos(lean)];
  const u: AutoMovieVector3Tuple = [AutoMovieGeometryMath.cos(lean), 0, AutoMovieGeometryMath.sin(lean)];
  const v: AutoMovieVector3Tuple = [0, 1, 0];
  const surface: IAutoMovieSolidSurface = {
    name,
    orientation: 1,
    period: TURN,
    domain: [STATIONS[0]!, STATIONS[STATIONS.length - 1]!],
    jet: (station: number, phase: number) => {
      const radial: AutoMovieVector3Tuple = add(add([0, 0, 0], u, 9 * AutoMovieGeometryMath.cos(phase)), v, 9 * AutoMovieGeometryMath.sin(phase));
      const tangent: AutoMovieVector3Tuple = add(add([0, 0, 0], u, -9 * AutoMovieGeometryMath.sin(phase)), v, 9 * AutoMovieGeometryMath.cos(phase));
      return {
        success: true,
        value: {
          p: add(add([x, 0, -30], axis, station), radial),
          u: axis,
          v: tangent,
          uu: [0, 0, 0],
          uv: [0, 0, 0],
          vv: add([0, 0, 0], radial, -1),
        },
      };
    },
  };
  return { name, surface, into: 1, stations: STATIONS, rail: RAIL, basis: { origin: [x, 0, -30], x: u, y: v, z: axis } };
}

/* An elliptic ring of half extents rx and ry at station 30, that is z = -30. */
function host(rx: number, ry: number): IAutoMovieConstructionSplitCompose.IHostRing {
  const ring = (station: number, phase: number): AutoMovieVector3Tuple => [rx * AutoMovieGeometryMath.cos(phase), ry * AutoMovieGeometryMath.sin(phase), -station];
  return {
    station: 30,
    basis: { origin: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] },
    surface: {
      name: "trunk",
      orientation: 1,
      period: TURN,
      jet: (station: number, phase: number) => ({
        success: true,
        value: {
          p: ring(station, phase),
          u: [0, 0, -1],
          v: [-rx * AutoMovieGeometryMath.sin(phase), ry * AutoMovieGeometryMath.cos(phase), 0],
          uu: [0, 0, 0],
          uv: [0, 0, 0],
          vv: [-rx * AutoMovieGeometryMath.cos(phase), -ry * AutoMovieGeometryMath.sin(phase), 0],
        },
      }),
    },
  };
}

function derive(
  ring: IAutoMovieConstructionSplitCompose.IHostRing,
  compose: IAutoMovieConstructionSplit.ICompose = COMPOSE,
): ReturnType<typeof deriveConstructionSplitCompose> {
  return deriveConstructionSplitCompose({ compose, host: ring, children: [finger("f.0", 7.5, B), finger("f.2", -7.5, -B)], count: 8 });
}

describe("deriveConstructionSplitCompose", (): void => {
  test("forks the seam where its plane crosses the host ring and reads its valley from the children's skins", (): void => {
    const ring = host(17, FORK_Y);
    const derived: IAutoMovieConstructionSplitCompose.IDerived = requireGeometryValue(derive(ring));
    // Mirror symmetry puts the one seam in the plane x = 0.
    assert.equal(derived.seams.length, 1);
    const [a, b] = derived.seams[0]!;
    assert.ok(a < b && b - a < TURN, `phases ${a}, ${b}`);
    for (const phase of [a, b]) {
      const p: readonly number[] = requireGeometryValue(ring.surface.jet(ring.station, phase)).p;
      assert.ok(Math.abs(p[0]!) <= 1e-9 && Math.abs(Math.abs(p[1]!) - FORK_Y) <= 1e-9, `fork ${p}`);
    }
    const [heading] = derived.headings;
    assert.ok(Math.abs(heading![0]) <= 1e-9 && Math.abs(heading![1]) <= 1e-9 && Math.abs(Math.abs(heading![2]) - 1) <= 1e-9, `heading ${heading}`);
    // Midway along the chord (y = 0) the seam plane meets f.0's skin where
    // (d sin b + 7.5 cos b) = 9, d mm below the end plane.
    const middle = derived.valleys[0]!.find(([along]: [number, number]): boolean => Math.abs(along - FORK_Y) <= 1e-9);
    assert.ok(middle !== undefined, JSON.stringify(derived.valleys));
    const deep: number = (9 - 7.5 * AutoMovieGeometryMath.cos(B)) / AutoMovieGeometryMath.sin(B);
    assert.ok(Math.abs(middle[1] - deep) <= 1e-6, `depth ${middle[1]} vs ${deep}`);
    assert.ok(derived.valleys[0]!.every(([along]: [number, number]): boolean => along > 0 && along < 2 * FORK_Y));
  });

  test("finds each fork on the host's ring in a few readings", (): void => {
    const ring = host(17, FORK_Y);
    let reads: number = 0;
    requireGeometryValue(derive({
      ...ring,
      surface: { ...ring.surface, jet: (u: number, v: number) => { ++reads; return ring.surface.jet(u, v); } },
    }));
    // 64 places on the ring, the two forks again for the valley, and the two searches between neighbouring places. Bisection
    // alone takes 50 readings for each search.
    assert.ok(reads <= 64 + 2 + 2 * 16, `${reads} readings`);
  });

  test("cuts each child's rail by the end and seam planes moved the rail distance along its axis", (): void => {
    const derived: IAutoMovieConstructionSplitCompose.IDerived = requireGeometryValue(derive(host(17, FORK_Y)));
    const child: IAutoMovieConstructionSplitCompose.IChild = finger("f.0", 7.5, B);
    const axis: AutoMovieVector3Tuple = child.basis.z;
    // f.0 keeps x > 0 of the seam plane and z < -30 of the end plane; with no
    // rounding its rail is the zero set of the plain minimum of the two.
    let residual: number = 0;
    for (let k: number = 0; k < 16; ++k) {
      const phase: number = (TURN * k) / 16;
      const station: number = requireGeometryValue(derived.cuts[0]!.at(phase)).station;
      const p: readonly number[] = add(requireGeometryValue(child.surface.jet(station, phase)).p, axis, -RAIL);
      residual = Math.max(residual, Math.abs(Math.min(dot([0, 0, -1], add(p, [0, 0, -30], -1)), dot([1, 0, 0], p))));
    }
    assert.ok(residual <= 1e-7, `rail residual ${residual}`);
  });

  test("refuses a plane without a normal and a host ring farther from the outline than the rail", (): void => {
    assert.equal(
      readGeometryRefusal(derive(host(17, FORK_Y), { frame: "tree", plane: { point: [0, 0, -0.03], normal: [0, 0, 0] } })),
      "the composed end's plane has no normal",
    );
    const refusal: string = readGeometryRefusal(derive(host(34, 16)));
    assert.match(refusal, /from the composed outline in the end plane, more than the band's length 6 mm/);
    // A leaning cylinder's section reaches 9 / cos b from its middle, so the ring's end at x = 34 is the farthest place.
    const far: number = Number(/up to ([\d.]+) mm/.exec(refusal)![1]);
    assert.ok(Math.abs(far - (34 - 7.5 - 9 / AutoMovieGeometryMath.cos(B))) <= 1e-9, `${far}`);
  });
});
