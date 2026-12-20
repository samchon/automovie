import { AutoMovieGeometryMath, AutoMovieGeometryPhysics } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type {
  IAutoMovieHumanToothPlacement,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_MOUTH_CLOSED } from "../mouth/HUMAN_MOUTH_CLOSED";
import { humanBiteClearance } from "./humanBiteClearance";
import { humanMouthArchEnvelope } from "./humanMouthArchEnvelope";
import { humanToothCrownSections } from "./humanToothCrownSections";

/** Eight corners of an axis-aligned box spanning `[min, max]` per axis, metres. */
function box(
  min: readonly [number, number, number],
  max: readonly [number, number, number],
): IAutoMovieVector3[] {
  const points: IAutoMovieVector3[] = [];
  for (const x of [min[0], max[0]])
    for (const y of [min[1], max[1]])
      for (const z of [min[2], max[2]])
        points.push({ x, y, z });
  return points;
}

/** One upright incisor placement on the +Z side for bite-clearance tests, mm. */
function incisor(
  jaw: "upper" | "lower",
  neckY: number,
  height: number = 10,
): IAutoMovieHumanToothPlacement {
  return {
    name: `${jaw}.right.centralIncisor`,
    crown: { name: "centralIncisor", width: 8, height, depth: 7, neck: 6, kind: "incisor" },
    jaw,
    neck: [0, neckY, 5],
    axis: [0, jaw === "upper" ? -1 : 1, 0],
    along: [0, 0, 1],
    out: [1, 0, 0],
  };
}

