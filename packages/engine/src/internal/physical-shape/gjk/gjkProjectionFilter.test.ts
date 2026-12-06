import type {
  IAutoMoviePhysicalShapeHull,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, it } from "../../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEnginePhysicsGjkTypes } from "../../../physics/AutoMovieEnginePhysicsGjkTypes";
import { preparePhysicalShapeGjk } from "./preparePhysicalShapeGjk";
import { preparePhysicalShapeGjkPair } from "./preparePhysicalShapeGjkPair";
import { preparePhysicalShapeGjkSolid } from "./preparePhysicalShapeGjkSolid";
import { probeGjkExact } from "./probeGjkExact";
import { projectGjkUpper } from "./projectGjkUpper";
import { toGjkExactVector } from "./toGjkExactVector";

describe("certified GJK projections", () => {
  /**
   * Preserve first support and the directed enclosure for dense, flat cores.
   *
   * Scenarios:
   *
   * 1. A 3-4-5 support plane admits exact floor equality and retains its first tie.
   * 2. A vertex whose rounded projection ties can still lower the certified plane.
   * 3. A half-spacing radius gives the exact predecessor at four binades.
   *
   */
  it("retains first support and outward endpoints at rounded ties and binade boundaries", (): void => {
    const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const identity: IAutoMovieRigidTransform = {
      position: origin,
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
    const sphere: IAutoMoviePhysicalShapeSphere = {
      id: "point",
      kind: "sphere",
      material: "fixture",
      radius: 0,
      transform: identity,
    };
    const seed: IAutoMovieVector3 = { x: -3, y: -4, z: 0 };
    // The first two points lie on 3x + 4y = 25. The others alternate
    // duplicates on that plane with vertices strictly behind it.
    const plane: IAutoMovieVector3[] = [
      { x: 7, y: 1, z: 0 },
      { x: 3, y: 4, z: 0 },
    ];
    for (let i: number = 0; i < 32; ++i) {
      const z: number = (i % 8) / 8;
      plane.push({ x: 11, y: -2, z }, { x: 12, y: -2, z });
    }
    // The projected numerator of this closer point rounds back to -25.
    const protruding: IAutoMovieVector3[] = [
      ...plane,
      { x: 3 - 2 ** -51, y: 4, z: 0 },
    ];
    let pointReads: number = 0;
    function hull(points: IAutoMovieVector3[]): IAutoMoviePhysicalShapeHull {
      return {
        id: "plane",
        kind: "hull",
        material: "fixture",
        transform: identity,
        get points(): IAutoMovieVector3[] {
          ++pointReads;
          return points;
        },
      };
    }
    const flush: IAutoMoviePhysicalShapeHull = hull(plane);
    const raised: IAutoMoviePhysicalShapeHull = hull(protruding);
    const profiling: boolean = process.env.AUTOMOVIE_TEST_PROFILE === "1";
    const prepStart: NodeJS.CpuUsage | undefined = profiling
      ? process.cpuUsage()
      : undefined;
    const placePoint = preparePhysicalShapeGjkSolid(
      sphere,
    );
    const placeFlush = preparePhysicalShapeGjkSolid(flush);
    const placeRaised = preparePhysicalShapeGjkSolid(
      raised,
    );
    const exactFloor = preparePhysicalShapeGjk(5);
    const openFloor = preparePhysicalShapeGjk(0);
    const fixedFlush = preparePhysicalShapeGjkPair(
      sphere,
      flush,
      5,
    );
    const fixedRaised = preparePhysicalShapeGjkPair(
      sphere,
      raised,
      0,
    );
    const prep: NodeJS.CpuUsage | undefined =
      prepStart === undefined ? undefined : process.cpuUsage(prepStart);
    const readStart: NodeJS.CpuUsage | undefined = profiling
      ? process.cpuUsage()
      : undefined;
    const point: AutoMovieEnginePhysicsGjkTypes.ISolid = placePoint(identity);
    const flushResults: AutoMovieEnginePhysicsGjkTypes.IBound[] = [
      exactFloor(point, placeFlush(identity), seed),
      fixedFlush(identity, identity, seed),
    ];
    const raisedResults: AutoMovieEnginePhysicsGjkTypes.IBound[] = [
      openFloor(point, placeRaised(identity), seed),
      fixedRaised(identity, identity, seed),
    ];
    const elapsed: NodeJS.CpuUsage | undefined =
      readStart === undefined ? undefined : process.cpuUsage(readStart);
    const firstLength: number = Math.sqrt(50);
    for (const result of flushResults)
      assert(result.lower === 5 &&
          result.upper >= firstLength &&
          nclose(result.upper, firstLength, 1e-13) &&
          result.axis !== seed &&
          result.axis?.x === -3 &&
          result.axis.y === -4, "the first tied vertex gives the feasible upper at exact floor equality");
    for (const result of raisedResults)
      assert(result.lower <= 5 - 2 ** -50 &&
          nclose(result.lower, 5, 1e-13) &&
          result.upper >= firstLength &&
          nclose(result.upper, firstLength, 1e-13), "the rounded tie keeps the first vertex and includes the closer plane");
    assert.deepEqual(pointReads, 4, "each hull is read once by each preparation");
    if (prep !== undefined && elapsed !== undefined)
      console.log(
        `GJK plane CPU seconds prepare=${(prep.user + prep.system) / 1e6} read=${(elapsed.user + elapsed.system) / 1e6} hullReads=${pointReads} pairSamples=${flushResults.length + raisedResults.length} supportVertices=${2 * (plane.length + protruding.length + 2)}`,
      );

    const read = preparePhysicalShapeGjk();
    for (const distance of [2 ** -1020, 2 ** -970, 1, 2 ** 970]) {
      const measured: AutoMovieEnginePhysicsGjkTypes.IBound = read(point, {
        points: [{ x: distance, y: 0, z: 0 }],
        radius: distance * 2 ** -54,
      });
      assert(measured.lower === distance - distance * 2 ** -53 &&
          measured.upper === distance &&
          measured.axis?.x !== undefined &&
          measured.axis.x < 0, "the exact signed distance lies midway between adjacent values");
    }
  });

  it("skips the exact projection of every vertex strictly behind the support plane without moving its maximum", (): void => {
    // Toward (-3, -4, 0): (7, 1), (3, 4) and the 32 (11, -2, z) duplicates tie at -25;
    // the 32 (12, -2, z) vertices lie behind at -28.
    const direction: IAutoMovieVector3 = { x: -3, y: -4, z: 0 };
    let reads: number = 0;
    const vertices: IAutoMovieVector3[] = [
      [7, 1, 0],
      [3, 4, 0],
      ...Array.from({ length: 32 }, (_, i) => [
        [11, -2, (i % 8) / 8],
        [12, -2, (i % 8) / 8],
      ]).flat(),
    ].map(([x, y, z]) => ({
      get x(): number {
        ++reads;
        return x!;
      },
      get y(): number {
        ++reads;
        return y!;
      },
      get z(): number {
        ++reads;
        return z!;
      },
    }));
    const probe = probeGjkExact(vertices, direction);
    // One read per coordinate scanned, again for each of the 34 tied vertices'
    // exact projections, and once more for the returned first winner.
    assert.equal(reads, 3 * 66 + 3 * 34 + 3);
    assert.deepEqual(probe.point, toGjkExactVector({ x: 7, y: 1, z: 0 }));
    // The unfiltered scan projects all 66 exactly to the same maximum.
    reads = 0;
    let maximum: number = -Infinity;
    for (const vertex of vertices) {
      const px: number = vertex.x * direction.x;
      const py: number = vertex.y * direction.y;
      const pz: number = vertex.z * direction.z;
      maximum = Math.max(maximum, projectGjkUpper(vertex.x, vertex.y, vertex.z, direction, px, py, pz));
    }
    assert.equal(reads, 3 * 66 * 2);
    assert.ok(Object.is(probe.maximum, maximum) && maximum >= -25);
  });
});