describe("humanBiteClearance", (): void => {
  test("GJK distance between two separated boxes equals the analytic gap within 1e-9", (): void => {
    const gjk = AutoMovieGeometryPhysics.preparePhysicalShapeGjk();
    const clear = AutoMovieGeometryPhysics.preparePhysicalShapeGjk(0);
    // Face-to-face separation along Y: gap = 0.0035 m.
    const a = { points: box([0, 0, 0], [0.01, 0.01, 0.01]), radius: 0 };
    const b = { points: box([0, 0.0135, 0], [0.01, 0.0235, 0.01]), radius: 0 };
    const faceGap = gjk(a, b);
    assert.ok(Math.abs(faceGap.lower - 0.0035) < 1e-9, `lower ${faceGap.lower}`);
    assert.ok(Math.abs(faceGap.upper - 0.0035) < 1e-9, `upper ${faceGap.upper}`);
    assert.ok(clear(a, b).lower > 0, "floor=0 certifies separation");

    // Corner-to-corner 3D separation: (dx, dy, dz) = (0.003, 0.004, 0.012) -> norm = 0.013 m.
    const c = { points: box([0.013, 0.014, 0.022], [0.023, 0.024, 0.032]), radius: 0 };
    const cornerGap = gjk(a, c);
    const expected: number = Math.hypot(0.003, 0.004, 0.012);
    assert.ok(Math.abs(cornerGap.lower - expected) < 1e-9, `lower ${cornerGap.lower}`);
    assert.ok(Math.abs(cornerGap.upper - expected) < 1e-9, `upper ${cornerGap.upper}`);
    assert.ok(clear(a, c).lower > 0, "floor=0 certifies corner separation");

    // Widened solids subtract both radii from the hull distance.
    const radius: number = 0.0005;
    const widened = gjk({ ...a, radius }, { ...b, radius });
    assert.ok(Math.abs(widened.lower - (0.0035 - 2 * radius)) < 1e-9, `widened lower ${widened.lower}`);
    assert.ok(Math.abs(widened.upper - (0.0035 - 2 * radius)) < 1e-9, `widened upper ${widened.upper}`);
  });

  test("returns zero for separated opposing crowns and separates overlapping crowns along Y", (): void => {
    // Upper edge at y = 0 (neck 10, height 10 down); lower edge at y = -2 (neck -12, height 10 up) -> 2 mm clear.
    assert.equal(humanBiteClearance([incisor("upper", 10), incisor("lower", -12)]), 0);

    // Lower tip penetrates upper tip by 1.5 mm (upper edge at y = 0, lower edge at y = +1.5).
    // With radius = HUMAN_MOUTH_CLOSED (0.02 mm) on each crown, clearing both widened hulls requires
    // 1.5 + 2 * HUMAN_MOUTH_CLOSED = 1.54 mm, bracketed by bisection to within HUMAN_MOUTH_CLOSED.
    const overlap: number = 1.5;
    const drop: number = humanBiteClearance([incisor("upper", 10), incisor("lower", -10 + overlap)]);
    const expected: number = overlap + 2 * HUMAN_MOUTH_CLOSED;
    assert.ok(
      drop >= expected - 1e-6 && drop <= expected + HUMAN_MOUTH_CLOSED + 1e-6,
      `expected drop in [${expected}, ${expected + HUMAN_MOUTH_CLOSED}] mm, got ${drop} mm`,
    );

    // Laterally disjoint extra crown must not change clearance.
    const farLower: IAutoMovieHumanToothPlacement = {
      ...incisor("lower", -8),
      name: "lower.right.secondMolar",
      neck: [-40, -8, 30],
    };
    const withDisjoint: number = humanBiteClearance([
      incisor("upper", 10),
      incisor("lower", -10 + overlap),
      farLower,
    ]);
    assert.equal(withDisjoint, drop);

    // Deterministic work-count guard: left-side mirrored crowns (`neck[2] <= 0`)
    // are filtered before hull construction (0 `crown` reads), and each
    // right-side crown builds its convex hull once regardless of how many
    // opposing crowns exist (O(U + L), never O(U * L) hull rebuilds).
    let leftCrownReads: number = 0;
    let rightCrownReads: number = 0;
    function trackCrown(
      tooth: IAutoMovieHumanToothPlacement,
      onRead: () => void,
    ): IAutoMovieHumanToothPlacement {
      return new Proxy(tooth, {
        get(
          target: IAutoMovieHumanToothPlacement,
          prop: string | symbol,
        ): unknown {
          if (prop === "crown") onRead();
          return Reflect.get(target, prop);
        },
      });
    }
    const leftMirror: IAutoMovieHumanToothPlacement = trackCrown(
      {
        ...incisor("upper", 10),
        name: "upper.left.centralIncisor",
        neck: [0, 10, -5],
      },
      (): void => {
        ++leftCrownReads;
      },
    );
    const rightSingle: IAutoMovieHumanToothPlacement = trackCrown(
      incisor("upper", 10),
      (): void => {
        ++rightCrownReads;
      },
    );
    humanBiteClearance([
      rightSingle,
      leftMirror,
      incisor("lower", -10 + overlap),
    ]);
    const singlePairReads: number = rightCrownReads;
    assert.strictEqual(
      leftCrownReads,
      0,
      "left-side mirrored crowns must never read crown geometry during bite clearance",
    );

    rightCrownReads = 0;
    const manyDisjointLowers: IAutoMovieHumanToothPlacement[] = Array.from(
      { length: 8 },
      (_: unknown, k: number): IAutoMovieHumanToothPlacement => ({
        ...incisor("lower", -8),
        name: `lower.right.disjoint${k}`,
        neck: [-25 - k * 12, -8, 12 + k * 4],
      }),
    );
    const dropWithMany: number = humanBiteClearance([
      rightSingle,
      leftMirror,
      incisor("lower", -10 + overlap),
      ...manyDisjointLowers,
    ]);
    assert.strictEqual(dropWithMany, drop);
    assert.strictEqual(leftCrownReads, 0);
    assert.strictEqual(
      rightCrownReads,
      singlePairReads,
      "adding 8 opposing crowns must not re-read the upper crown hull (O(1) per crown)",
    );

    // In-place mutation of a previously disjoint lower crown into deeper
    // overlap must immediately increase the computed clearance drop.
    const mutableLower: IAutoMovieHumanToothPlacement = {
      ...farLower,
      neck: [-40, -8, 30],
    };
    const beforeShift: number = humanBiteClearance([
      incisor("upper", 10),
      mutableLower,
    ]);
    assert.strictEqual(beforeShift, 0);
    mutableLower.neck = [0, -7, 5];
    const afterShift: number = humanBiteClearance([
      incisor("upper", 10),
      mutableLower,
    ]);
    assert.ok(
      afterShift > drop,
      `in-place neck mutation into 3 mm overlap must exceed 1.5 mm drop (${drop}), got ${afterShift}`,
    );
  });

  test("humanMouthArchEnvelope matches direct Minkowski 32-gon expansion across positive and zero clearance", (): void => {
    const teeth: IAutoMovieHumanToothPlacement[] = [
      incisor("upper", 10),
      {
        ...incisor("lower", -10),
        name: "lower.right.canine",
        neck: [-6, -10, 14],
      },
      {
        ...incisor("upper", 10),
        name: "upper.left.canine",
        neck: [-6, 10, -14],
      },
    ];
    for (const clearance of [0, 1.8]) {
      const fast: (x: number) => number = humanMouthArchEnvelope(
        teeth,
        clearance,
      );
      const radius: number = clearance / Math.cos(Math.PI / 32);
      const rawPoints: IAutoMovieVector3[] = [];
      for (const tooth of teeth) {
        const crown: ReturnType<typeof humanToothCrownSections> =
          humanToothCrownSections(tooth);
        const r: number = (1 + crown.shoulder) / 2;
        for (const [above, half, labial, lingual] of crown.held) {
          const cx: number = tooth.neck[0] + crown.axis[0] * above;
          const cz: number = tooth.neck[2] + crown.axis[2] * above;
          const reaches: readonly [number, number][] = [
            [half, 0],
            [-half, 0],
            [0, labial],
            [0, -lingual],
            [r * half, r * labial],
            [-r * half, r * labial],
            [r * half, -r * lingual],
            [-r * half, -r * lingual],
          ];
          for (const [a, b] of reaches) {
            const px: number = cx + crown.u[0] * a + crown.v[0] * b;
            const pz: number = cz + crown.u[2] * a + crown.v[2] * b;
            for (let k: number = 0; k < 32; ++k) {
              const angle: number = (2 * Math.PI * k) / 32;
              rawPoints.push({
                x: px + radius * Math.cos(angle),
                y: 0,
                z: pz + radius * Math.sin(angle),
              });
            }
          }
        }
      }
      const refHull: IAutoMovieVector3[] =
        AutoMovieGeometryMath.prepareConvexHull2D()(rawPoints);
      function reference(x: number): number {
        let reach: number = 0;
        for (let i: number = 0; i < refHull.length; ++i) {
          const a: IAutoMovieVector3 = refHull[i]!;
          const b: IAutoMovieVector3 = refHull[(i + 1) % refHull.length]!;
          if ((a.x - x) * (b.x - x) > 0 || a.x === b.x) continue;
          const z: number = a.z + ((b.z - a.z) * (x - a.x)) / (b.x - a.x);
          reach = Math.max(reach, Math.abs(z));
        }
        return reach;
      }
      for (const x of [-12, -8, -4, 0, 2, 5]) {
        assert.ok(
          Math.abs(fast(x) - reference(x)) <= 1e-12,
          `clearance=${clearance} x=${x}: ${fast(x)} vs ${reference(x)}`,
        );
      }
    }

    // Prepare-vs-sample closure guard: calling the returned envelope `(x) => number`
    // 100 times must perform zero reads on the input `teeth` array or tooth fields.
    let toothAccesses: number = 0;
    const proxiedTeeth: IAutoMovieHumanToothPlacement[] = teeth.map(
      (tooth: IAutoMovieHumanToothPlacement): IAutoMovieHumanToothPlacement =>
        new Proxy(tooth, {
          get(
            target: IAutoMovieHumanToothPlacement,
            prop: string | symbol,
          ): unknown {
            ++toothAccesses;
            return Reflect.get(target, prop);
          },
        }),
    );
    const trackedTeeth: readonly IAutoMovieHumanToothPlacement[] = new Proxy(
      proxiedTeeth,
      {
        get(
          target: IAutoMovieHumanToothPlacement[],
          prop: string | symbol,
        ): unknown {
          if (typeof prop === "string" && /^\d+$/.test(prop)) ++toothAccesses;
          return Reflect.get(target, prop);
        },
      },
    );
    const envelope: (x: number) => number = humanMouthArchEnvelope(
      trackedTeeth,
      1.8,
    );
    assert.ok(toothAccesses > 0, "prepare phase must read input teeth once");
    toothAccesses = 0;
    for (let i: number = 0; i < 100; ++i) envelope(-15 + i * 0.25);
    assert.strictEqual(
      toothAccesses,
      0,
      "returned humanMouthArchEnvelope closure must not re-read teeth during sampling",
    );
  });
});
