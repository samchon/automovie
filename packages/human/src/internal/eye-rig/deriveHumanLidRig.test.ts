import {
  AutoMovieGeometryKinematicsOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigOperations as Rig,
  AutoMovieGeometrySkinning,
} from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose } from "@automovie/config";

import type {
  AutoMovieQuaternionTuple,
  AutoMovieSkinHelperBone,
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieConstructionRealization,
  IAutoMovieBone,
  IAutoMovieExpressionJoint,
  IAutoMovieHelperBone,
  IAutoMovieHelperPose,
  IAutoMovieJointPose,
  IAutoMovieMeshMorphTarget,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanRigidMotion } from "../face-units/IHumanRigidMotion";
import type { IHumanDerivedSkinRig } from "../skin-rig/IHumanDerivedSkinRig";
import type { IHumanHarmonicField } from "../skin-rig/IHumanHarmonicField";
import { deriveHumanJawRig } from "../skin-rig/deriveHumanJawRig";
import { deriveHumanSkinSkeleton } from "../skin-rig/deriveHumanSkinSkeleton";
import { prepareHumanHarmonicField } from "../skin-rig/prepareHumanHarmonicField";
import { prepareHumanSkinTargetShape } from "../skin-rig/prepareHumanSkinTargetShape";
import { createHumanSkinTubeFace } from "../test/skin-rig/createHumanSkinTubeFace";
import { createHumanSkinTubeFrames } from "../test/skin-rig/createHumanSkinTubeFrames";
import { HUMAN_EYE_TURN } from "./HUMAN_EYE_TURN";
import { HUMAN_LID_LAW } from "./HUMAN_LID_LAW";
import type { IHumanGlobeRadius } from "./IHumanGlobeRadius";
import type { IHumanLidPoint } from "./IHumanLidPoint";
import type { IHumanLidRig } from "./IHumanLidRig";
import type { IHumanLidSample } from "./IHumanLidSample";
import type { IHumanLidShift } from "./IHumanLidShift";
import { blendHumanSkinMotions } from "./blendHumanSkinMotions";
import { deriveHumanLidMargins } from "./deriveHumanLidMargins";
import { deriveHumanLidRig } from "./deriveHumanLidRig";
import { extendHumanLidShares } from "./extendHumanLidShares";
import { prepareHumanGlobeRadius } from "./prepareHumanGlobeRadius";
import { prepareHumanLidChords } from "./prepareHumanLidChords";
import { prepareHumanLidSurface } from "./prepareHumanLidSurface";
import { prepareHumanLidTargets } from "./prepareHumanLidTargets";
import { selectHumanLidTriangles } from "./selectHumanLidTriangles";
import { weighHumanLids } from "./weighHumanLids";

/** A synthetic globe radius, metres. */
const RADIUS: number = 0.012;

/** The synthetic fissure's margins, degrees above the gaze axis. */
const UPPER: number = 12;
const LOWER: number = -25;

/**
 * Two spherical globes on the tube skeleton's eyes and a lid sheet over each
 * at 0.2 mm, open between the margins, each lid's share falling from 0.9 at
 * its margin to none 45 to 58 degrees away.
 */
function syntheticLids(): {
  rig: IHumanDerivedSkinRig;
  restBones: readonly IAutoMovieResolvedBone[];
  lids: IHumanLidRig;
  input: Parameters<typeof deriveHumanLidRig>[0];
  positions: number[];
} {
  const frames = createHumanSkinTubeFrames();
  const rig: IHumanDerivedSkinRig = deriveHumanSkinSkeleton(
    frames,
    deriveHumanJawRig(frames.get("eye")!.origin, createHumanSkinTubeFace().mouth),
    "lids",
  );
  const restBones = AutoMovieGeometryKinematicsOperations.prepareResolvePose(
    rig.skeleton,
    rig.jointAxes,
    rig.restFrames,
  )({ skeleton: "lids", root: null, joints: [] });
  const globe: number[] = [];
  for (let i: number = 0; i <= 36; ++i)
    for (let j: number = 0; j < 36; ++j) {
      const a: number = (i * Math.PI) / 36;
      const b: number = (j * 2 * Math.PI) / 36;
      globe.push(
        RADIUS * Math.cos(a),
        RADIUS * Math.sin(a) * Math.cos(b),
        RADIUS * Math.sin(a) * Math.sin(b),
      );
    }
  const positions: number[] = [];
  const upper: number[] = [];
  const lower: number[] = [];
  const eyes = (["leftEye", "rightEye"] as const).map((bone) => {
    const centre = rig.jointPositions.get(bone)!;
    for (let phi: number = -70; phi <= 70; phi += 1)
      for (let theta: number = -30; theta <= 30; theta += 2) {
        if (phi > LOWER && phi < UPPER) continue;
        const p: number = (phi * Math.PI) / 180;
        const t: number = (theta * Math.PI) / 180;
        const r: number = RADIUS + 0.0002;
        positions.push(
          centre[0] + r * Math.cos(p) * Math.cos(t),
          centre[1] + r * Math.sin(p),
          centre[2] + r * Math.cos(p) * Math.sin(t),
        );
        upper.push(phi >= UPPER ? 0.9 * (1 - (phi - UPPER) / 58) : 0);
        lower.push(phi <= LOWER ? 0.9 * (1 - (LOWER - phi) / 45) : 0);
      }
    return {
      bone,
      rest: rig.skeleton.bones.find((b: IAutoMovieBone): boolean => b.bone === bone)!.rest,
      centre,
      globe,
    };
  });
  const input: Parameters<typeof deriveHumanLidRig>[0] = {
    positions,
    upper: Float64Array.from(upper),
    lower: Float64Array.from(lower),
    eyes,
  };
  const lids: IHumanLidRig | null = deriveHumanLidRig(input);
  assert.ok(lids !== null, "the synthetic lids rest on their globes");
  return { rig, restBones, lids, input, positions };
}

describe("deriveHumanLidRig", (): void => {
  test("a clear lid reads the globe once a vertex while a piercing chord still projects", (): void => {
    // The section x + rho = R has its greatest radius at the pole.
    const radius: IHumanGlobeRadius = prepareHumanGlobeRadius([
      RADIUS, 0, 0, 0, RADIUS, 0, -RADIUS, 0, 0,
    ]);
    const points: Map<number, IHumanLidPoint> = new Map();
    const samples: Map<number, IHumanLidSample> = new Map();
    for (let v: number = 0; v < 3; ++v) {
      const rest: AutoMovieVector3Tuple = [1.1 * RADIUS, (v - 1) * 0.001, 0];
      const gap: number = Math.hypot(...rest) - radius(...rest);
      points.set(v, {
        rest, latitude: 0, elevation: 0, gap, spread: 0, turn: 0, roll: 0, lift: 0,
      });
      samples.set(v, {
        point: [2 * RADIUS, rest[1], 0], posed: [...rest], gap,
        upper: 0, lower: 0, conform: 1,
      });
    }
    const project: (
      samples: ReadonlyMap<number, IHumanLidSample>,
      surface: IHumanGlobeRadius,
    ) => void = prepareHumanLidChords(points, [0, 1, 2], new Map(), radius);
    let probes: number = 0;
    const counted: IHumanGlobeRadius = new Proxy(radius, {
      apply(fn: IHumanGlobeRadius, _self: unknown, args: AutoMovieVector3Tuple): number {
        ++probes;
        return fn(...args);
      },
    });
    project(samples, counted);
    // Each vertex is admitted by its own clearance, and no chord is probed.
    assert.equal(probes, samples.size);
    const tip: AutoMovieVector3Tuple = samples.get(1)!.point;
    tip[0] = RADIUS / 2;
    project(samples, counted);
    assert.ok(probes > 2 * samples.size);
    assert.ok(nclose(tip[0], 1.1 * RADIUS, 1e-12));
  });

  test("a pinned edge inside the globe is named and leaves the lining where the pose puts it", (): void => {
    const radius = (): number => RADIUS;
    const points: Map<number, IHumanLidPoint> = new Map();
    const samples: Map<number, IHumanLidSample> = new Map();
    const posed: AutoMovieVector3Tuple[] = [[0.9 * RADIUS, 0, 0], [1.01 * RADIUS, 0.001, 0], [1.1 * RADIUS, 0, 0.001]];
    posed.forEach((point, v) => {
      const rest: AutoMovieVector3Tuple = [1.1 * RADIUS, v * 0.001, 0];
      const gap: number = Math.hypot(...rest) - RADIUS;
      points.set(v, { rest, latitude: 0, elevation: 0, gap, spread: 0, turn: 0, roll: 0, lift: 0 });
      samples.set(v, { point: [...point], posed: [...point], gap, upper: 0, lower: 0, conform: 1 });
    });
    const pierced: Set<number> = new Set();
    prepareHumanLidChords(points, [0, 1, 2], new Map([[0, 0], [2, 0]]), radius, pierced)(samples, radius);
    assert.deepEqual([...pierced], [0]);
    assert.deepEqual(samples.get(0)!.point, posed[0]);
    assert.ok(Math.hypot(...samples.get(1)!.point) < 1.2 * RADIUS);
  });

  /** Project the free second vertex while the first and third stay pinned. */
  function projectTriangle(
    rest: readonly AutoMovieVector3Tuple[],
    free: AutoMovieVector3Tuple = rest[1]!,
  ): ReadonlyMap<number, IHumanLidSample> {
    const points: Map<number, IHumanLidPoint> = new Map();
    const samples: Map<number, IHumanLidSample> = new Map();
    rest.forEach((p: AutoMovieVector3Tuple, v: number): void => {
      const gap: number = Math.hypot(...p) - RADIUS;
      points.set(v, {
        rest: p, latitude: Math.atan2(p[2], Math.hypot(p[0], p[1])),
        elevation: Math.atan2(p[1], p[0]), gap,
        spread: 0, turn: 0, roll: 0, lift: 0,
      });
      const point: AutoMovieVector3Tuple = v === 1 ? [...free] : [...p];
      samples.set(v, {
        point, posed: [...point], gap, upper: 0, lower: 0, conform: 1,
      });
    });
    function radius(): number {
      return RADIUS;
    }
    const project: ReturnType<typeof prepareHumanLidChords> =
      prepareHumanLidChords(points, [0, 1, 2], new Map([[0, 0], [2, 0]]), radius);
    project(samples, radius);
    return samples;
  }

  /**
   * A stationary chord's nearest point can lie anywhere on the closed interval.
   */
  test.each([0, 0.18])("a clear resting lining stays fixed at angle %s", (angle: number): void => {
    const r: number = 1.01 * RADIUS;
    const length: number = 1.02 * RADIUS;
    const rest: AutoMovieVector3Tuple[] = [
      [r, 0, 0], [length * Math.cos(angle), length * Math.sin(angle), 0], [r, 0, r],
    ];
    const samples: ReadonlyMap<number, IHumanLidSample> = projectTriangle(rest);
    for (const [v, sample] of samples)
      for (const k of [0, 1, 2])
        assert.ok(nclose(sample.point[k]!, rest[v]![k]!, Number.EPSILON * r));
  });

  /**
   * A lining triangle has one movable corner and a fixed posterior edge.
   */
  test.each([false, true])("the lining clears the sphere with one free endpoint, unequal radii %s", (unequal: boolean): void => {
    const r: number = unequal ? RADIUS * 1.002 : RADIUS + 0.00003;
    // The second chord clears the sphere at rest by 0.02% of the radius.
    const angle: number = unequal ? 2 * Math.acos(1.0002 / 1.002) : 0.04;
    const turn: number = unequal ? Math.PI / 10 : Math.PI / 2;
    const length: number = unequal ? RADIUS * 1.02 : r;
    const rest: AutoMovieVector3Tuple[] = [
      [r, 0, 0], [r * Math.cos(angle), r * Math.sin(angle), 0], [r, 0, 3 * r],
    ];
    const samples: ReadonlyMap<number, IHumanLidSample> = projectTriangle(rest, [
      length * Math.cos(turn), length * Math.sin(turn), 0,
    ]);
    // The bound is the same picometre resolution as the depth projection.
    for (const v of [0, 2])
      for (let axis: number = 0; axis < 3; ++axis)
        assert.ok(nclose(samples.get(v)!.point[axis]!, rest[v]![axis]!, 1e-12));
    const [x, y, z]: AutoMovieVector3Tuple = samples.get(1)!.point;
    const midpoint: number = Math.hypot(r + x, y, z) / 2;
    assert.ok(midpoint >= RADIUS, `the midpoint entered the sphere by ${RADIUS - midpoint} m`);
    // The perpendicular from the origin lands on the segment or its nearest endpoint.
    const area: number = r * Math.hypot(y, z);
    const distance: number = x >= r ? r : area / Math.hypot(x - r, y, z);
    assert.ok(distance >= RADIUS, `the chord entered the sphere by ${RADIUS - distance} m`);
  });

  test("an eye's incident rows retain corners referenced only through a welded copy", (): void => {
    const { lids }: ReturnType<typeof syntheticLids> = syntheticLids();
    const side: IHumanLidRig.ISide = {
      ...lids.sides[0]!, vertices: [0], margins: [[0], [0]],
    };
    // The second half of the fan refers only to vertex 5, outside
    // the eye's binding. Its canonical copy 0 owns the free row.
    const positions: number[] = [
      0, 0, 0, 1, 0, 0, 0, 1, 0, -1, 0, 0, 0, -1, 0, 0, 0, 0,
      2, 0, 0, 3, 0, 0, 2, 1, 0,
    ];
    const indices: number[] = [0, 1, 2, 6, 7, 8, 0, 2, 3, 5, 3, 4, 5, 4, 1];
    const weld: Int32Array = Int32Array.of(0, 1, 2, 3, 4, 0, 6, 7, 8);
    const selected: readonly number[] = selectHumanLidTriangles([side], indices, weld);
    assert.deepEqual(selected, [0, 1, 2, 0, 2, 3, 5, 3, 4, 5, 4, 1]);
    for (const patch of [selected, indices]) {
      const field: IHumanHarmonicField | null = prepareHumanHarmonicField(
        positions, patch, weld, Uint8Array.of(1, 0, 0, 0, 0, 0, 0, 0, 0),
      );
      assert.ok(field);
      const rhs: Float64Array = new Float64Array(1);
      field.boundary((row: number, v: number, weight: number): void => {
        if (v === 4) rhs[row]! += weight;
      });
      // A quarter turn permutes four equal spokes. The centre gets one
      // quarter of the unit boundary load with only scalar solve roundoff.
      assert.ok(nclose(field.solve(rhs)[0]!, 0.25, 8 * Number.EPSILON));
    }
  });

  test("both aperture patches share a single pass over the original triangle order", (): void => {
    const { lids }: ReturnType<typeof syntheticLids> = syntheticLids();
    const positions: number[] = [];
    const indices: number[] = [];
    const gap: number = 0.0002;
    for (const [eye, side] of lids.sides.entries()) {
      const base: number = 5 * eye;
      side.vertices = [base, base + 1, base + 2, base + 3, base + 4];
      side.margins = [[base, base + 1, base + 2], [base, base + 3, base + 2]];
      side.gaps = new Float64Array(5).fill(gap);
      for (const [angle, lateral] of [[0, -0.5], [0.3, 0], [0, 0.5], [-0.3, 0], [0.4, 0]] as const) {
        const z: number = lateral * RADIUS;
        const radial: number = Math.sqrt((RADIUS + gap) ** 2 - z * z);
        positions.push(side.centre[0] + radial * Math.cos(angle),
          side.centre[1] + radial * Math.sin(angle), side.centre[2] + z);
      }
      indices.push(base, base + 1, base + 4, base + 1, base + 2, base + 4);
    }
    positions.push(0, 0, 0, 1, 0, 0, 0, 1, 0);
    indices.push(10, 11, 12);
    const reads: Int32Array = new Int32Array(indices.length);
    for (const [i, vertex] of indices.entries())
      Object.defineProperty(indices, i, {
        get(): number { ++reads[i]!; return vertex; },
      });
    const count: number = positions.length / 3;
    lids.upper = new Float64Array(count);
    lids.lower = new Float64Array(count);
    lids.influence.clear();
    weighHumanLids(lids, ["head"], new Array<number>(4 * count).fill(0),
      Array.from({ length: 4 * count }, (_: unknown, i: number): number => Number(i % 4 === 0)),
      { positions, indices, coordinates: new Array<number>(3 * count).fill(0), owners: ["eye.pocket"] },
      Int32Array.from({ length: count }, (_: unknown, i: number): number => i));
    for (const side of lids.sides) assert.ok(side.surface);
    assert.deepEqual(reads, new Int32Array(indices.length).fill(1));
  });

  /**
   * Check the first lining edge behind a closing margin on a spherical eye.
   */
  test("closing the aperture carries the orbital lining without driving an edge through the globe", (): void => {
    const { lids }: ReturnType<typeof syntheticLids> = syntheticLids();
    const gap: number = 0.00003;
    const a: number = 0.3;
    const end: number = 0.8;
    const points: AutoMovieVector3Tuple[] = [];
    function add(angle: number, lateral: number = 0): void {
      const x: number = Math.sqrt((RADIUS + gap) ** 2 - lateral ** 2);
      points.push([x * Math.cos(angle), x * Math.sin(angle), lateral]);
    }
    add(0, -end * RADIUS);
    add(a);
    add(0, end * RADIUS);
    add(-a);
    add(a + 0.04);
    add(a + 0.08);
    const side: IHumanLidRig.ISide = {
      ...lids.sides[0]!,
      centre: [0, 0, 0],
      equator: RADIUS,
      margins: [[0, 1, 2], [0, 3, 2]],
      vertices: points.map((_: AutoMovieVector3Tuple, i: number): number => i),
      gaps: new Float64Array(points.length).fill(gap),
    };
    const rig: IHumanLidRig = {
      ...lids,
      sides: [side],
      upper: new Float64Array([0, 1, 0, 0, 0, 0]),
      lower: new Float64Array([0, 0, 0, 1, 0, 0]),
      influence: new Map(),
    };
    const weights: number[] = points.flatMap((): number[] => [1, 0, 0, 0]);
    weighHumanLids(
      rig, ["head", side.upper, side.lower],
      new Array<number>(weights.length).fill(0), weights,
      {
        positions: points.flat(),
        indices: [0, 1, 4, 1, 2, 4, 0, 4, 5, 2, 5, 4],
        coordinates: new Array<number>(3 * points.length).fill(0),
        owners: ["eye.pocket"],
      },
      Int32Array.from(side.vertices),
    );
    const samples: Map<number, IHumanLidSample> = new Map();
    points.forEach((p: AutoMovieVector3Tuple, i: number): void => {
      const point: AutoMovieVector3Tuple = i === 1 || i === 3 ? [RADIUS + gap, 0, 0] : [...p];
      samples.set(i, {
        point, posed: [...point], gap, upper: rig.upper[i]!, lower: rig.lower[i]!, conform: 1,
      });
    });
    assert.ok(side.surface, "the pocket binds no lid surface");
    side.surface.project(samples, (): number => RADIUS, 1, 0, new Map());
    const edge: AutoMovieVector3Tuple = samples.get(1)!.point;
    const next: AutoMovieVector3Tuple = samples.get(4)!.point;
    assert.ok(next[1] > edge[1], "the lining folded over the closed upper edge");
    for (const point of [edge, next]) {
      const clearance: number = Math.hypot(...point) - RADIUS;
      assert.ok(clearance >= 0, "the vertex entered the globe");
      // Only roundoff and the picometre depth solve affect this synthetic sphere.
      assert.ok(nclose(clearance, gap, 1e-11));
    }
    const distance: number = Math.hypot(...edge.map(
      (x: number, i: number): number => (x + next[i]!) / 2,
    ));
    assert.ok(distance >= RADIUS, `the chord entered the globe by ${RADIUS - distance} m`);
  });

  /** A symmetric eye with one third of the pupil opening at both flanks. */
  function blinkSurface(fraction: number): ReadonlyMap<number, IHumanLidSample> {
    const { lids }: ReturnType<typeof syntheticLids> = syntheticLids();
    const gap: number = 0.0002;
    const r: number = RADIUS + gap;
    const points: AutoMovieVector3Tuple[] = [];
    for (const [lateral, elevation] of [
      [-0.6, 0], [-0.3, 0.1], [0, 0.3], [0.3, 0.1], [0.6, 0],
      [-0.3, -0.1], [0, -0.3], [0.3, -0.1],
    ] as const) {
      const radius: number = r * Math.sqrt(1 - lateral ** 2);
      points.push([radius * Math.cos(elevation), radius * Math.sin(elevation), r * lateral]);
    }
    const vertices: number[] = points.map((_: AutoMovieVector3Tuple, v: number): number => v);
    const side: IHumanLidRig.ISide = {
      ...lids.sides[0]!,
      centre: [0, 1.5, 0],
      radius: (): number => RADIUS,
      equator: RADIUS,
      contact: 0.6 * 180 / Math.PI,
      margins: [[0, 1, 2, 3, 4], [0, 5, 6, 7, 4]],
      vertices,
      gaps: new Float64Array(points.length).fill(gap),
    };
    const surface: IHumanLidRig.ISide["surface"] = prepareHumanLidSurface(
      side,
      {
        positions: points.flatMap(([x, y, z]: AutoMovieVector3Tuple): number[] => [x, y + side.centre[1], z]),
        indices: [0, 1, 5, 1, 2, 5, 5, 2, 6, 6, 2, 7, 7, 2, 3, 3, 4, 7],
        coordinates: new Array<number>(3 * points.length).fill(0),
        owners: ["eye.pocket"],
      },
      new Map(),
      Int32Array.from(vertices),
    );
    assert.ok(surface);
    const samples: Map<number, IHumanLidSample> = new Map();
    points.forEach((p: AutoMovieVector3Tuple, v: number): void => {
      samples.set(v, {
        point: [...p], posed: [...p], gap, upper: 0, lower: 0, conform: 1,
      });
    });
    const { upper, lower }: typeof HUMAN_LID_LAW.channels.blink =
      HUMAN_LID_LAW.channels.blink;
    const pitch: number =
      fraction * 0.3 * (upper.flexion + lower.flexion) / (upper.flexion - lower.flexion);
    surface.project(samples, side.radius, fraction, pitch, new Map());
    return samples;
  }

  // Each pair meets where the blink's share of the straight line between its
  // two points points to. The lids turn there in proportion to the blink.
  test.each([0.5, 1])("a blink at %s carries each pair its share of the way to its meeting", (weight: number): void => {
    const samples: ReadonlyMap<number, IHumanLidSample> = blinkSurface(weight);
    const share: number = HUMAN_LID_LAW.channels.blink.upper.flexion / HUMAN_LID_LAW.contact;
    for (const [v, rest] of [[1, 0.1], [2, 0.3], [3, 0.1], [5, -0.1], [6, -0.3], [7, -0.1]] as const) {
      const half: number = Math.abs(rest);
      const meeting: number = Math.atan((1 - 2 * share) * Math.tan(half));
      const [x, y]: AutoMovieVector3Tuple = samples.get(v)!.point;
      assert.ok(nclose(Math.atan2(y, x), rest + weight * (meeting - rest), 1e-12),
        `vertex ${v} at ${Math.atan2(y, x)} rad`);
    }
  });

  test("the closed margins keep their order under independent rounding", (): void => {
    const samples: ReadonlyMap<number, IHumanLidSample> = blinkSurface(1);
    for (const v of [1, 2, 3]) {
      const upper: number = 1.5 + samples.get(v)!.point[1];
      const lower: number = 1.5 + samples.get(v + 4)!.point[1];
      assert.ok(upper - Number.EPSILON >= lower + Number.EPSILON,
        `vertex ${v} has only ${upper - lower} m between margins`);
      assert.ok(upper - lower <= 1e-9, `vertex ${v} left an open seam`);
    }
  });

  /**
   * Common pitch must preserve the lateral order of a spherical aperture.
   */
  test("common pitch preserves lateral coordinates up to both canthi", (): void => {
    const { lids }: ReturnType<typeof syntheticLids> = syntheticLids();
    const gap: number = 0.0002;
    const r: number = RADIUS + gap;
    const points: AutoMovieVector3Tuple[] = [
      [0.8 * r, 0, -0.6 * r],
      [0.8 * r, 0.6 * r, 0],
      [0.6 * r, 0, 0.8 * r],
      [0.8 * r, -0.6 * r, 0],
      [Math.sqrt(0.91) * r, 0, -0.3 * r],
      [Math.sqrt(0.84) * r, 0, 0.4 * r],
    ];
    const vertices: number[] = points.map((_: AutoMovieVector3Tuple, v: number): number => v);
    const side: IHumanLidRig.ISide = {
      ...lids.sides[0]!,
      centre: [0, 0, 0],
      radius: (): number => RADIUS,
      equator: RADIUS,
      margins: [[0, 1, 2], [0, 3, 2]],
      vertices,
      gaps: new Float64Array(points.length).fill(gap),
    };
    const surface: IHumanLidRig.ISide["surface"] = prepareHumanLidSurface(
      side,
      {
        positions: points.flat(), indices: [0, 1, 2, 0, 2, 3],
        coordinates: new Array<number>(3 * points.length).fill(0),
        owners: ["eye.pocket"],
      },
      new Map(),
      Int32Array.from(vertices),
    );
    assert.ok(surface);
    const samples: Map<number, IHumanLidSample> = new Map();
    points.forEach((p: AutoMovieVector3Tuple, v: number): void => {
      samples.set(v, {
        point: [...p], posed: [...p], gap, upper: 0, lower: 0, conform: 1,
      });
    });
    const pitch: number = Math.PI / 6;
    surface.project(samples, side.radius, 0, pitch, new Map());
    const fractions: number[] = [0, 1, 0, 1, 0.5, 0.5];
    for (const v of vertices) {
      const [x, y, z]: AutoMovieVector3Tuple = points[v]!;
      const [px, py, pz]: AutoMovieVector3Tuple = samples.get(v)!.point;
      // Closed-form rotations on a sphere incur only rounding error.
      assert.ok(nclose(pz, z, 1e-12), `lateral drift at ${v} by ${pz - z} m`);
      assert.ok(nclose(Math.atan2(py, px), Math.atan2(y, x) - pitch * fractions[v]!, 1e-12));
    }
  });

  /**
   * Continue the anterior motion over the entire orbital support.
   */
  test.each([false, true])("the outer orbital skin takes the angular mean, rear chart %s", (rear: boolean): void => {
    const { lids }: ReturnType<typeof syntheticLids> = syntheticLids();
    const r: number = RADIUS + 0.0002;
    const x: number = RADIUS + 0.006;
    const offset: number = 0.004;
    const angle: number = rear ? 179 * Math.PI / 180 : 0;
    const cosine: number = Math.cos(angle);
    const sine: number = Math.sin(angle);
    function place(distance: number, lateral: number): AutoMovieVector3Tuple {
      return [distance * cosine, distance * sine, lateral];
    }
    const vertices: number[] = rear ? [0, 1, 2, 3, 5] : [0, 1, 2, 3, 4, 5];
    const points: AutoMovieVector3Tuple[] = [
      [0.8 * r, 0, -0.6 * r], [0.8 * r, 0.6 * r, 0],
      [0.8 * r, 0, 0.6 * r], [0.8 * r, -0.6 * r, 0],
      place(x - offset, 0), place(x, offset), place(x + offset, 0),
    ];
    const gaps: Float64Array = Float64Array.from(
      points, (p: AutoMovieVector3Tuple): number => Math.hypot(...p) - RADIUS,
    );
    const side: IHumanLidRig.ISide = {
      ...lids.sides[0]!,
      centre: [0, 0, 0],
      radius: (): number => RADIUS,
      equator: RADIUS,
      margins: [[0, 1, 2], [0, 3, 2]],
      vertices,
      gaps: Float64Array.from(vertices, (v: number): number => gaps[v]!),
    };
    const binding: IHumanLidRig.ISide["surface"] = prepareHumanLidSurface(
      side,
      {
        positions: points.flat(), indices: [4, 5, 6],
        coordinates: points.flatMap((_: AutoMovieVector3Tuple, i: number): number[] =>
          [i < 4 ? 0 : 1, 0, 0],
        ),
        owners: ["eye.pocket", "trunk"],
      },
      rear ? new Map() : new Map([[4, 1]]),
      Int32Array.from([0, 1, 2, 3, 4, 5, 6]),
    );
    assert.ok(binding);
    const samples: Map<number, IHumanLidSample> = new Map();
    points.forEach((p: AutoMovieVector3Tuple, i: number): void => {
      samples.set(i, {
        point: [...p], posed: [...p], gap: gaps[i]!,
        upper: 0, lower: 0, conform: 0,
      });
    });
    const pitch: number = rear ? 0 : Math.PI / 6;
    binding.project(samples, side.radius, 0, pitch, new Map<number, IHumanLidShift>([
      [6, { position: [0, -2 * points[6]![1], 0], normal: [0, 0, 0] }],
    ]));
    const [px, py, pz]: AutoMovieVector3Tuple = samples.get(5)!.point;
    // One unknown makes the harmonic solve exact up to floating-point rounding.
    assert.ok(nclose(px, rear ? -x : x * Math.cos(pitch / 2), 1e-12));
    assert.ok(nclose(py, -x * Math.sin(pitch / 2), 1e-12));
    assert.ok(nclose(pz, offset, 1e-12));
  });

  test("extends direct cheekSquint displacements smoothly across the orbital patch with C1 Hermite harmonic weights", (): void => {
    const { lids }: ReturnType<typeof syntheticLids> = syntheticLids();
    const r: number = RADIUS + 0.0002;
    const x: number = RADIUS + 0.006;
    const offset: number = 0.004;
    // Same isosceles orbital patch as above: vertex 5 sits at harmonic s = 0.5
    // between anterior lid shelf (vertex 4, s = 1) and outer orbital rim (vertex 6, s = 0).
    const points: AutoMovieVector3Tuple[] = [
      [0.8 * r, 0, -0.6 * r],
      [0.8 * r, 0.6 * r, 0],
      [0.8 * r, 0, 0.6 * r],
      [0.8 * r, -0.6 * r, 0],
      [x - offset, 0, 0],
      [x, 0, offset],
      [x + offset, 0, 0],
    ];
    const gaps: Float64Array = Float64Array.from(
      points,
      (p: AutoMovieVector3Tuple): number => Math.hypot(...p) - RADIUS,
    );
    const side: IHumanLidRig.ISide = {
      ...lids.sides[0]!,
      centre: [0, 0, 0],
      radius: (): number => RADIUS,
      equator: RADIUS,
      margins: [[0, 1, 2], [0, 3, 2]],
      vertices: [0, 1, 2, 3, 4, 5],
      gaps: gaps.slice(0, 6),
    };
    const binding: IHumanLidRig.ISide["surface"] = prepareHumanLidSurface(
      side,
      {
        positions: points.flat(),
        indices: [4, 5, 6],
        coordinates: [
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          1, 0, 0, 1, 0, 0, 1, 0, 0,
        ],
        owners: ["eye.pocket", "trunk"],
      },
      new Map([[4, 1]]),
      Int32Array.from([0, 1, 2, 3, 4, 5, 6]),
    );
    assert.ok(binding);
    // Raise outer orbital rim vertex 6 vertically by 4 mm (modeling cheekSquint).
    const dy: number = 0.004;
    const extended: Map<number, AutoMovieVector3Tuple> = binding.extend(
      new Map([[6, [0, dy, 0]]]),
    );
    const d5: AutoMovieVector3Tuple | undefined = extended.get(5);
    assert.ok(d5 !== undefined, "expected free orbital vertex 5 to receive harmonic cheekSquint extension");
    const thetaOuter: number = Math.atan2(dy, points[6]![0]);
    const theta5: number = Math.atan2(points[5]![1] + d5[1], points[5]![0] + d5[0]);
    // At s = 0.5, Hermite outer weight (1 - s)^2 (1 + 2s) = 0.5 -> exact half angular elevation.
    assert.ok(
      nclose(theta5, thetaOuter / 2, 1e-12),
      `orbital vertex elevation ${theta5} differed from half outer elevation ${thetaOuter / 2}`,
    );
    // Inner lid shelf (vertex 4) receives zero direct outer-channel shift.
    assert.equal(extended.get(4), undefined);
  });

  test("extends combined gaze faceShift and direct blink outer boundary motions across the orbital patch", (): void => {
    const { lids }: ReturnType<typeof syntheticLids> = syntheticLids();
    const r: number = RADIUS + 0.0002;
    const x: number = RADIUS + 0.006;
    const offset: number = 0.004;
    const points: AutoMovieVector3Tuple[] = [
      [0.8 * r, 0, -0.6 * r],
      [0.8 * r, 0.6 * r, 0],
      [0.8 * r, 0, 0.6 * r],
      [0.8 * r, -0.6 * r, 0],
      [x - offset, 0, 0],
      [x, 0, offset],
      [x + offset, 0, 0],
    ];
    const gaps: Float64Array = Float64Array.from(
      points,
      (p: AutoMovieVector3Tuple): number => Math.hypot(...p) - RADIUS,
    );
    const side: IHumanLidRig.ISide = {
      ...lids.sides[0]!,
      centre: [0, 0, 0],
      radius: (): number => RADIUS,
      equator: RADIUS,
      margins: [[0, 1, 2], [0, 3, 2]],
      vertices: [0, 1, 2, 3, 4, 5],
      gaps: gaps.slice(0, 6),
    };
    const binding: IHumanLidRig.ISide["surface"] = prepareHumanLidSurface(
      side,
      {
        positions: points.flat(),
        indices: [4, 5, 6],
        coordinates: [
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          1, 0, 0, 1, 0, 0, 1, 0, 0,
        ],
        owners: ["eye.pocket", "trunk"],
      },
      new Map([[4, 1]]),
      Int32Array.from([0, 1, 2, 3, 4, 5, 6]),
    );
    assert.ok(binding);
    const dyGaze: number = -0.003;
    const dyBlink: number = 0.001;
    const samples: Map<number, IHumanLidSample> = new Map(
      points.map((p: AutoMovieVector3Tuple, v: number): [number, IHumanLidSample] => [
        v,
        {
          point: v === 6 ? [p[0], p[1] + dyGaze, p[2]] : [...p],
          upper: 0,
          lower: 0,
          gap: gaps[v]!,
          conform: 0,
          posed: [...p],
        },
      ]),
    );
    const carried: Map<number, { position: AutoMovieVector3Tuple; normal: AutoMovieVector3Tuple }> =
      new Map([[6, { position: [0, dyBlink, 0], normal: [0, 0, 0] }]]);
    // With closure = 0 and pitch = 0, inner shelf vertex 4 stays still while
    // outer rim vertex 6 combines gaze faceShift (`samples`) and direct blink (`carried`).
    binding.project(samples, side.radius, 0, 0, carried);
    const p5: AutoMovieVector3Tuple = samples.get(5)!.point;
    const thetaOuter: number = Math.atan2(dyGaze + dyBlink, points[6]![0]);
    const theta5: number = Math.atan2(p5[1], p5[0]);
    assert.ok(
      nclose(theta5, thetaOuter / 2, 1e-12),
      `orbital vertex elevation ${theta5} differed from half combined gaze+blink outer elevation ${thetaOuter / 2}`,
    );
  });

  test("downBlink preserves direct blink shift outside the lid surface and keeps the orbital rim continuous", (): void => {
    const { rig, restBones, lids }: ReturnType<typeof syntheticLids> = syntheticLids();
    const baseSide: IHumanLidRig.ISide = lids.sides[0]!;
    const [cx, cy, cz]: typeof baseSide.centre = baseSide.centre;
    const r: number = RADIUS + 0.0002;
    const x: number = RADIUS + 0.006;
    const offset: number = 0.004;
    const localPoints: AutoMovieVector3Tuple[] = [
      [0.8 * r, 0, -0.6 * r],
      [0.8 * r, 0.6 * r, 0],
      [0.8 * r, 0, 0.6 * r],
      [0.8 * r, -0.6 * r, 0],
      [x - offset, 0, 0],
      [x, 0, offset],
      [x + offset, 0, 0],
      [x + 2 * offset, 0, 0],
    ];
    const points: AutoMovieVector3Tuple[] = localPoints.map(
      ([lx, ly, lz]: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [cx + lx, cy + ly, cz + lz],
    );
    const gaps: Float64Array = Float64Array.from(
      localPoints,
      (p: AutoMovieVector3Tuple): number => Math.hypot(...p) - RADIUS,
    );
    const positions: number[] = points.flat();
    const indices: number[] = [4, 5, 6, 5, 7, 6];
    const normals: number[] = new Array<number>(positions.length).fill(0);
    for (let v: number = 0; v < points.length; ++v) normals[3 * v + 1] = 1;
    const side: IHumanLidRig.ISide = {
      ...baseSide,
      radius: (): number => RADIUS,
      equator: RADIUS,
      margins: [[0, 1, 2], [0, 3, 2]],
      vertices: [0, 1, 2, 3, 4, 5],
      gaps: gaps.slice(0, 6),
    };
    const surface: IHumanLidRig.ISide["surface"] = prepareHumanLidSurface(
      side,
      {
        positions,
        indices,
        coordinates: [
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0,
        ],
        owners: ["eye.pocket", "trunk"],
      },
      new Map([[4, 1]]),
      Int32Array.from({ length: points.length }, (_: unknown, i: number): number => i),
    );
    assert.ok(surface);
    side.surface = surface;
    const skeleton: IAutoMovieSkeleton = { ...rig.skeleton, helpers: lids.helpers };
    const resolve: ReturnType<typeof AutoMovieGeometryKinematicsOperations.prepareResolvePose> =
      AutoMovieGeometryKinematicsOperations.prepareResolvePose(skeleton, rig.jointAxes, rig.restFrames);
    const follow: ReturnType<typeof Rig.prepareResolveHelperFollow> =
      Rig.prepareResolveHelperFollow(skeleton, rig.jointAxes, rig.restFrames);
    const palette: AutoMovieSkinJoint[] = ["head", side.upper, side.lower];
    const boneIndices: number[] = new Array<number>(4 * points.length).fill(0);
    const weights: number[] = new Array<number>(4 * points.length).fill(0);
    for (let v: number = 0; v < points.length; ++v) weights[4 * v] = 1;
    const suffix: string = side.eye === "leftEye" ? "Left" : "Right";
    const blinkName: string = `eyeBlink${suffix}`;
    const downName: string = `eyeLookDown${suffix}`;
    const blinkShift: AutoMovieVector3Tuple = [-0.0011, 0.0007, 0.0009];
    const downShift: AutoMovieVector3Tuple = [-0.0001, -0.00012, 0.0001];
    const targets: IAutoMovieMeshMorphTarget[] = prepareHumanLidTargets({
      rig: { ...lids, sides: [side] },
      positions,
      palette,
      boneIndices,
      weights,
      method: "linear",
      head: restBones.find((b: IAutoMovieResolvedBone): boolean => b.bone === "head")!,
      eyes: restBones,
      resolve,
      follow,
      skeleton,
      carried: [
        { name: blinkName, indices: [6, 7], positions: [...blinkShift, ...blinkShift], normals: null },
        { name: downName, indices: [6, 7], positions: [...downShift, ...downShift], normals: null },
      ],
      shape: prepareHumanSkinTargetShape({ positions, normals, indices }),
    });
    const downBlinkTarget: IAutoMovieMeshMorphTarget | undefined = targets.find(
      (t: IAutoMovieMeshMorphTarget): boolean => t.name === `${side.eye}_downBlink`,
    );
    assert.ok(downBlinkTarget !== undefined, "expected downBlink product corrective");
    // Exterior vertices 6 and 7 (outside `surface.vertices`) must never receive
    // a cancelling `-eyeBlink` shift from `downBlink`.
    for (const v of [6, 7]) {
      const row: number = downBlinkTarget.indices!.indexOf(v);
      if (row >= 0) {
        const mag: number = Math.hypot(
          downBlinkTarget.positions[3 * row]!,
          downBlinkTarget.positions[3 * row + 1]!,
          downBlinkTarget.positions[3 * row + 2]!,
        );
        assert.ok(
          mag < 1e-12,
          `exterior vertex ${v} received spurious downBlink displacement ${mag * 1000} mm`,
        );
      }
    }
    // Evaluate full downward blink (eye flexed down + eyeBlink=1) and confirm
    // exterior vertices 6 and 7 keep the exact sum `blinkShift + downShift`.
    const add: ReturnType<typeof Rig.prepareAddJointMotions> =
      Rig.prepareAddJointMotions(skeleton, lids.expressionJoints);
    const pose: IAutoMoviePose = follow(
      add(
        {
          skeleton: skeleton.id,
          root: null,
          joints: [{ bone: side.eye, flexion: HUMAN_EYE_TURN.down, abduction: null, twist: 0 }],
        },
        lids.expressionJoints.map((row: IAutoMovieExpressionJoint): number =>
          row.channel === blinkName ? 1 : 0,
        ),
      ),
    );
    const active: (number | undefined)[] =
      AutoMovieGeometrySkinning.prepareMorphTargetWeights(targets)(pose);
    const blinkIdx: number = targets.findIndex(
      (t: IAutoMovieMeshMorphTarget): boolean => t.name === blinkName,
    );
    assert.ok(blinkIdx >= 0);
    active[blinkIdx] = 1;
    const posed: Float64Array = AutoMovieGeometrySkinning.prepareSkinMeshInto(
      {
        positions,
        indices,
        normals,
        targets,
        uvs: null,
        skin: { joints: palette, boneIndices, weights, method: "linear" },
      },
      restBones,
      lids.helpers,
    )(resolve(pose), new Float64Array(positions.length), active, pose.helpers);
    for (const v of [6, 7]) {
      for (let a: number = 0; a < 3; ++a) {
        const expected: number = positions[3 * v + a]! + blinkShift[a]! + downShift[a]!;
        assert.ok(
          nclose(posed[3 * v + a]!, expected, 1e-12),
          `exterior vertex ${v} axis ${a}: got ${posed[3 * v + a]}, expected ${expected}`,
        );
      }
    }
  });

  /**
   * A triangle across the driven rim has one directly displaced corner.
   */
  test("the eyelid corrective shades the combined face and helper motion", (): void => {
    const { rig, restBones, lids }: ReturnType<typeof syntheticLids> = syntheticLids();
    const side: IHumanLidRig.ISide = lids.sides[0]!;
    const [cx, cy, cz]: typeof side.centre = side.centre;
    const x: number = cx + RADIUS + 0.0002;
    const positions: number[] = [x, cy, cz, x, cy, cz + 0.003, x, cy + 0.003, cz];
    const normals: number[] = [-1, 0, 0, -1, 0, 0, -1, 0, 0];
    const indices: number[] = [0, 1, 2];
    const skeleton: IAutoMovieSkeleton = { ...rig.skeleton, helpers: lids.helpers };
    const resolve: ReturnType<typeof AutoMovieGeometryKinematicsOperations.prepareResolvePose> =
      AutoMovieGeometryKinematicsOperations.prepareResolvePose(skeleton, rig.jointAxes, rig.restFrames);
    const follow: ReturnType<typeof Rig.prepareResolveHelperFollow> =
      Rig.prepareResolveHelperFollow(skeleton, rig.jointAxes, rig.restFrames);
    const palette: AutoMovieSkinJoint[] = ["head", side.upper, side.lower];
    const boneIndices: number[] = [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    const weights: number[] = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
    const name: string = side.eye === "leftEye" ? "eyeBlinkLeft" : "eyeBlinkRight";
    const targets: IAutoMovieMeshMorphTarget[] = prepareHumanLidTargets({
      rig: {
        ...lids,
        sides: [{ ...side, vertices: [0], gaps: new Float64Array([0.0002]) }],
      },
      positions, palette, boneIndices, weights, method: "dual-quaternion",
      head: restBones.find((b: IAutoMovieResolvedBone): boolean => b.bone === "head")!,
      eyes: restBones, resolve, follow, skeleton,
      carried: [{ name, indices: [1], positions: [0.002, 0, 0], normals: null }],
      shape: prepareHumanSkinTargetShape({ positions, normals, indices }),
    });
    const pose: IAutoMoviePose = follow(
      Rig.prepareAddJointMotions(skeleton, lids.expressionJoints)(
        { skeleton: skeleton.id, root: null, joints: [] },
        lids.expressionJoints.map((row: IAutoMovieExpressionJoint): number =>
          row.channel === name ? 1 : 0,
        ),
      ),
    );
    const active: (number | undefined)[] =
      AutoMovieGeometrySkinning.prepareMorphTargetWeights(targets)(pose);
    const channel: number = targets.findIndex((t: IAutoMovieMeshMorphTarget): boolean => t.name === name);
    assert.ok(channel >= 0);
    active[channel] = 1;
    const p: Float64Array = AutoMovieGeometrySkinning.prepareSkinMeshInto(
      {
        positions, indices, normals, targets, uvs: null,
        skin: { joints: palette, boneIndices, weights, method: "dual-quaternion" },
      },
      restBones, lids.helpers,
    )(resolve(pose), new Float64Array(9), active, pose.helpers);
    const a: number = p[3]! - p[0]!;
    const b: number = p[4]! - p[1]!;
    const c: number = p[5]! - p[2]!;
    const d: number = p[6]! - p[0]!;
    const e: number = p[7]! - p[1]!;
    const f: number = p[8]! - p[2]!;
    const cross: AutoMovieVector3Tuple = [b * f - c * e, c * d - a * f, a * e - b * d];
    const length: number = Math.hypot(...cross);
    const normal: number[] = normals.slice(6);
    targets.forEach((target: IAutoMovieMeshMorphTarget, i: number): void => {
      const row: number = target.indices!.indexOf(2);
      if (row < 0) return;
      for (let axis: number = 0; axis < 3; ++axis)
        normal[axis]! += (active[i] ?? 0) * target.normals![3 * row + axis]!;
    });
    // A single incident face leaves only floating-point accumulation error.
    for (let axis: number = 0; axis < 3; ++axis)
      assert.ok(nclose(normal[axis]!, cross[axis]! / length, 1e-10));
  });

  test.each([0, 1])("the strip owns its seam with helper share %s", (share: number): void => {
    const { lids }: ReturnType<typeof syntheticLids> = syntheticLids();
    const side: IHumanLidRig.ISide = lids.sides[0]!;
    // The strip ends at a row of corners owned by the host skin at zero.
    // The last row lies outside the lid binding. The uneven inner rows
    // at one and three mm must retain a linear field over four mm.
    const positions: number[] = [];
    const coordinates: number[] = [];
    const indices: number[] = [];
    const heights: number[] = [-1, 0, 1, 3, 4];
    for (const [row, y] of heights.entries())
      for (let col: number = 0; col < 3; ++col) {
        positions.push(RADIUS, y / 1000, col / 1000);
        coordinates.push(row === 0 ? 1 : 0, y, col);
        if (row === heights.length - 1 || col === 2) continue;
        const v: number = row * 3 + col;
        indices.push(v, v + 1, v + 4, v, v + 4, v + 3);
      }
    const mesh: IAutoMovieConstructionRealization.IMesh = {
      positions, indices, coordinates, owners: ["trunk", "eyelid.eye.pocket"],
    };
    const count: number = positions.length / 3;
    const upper: Float64Array = new Float64Array(count);
    upper.fill(share, 0, 6);
    upper.set([0.84, 0.27, 0], 6);
    const rig: IHumanLidRig = {
      ...lids,
      ...deriveHumanLidMargins(mesh),
      sides: [{ ...side, gaps: new Float64Array(count - 3).fill(RADIUS), vertices: Array.from({ length: count - 3 }, (_: unknown, i: number): number => i) }],
      upper,
      lower: new Float64Array(count),
    };
    const weights: number[] = new Array<number>(4 * count).fill(0);
    const bones: number[] = new Array<number>(4 * count).fill(0);
    for (let v: number = 0; v < count; ++v) weights[4 * v] = 1;
    weighHumanLids(
      rig, ["head", side.upper, side.lower], bones, weights,
      mesh,
      Int32Array.from({ length: count }, (_: unknown, i: number): number => i),
    );
    for (let v: number = 0; v < count; ++v) {
      const expected: number = Math.min(1, 1 - heights[Math.floor(v / 3)]! / 4);
      const joint: number = share * expected;
      assert.ok(nclose(upper[v]!, joint, 1e-9), `v${v} takes ${upper[v]} instead of ${joint}`);
      assert.ok(nclose(rig.influence.get(v) ?? 0, expected, 1e-9),
        `v${v} has cover ${rig.influence.get(v) ?? 0} instead of ${expected}`);
      const offset: number = 4 * v;
      let actual: number = 0;
      for (let i: number = offset; i < offset + 4; ++i)
        if (bones[i] === 1) actual += weights[i]!;
      assert.ok(nclose(actual, joint, 1e-9));
    }
  });

  test("the smoothing boundary preserves contact samples and their welded copies", (): void => {
    const { lids } = syntheticLids();
    const side: IHumanLidRig.ISide = lids.sides[0]!;
    // The second point belongs to the globe-side margin despite being
    // stored on the outer skin chart. The duplicate owns the fixed seam.
    const upper: Float64Array = new Float64Array([0, 0.2, 0, 0, 1]);
    const rig: IHumanLidRig = {
      ...lids,
      sides: [{
        ...side, vertices: [0, 1, 2, 4],
        gaps: new Float64Array([RADIUS, side.marginGap, RADIUS, RADIUS]),
      }],
      upper, lower: new Float64Array(5), influence: new Map([[4, 1]]),
    };
    extendHumanLidShares(rig, {
      positions: [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0, 0, 0, 0],
      indices: [0, 1, 2, 0, 2, 3],
      coordinates: [0, 0, 0, 0, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 0],
      owners: ["trunk", "eyelid.eye.pocket"],
    }, new Int32Array([0, 1, 2, 3, 0]));
    assert.equal(upper[0], upper[4]);
    assert.equal(upper[1], 0.2);
    assert.ok(nclose(upper[2]!, 0.1, 1e-9));
  });

  test("the posterior boundary follows both arches of the pocket and excludes the shelf", (): void => {
    const { margins } = deriveHumanLidMargins({
      owners: ["eye.pocket", "eyelid.eye.pocket"],
      positions: [
        0, 0, 0.01, 0, 0.003, 0.02, 0, 0.003, 0.03, 0, 0, 0.04,
        0, -0.005, 0.025, 0.001, 0, 0.025,
      ],
      coordinates: [0, 0, 0, 0, 0, 1, 0, 0, 2, 0, 0, 3, 0, 0, 4, 1, 0, 0],
      indices: [0, 1, 5, 5, 1, 2, 2, 5, 3, 3, 4, 5, 4, 0, 5],
    });
    assert.deepEqual(margins.get(1), [[0, 1, 2, 3], [0, 4, 3]]);
    assert.equal(margins.has(-1), false);
  });

  test("a missing lid binding leaves the skin without a lid rig", (): void => {
    const { input } = syntheticLids();
    const unbound: Float64Array = new Float64Array(input.upper.length);
    for (const shares of [
      { upper: unbound },
      { lower: unbound },
      { upper: unbound, lower: unbound },
    ])
      assert.equal(deriveHumanLidRig({ ...input, ...shares }), null);
  });

  test("a missing upper or lower binding leaves the other eye's complete rig intact", (): void => {
    const { input, lids } = syntheticLids();
    for (const missing of lids.sides) {
      const other: IHumanLidRig.ISide = lids.sides.find(
        (side: IHumanLidRig.ISide): boolean => side.eye !== missing.eye,
      )!;
      for (const band of ["upper", "lower"] as const) {
        const weights: Float64Array = input[band].slice();
        for (const v of missing.vertices) weights[v] = 0;
        const single: IHumanLidRig | null = deriveHumanLidRig({ ...input, [band]: weights });
        assert.ok(single !== null, `lost ${other.eye} without ${missing.eye}'s ${band} lid`);
        assert.deepEqual(
          single.helpers.map((helper: IAutoMovieHelperBone): AutoMovieSkinHelperBone => helper.bone),
          [other.upper, other.lower],
        );
        for (const v of other.vertices) {
          assert.ok(nclose(single.upper[v]!, lids.upper[v]!, 1e-12));
          assert.ok(nclose(single.lower[v]!, lids.lower[v]!, 1e-12));
        }
      }
    }
  });

  test("edges beside the pupil leave the columns and edges that meet leave the lids at rest", (): void => {
    const { input, lids, positions } = syntheticLids();
    const [side, other] = lids.sides;
    const at = (degrees: number): number => side!.vertices.find((v) =>
      Math.abs(Math.asin(Math.min(1, Math.max(-1, (positions[3 * v + 2]! - side!.centre[2]) / (RADIUS + 0.0002)))) * 180 / Math.PI - degrees) < 1 &&
      positions[3 * v + 1]! > side!.centre[1])!;
    const derive = (path: number[]): { rig: IHumanLidRig | null; notes: IAutoMovieConstructionDiagnostic[] } => {
      const notes: IAutoMovieConstructionDiagnostic[] = [];
      const margins: Map<number, [number[], number[]]> = new Map([[Math.sign(side!.centre[2]), [path, path]]]);
      return { rig: deriveHumanLidRig({ ...input, margins }, notes), notes };
    };
    const beside = derive([at(8), at(14)]);
    assert.deepEqual(beside.rig!.sides.map(({ contact, margins }) => [contact, margins]),
      lids.sides.map(({ contact }) => [contact, undefined]));
    assert.deepEqual(beside.notes.map(({ node, contract }) => [node, contract]),
      [[side!.eye, "the edges of the lids cross the pupil"]]);
    const closed = derive([at(-8), at(8)]);
    assert.deepEqual(closed.rig!.sides.map(({ eye }) => eye), [other!.eye]);
    assert.deepEqual(closed.notes.map(({ node, contract }) => [node, contract]),
      [[side!.eye, "the lids are apart at rest"]]);
  });

  test("each lid helper turns about its globe centre, keeping every point's distance to it", (): void => {
    const { restBones, lids, positions } = syntheticLids();
    const head: IAutoMovieResolvedBone = restBones.find(
      (b: IAutoMovieResolvedBone): boolean => b.bone === "head",
    )!;
    const locals: ReturnType<typeof AutoMovieGeometrySkinning.prepareHelperLocals> =
      AutoMovieGeometrySkinning.prepareHelperLocals(lids.helpers);
    const angles: readonly number[] = [-30, -7, 0, 11, 25];
    for (const side of lids.sides)
      for (const bone of [side.upper, side.lower]) {
        const index: number = lids.helpers.findIndex((h) => h.bone === bone);
        const rest = world(head, locals({})[index]!);
        for (const flexion of angles)
          for (const abduction of angles)
            for (const twist of angles) {
              const pose: IAutoMovieHelperPose = { bone, flexion, abduction, twist };
              const posed = world(head, locals({ helpers: [pose] })[index]!);
              const turn: IAutoMovieQuaternion = multiply(posed.rotation, conjugate(rest.rotation));
              for (const v of side.vertices.filter((_, n: number): boolean => n % 97 === 0)) {
                const p: IAutoMovieVector3 = {
                  x: positions[3 * v]! - rest.position.x,
                  y: positions[3 * v + 1]! - rest.position.y,
                  z: positions[3 * v + 2]! - rest.position.z,
                };
                const q: IAutoMovieVector3 = rotate(turn, p);
                const moved: IAutoMovieVector3 = {
                  x: posed.position.x + q.x - side.centre[0],
                  y: posed.position.y + q.y - side.centre[1],
                  z: posed.position.z + q.z - side.centre[2],
                };
                const before: number = Math.hypot(
                  positions[3 * v]! - side.centre[0],
                  positions[3 * v + 1]! - side.centre[1],
                  positions[3 * v + 2]! - side.centre[2],
                );
                assert.ok(
                  Math.abs(Math.hypot(moved.x, moved.y, moved.z) - before) < 1e-12,
                  `${bone} at ${flexion}/${abduction}/${twist} moves vertex ${v} off its sphere`,
                );
              }
            }
      }
  });

  test.each([false, true])("the material margins fix closure in either order (reversed %s)", (reverse: boolean): void => {
    const { input, positions }: ReturnType<typeof syntheticLids> = syntheticLids();
    const margins: Map<number, [number[], number[]]> = new Map();
    for (const { centre } of input.eyes) {
      function point(lateral: number, degrees: number): number {
        const angle: number = degrees * Math.PI / 180;
        const r: number = RADIUS + 0.0002;
        const arc: number = r * Math.sqrt(1 - lateral ** 2);
        const v: number = positions.length / 3;
        positions.push(
          centre[0] + arc * Math.cos(angle),
          centre[1] + arc * Math.sin(angle),
          centre[2] + r * lateral,
        );
        return v;
      }
      const a: number = point(-0.6, 0);
      const b: number = point(0.6, 0);
      const top: number[] = [a, point(-0.4, 15), point(0.1, 15), b];
      const bottom: number[] = [a, point(0, -28), b];
      margins.set(Math.sign(centre[2]),
        reverse === (centre[2] > 0) ? [bottom, top] : [top, bottom],
      );
    }
    const upper: Float64Array = new Float64Array(positions.length / 3);
    const lower: Float64Array = new Float64Array(positions.length / 3);
    upper.set(input.upper);
    lower.set(input.lower);
    const result: IHumanLidRig | null = deriveHumanLidRig({ ...input, margins, upper, lower });
    assert.ok(result);
    assert.equal(result.sides.length, 2);
    for (const side of result.sides) {
      const paths: IHumanLidRig.ISide["margins"] = side.margins;
      assert.ok(paths);
      assert.ok(positions[3 * paths[0][1]! + 1]! > side.centre[1], `${side.eye} upper`);
      assert.ok(positions[3 * paths[1][1]! + 1]! < side.centre[1], `${side.eye} lower`);
      assert.ok(nclose(side.contact, 43, 1e-10), `${side.eye} contact ${side.contact} degrees`);
    }
  });

  test("the contact is the fissure over the pupil and the margins over it take whole shares", (): void => {
    const { lids, positions } = syntheticLids();
    for (const side of lids.sides) {
      assert.ok(
        Math.abs(side.contact - (UPPER - LOWER)) < 0.1,
        `${side.eye} contact ${side.contact}, fissure ${UPPER - LOWER}`,
      );
      for (const v of side.vertices) {
        const dz: number = positions[3 * v + 2]! - side.centre[2];
        const dy: number = positions[3 * v + 1]! - side.centre[1];
        const dx: number = positions[3 * v]! - side.centre[0];
        if (Math.abs(dz) > 1e-9) continue;
        const phi: number = Math.round((Math.atan2(dy, dx) * 180) / Math.PI);
        if (phi === UPPER) assert.ok(Math.abs(lids.upper[v]! - 1) < 1e-2, `upper margin ${lids.upper[v]}`);
        if (phi === LOWER) assert.ok(Math.abs(lids.lower[v]! - 1) < 1e-2, `lower margin ${lids.lower[v]}`);
      }
    }
  });

  test("both lids follow the measured upward, downward, inward and outward shares", (): void => {
    const { rig, lids } = syntheticLids();
    const follow: ReturnType<typeof Rig.prepareResolveHelperFollow> =
      Rig.prepareResolveHelperFollow(
        { ...rig.skeleton, helpers: lids.helpers },
        rig.jointAxes,
        rig.restFrames,
      );
    for (const side of lids.sides) {
      const mirror: number = side.eye === "leftEye" ? 1 : -1;
      // A ten-degree turn stays clear of the stops and isolates each sign
      // of the source axes. Horizontal turns mirror across the face.
      for (const [flexion, twist, upper, lower] of [
        [10, 0, 10, 3.2],
        [-10, 0, -10, -3.2],
        [0, 10, 0, 0],
        [0, -10, 0, 0],
      ] as const) {
        const pose: IAutoMoviePose = follow({
          skeleton: rig.skeleton.id,
          root: null,
          joints: [{ bone: side.eye, flexion, abduction: null, twist: mirror * twist }],
        });
        for (const [bone, expected] of [[side.upper, upper], [side.lower, lower]] as const) {
          const helper: IAutoMovieHelperPose | undefined = pose.helpers?.find(
            (h: IAutoMovieHelperPose): boolean => h.bone === bone,
          );
          // Only floating-point roundoff separates the product from its decimal.
          assert.ok(nclose(helper?.flexion ?? 0, expected, 1e-12), bone);
        }
      }
    }
  });

  /**
   * Exercise the band with and without a posterior edge beyond its reach.
   */
  test.each(["none", "points", "triangles"])("both eyes keep blink clearance with remote canthi on %s", (remote: string): void => {
    const { rig, restBones, lids, positions }: ReturnType<typeof syntheticLids> = syntheticLids();
    const indices: number[] = [];
    if (remote !== "none")
      for (const side of lids.sides) {
        // The port boundary can include a canthus beyond the conforming
        // band. Both margin paths still meet there at closure.
        const [x, y, z]: typeof side.centre = side.centre;
        const start: number = positions.length / 3;
        positions.push(x + RADIUS, y, z - RADIUS, x + RADIUS, y, z + RADIUS);
        const upper: number = side.vertices.find((v: number): boolean =>
          lids.upper[v]! > 0.99 && positions[3 * v + 2] === z,
        )!;
        const lower: number = side.vertices.find((v: number): boolean =>
          lids.lower[v]! > 0.99 && positions[3 * v + 2] === z,
        )!;
        assert.ok(Number.isInteger(upper) && Number.isInteger(lower));
        side.margins = [[start, upper, start + 1], [start, lower, start + 1]];
        if (remote === "triangles") {
          // Each canthus, the centre margin and its lateral neighbour
          // form a triangle of the lining on the synthetic sphere.
          indices.push(start, upper, upper - 1, start + 1, lower, lower + 1);
          const gap: number = Math.SQRT2 * RADIUS - side.radius(RADIUS, 0, RADIUS);
          side.vertices.push(start, start + 1);
          side.gaps = Float64Array.from([...side.gaps, gap, gap]);
          lids.upper = Float64Array.from([...lids.upper, 0, 0]);
          lids.lower = Float64Array.from([...lids.lower, 0, 0]);
        }
      }
    const skeleton: IAutoMovieSkeleton = { ...rig.skeleton, helpers: lids.helpers };
    const resolve: ReturnType<typeof AutoMovieGeometryKinematicsOperations.prepareResolvePose> =
      AutoMovieGeometryKinematicsOperations.prepareResolvePose(skeleton, rig.jointAxes, rig.restFrames);
    const follow: ReturnType<typeof Rig.prepareResolveHelperFollow> =
      Rig.prepareResolveHelperFollow(skeleton, rig.jointAxes, rig.restFrames);
    const add: ReturnType<typeof Rig.prepareAddJointMotions> =
      Rig.prepareAddJointMotions(skeleton, lids.expressionJoints);
    const palette: AutoMovieSkinJoint[] = [
      "head",
      ...lids.helpers.map((h: IAutoMovieHelperBone): AutoMovieSkinJoint => h.bone),
    ];
    const count: number = positions.length / 3;
    const coordinates: number[] = new Array<number>(positions.length).fill(0);
    for (const v of indices) coordinates[3 * v] = 1;
    const boneIndices: number[] = new Array<number>(4 * count).fill(0);
    const weights: number[] = new Array<number>(4 * count).fill(0);
    for (let v: number = 0; v < count; ++v) weights[4 * v] = 1;
    weighHumanLids(
      lids, palette, boneIndices, weights,
      { positions, indices, coordinates, owners: ["head", "eye.pocket"] },
      Int32Array.from({ length: count }, (_: unknown, i: number): number => i),
    );
    let stored: number = 0;
    const targets: IAutoMovieMeshMorphTarget[] = prepareHumanLidTargets({
      rig: lids,
      positions,
      palette,
      boneIndices,
      weights,
      method: "dual-quaternion",
      head: restBones.find((b: IAutoMovieResolvedBone): boolean => b.bone === "head")!,
      eyes: restBones,
      resolve,
      follow,
      skeleton,
      carried: [],
      // Store sparse shifts directly. These checks read positions only.
      shape: (
        shift: Float64Array,
        moved: readonly number[],
      ): ReturnType<ReturnType<typeof prepareHumanSkinTargetShape>> => {
        ++stored;
        return {
          indices: [...moved],
          positions: moved.flatMap((v: number): number[] => [
            shift[3 * v]!, shift[3 * v + 1]!, shift[3 * v + 2]!,
          ]),
          normals: new Array<number>(3 * moved.length).fill(0),
        };
      },
    });
    assert.ok(stored > 0);
    const skin: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinMeshInto> =
      AutoMovieGeometrySkinning.prepareSkinMeshInto(
        {
          positions, indices: null, normals: null, uvs: null, targets,
          skin: { joints: palette, boneIndices, weights, method: "dual-quaternion" },
        },
        restBones,
        lids.helpers,
      );
    const read: ReturnType<typeof AutoMovieGeometrySkinning.prepareMorphTargetWeights> =
      AutoMovieGeometrySkinning.prepareMorphTargetWeights(targets);
    const posed: Float64Array = new Float64Array(positions.length);
    for (const blink of [0, 0.25, 0.5, 0.75, 1]) {
      const pose: IAutoMoviePose = follow(add(
        { skeleton: skeleton.id, root: null, joints: [] },
        lids.expressionJoints.map((binding: IAutoMovieExpressionJoint): number =>
          binding.channel.startsWith("eyeBlink") ? blink : 0,
        ),
      ));
      skin(resolve(pose), posed, read(pose), pose.helpers);
      for (const side of lids.sides) {
        let drift: number = 0;
        side.vertices.forEach((v: number, n: number): void => {
          const x: number = posed[3 * v]! - side.centre[0];
          const y: number = posed[3 * v + 1]! - side.centre[1];
          const z: number = posed[3 * v + 2]! - side.centre[2];
          const gap: number = Math.hypot(x, y, z) - side.radius(x, y, z);
          assert.ok(gap >= 0, `${side.eye} enters the globe at blink ${blink}, vertex ${v}`);
          if (lids.upper[v]! + lids.lower[v]! > 0.5)
            drift = Math.max(drift, Math.abs(gap - side.gaps[n]!));
        });
        // The posterior band is allowed 0.05 mm of drift.
        assert.ok(drift <= 0.00005, `${side.eye} at blink ${blink} drifts ${drift * 1000} mm`);
      }
    }
  });

  /**
   * Bind the synthetic sheets with their channels carried by one skin vertex
   * beyond each lid, and read the skin at any gaze and channels.
   */
  function bindLids(
    fixture: ReturnType<typeof syntheticLids>,
    channels: readonly string[],
  ): (gaze: Partial<IAutoMovieJointPose>, open: readonly string[]) => {
    skin: Float64Array;
    bones: readonly IAutoMovieResolvedBone[];
    /** What each driven key weighs. */
    keys: [name: string, weight: number][];
  } {
    const { rig, restBones, lids }: ReturnType<typeof syntheticLids> = fixture;
    const positions: number[] = [...fixture.positions];
    const carried: IAutoMovieMeshMorphTarget[] = [];
    for (const { eye, centre: [x, y, z] } of lids.sides) {
      const far: number = positions.length / 3;
      positions.push(x, y + 5 * RADIUS, z);
      for (const channel of channels)
        carried.push({
          name: `${channel}${eye === "leftEye" ? "Left" : "Right"}`,
          indices: [far],
          positions: [0, 0.001, 0],
          normals: null,
        });
    }
    const count: number = positions.length / 3;
    const skeleton: IAutoMovieSkeleton = { ...rig.skeleton, helpers: lids.helpers };
    const resolve: ReturnType<typeof AutoMovieGeometryKinematicsOperations.prepareResolvePose> =
      AutoMovieGeometryKinematicsOperations.prepareResolvePose(skeleton, rig.jointAxes, rig.restFrames);
    const follow: ReturnType<typeof Rig.prepareResolveHelperFollow> =
      Rig.prepareResolveHelperFollow(skeleton, rig.jointAxes, rig.restFrames);
    const add: ReturnType<typeof Rig.prepareAddJointMotions> =
      Rig.prepareAddJointMotions(skeleton, lids.expressionJoints);
    const palette: AutoMovieSkinJoint[] = [
      "head",
      ...lids.helpers.map((h: IAutoMovieHelperBone): AutoMovieSkinJoint => h.bone),
    ];
    const boneIndices: number[] = new Array<number>(4 * count).fill(0);
    const weights: number[] = new Array<number>(4 * count).fill(0);
    for (let v: number = 0; v < count; ++v) weights[4 * v] = 1;
    weighHumanLids(
      lids, palette, boneIndices, weights,
      { positions, indices: [], coordinates: new Array<number>(3 * count).fill(0), owners: ["head"] },
      Int32Array.from({ length: count }, (_: unknown, i: number): number => i),
    );
    const targets: IAutoMovieMeshMorphTarget[] = prepareHumanLidTargets({
      rig: lids, positions, palette, boneIndices, weights, method: "dual-quaternion",
      head: restBones.find((b: IAutoMovieResolvedBone): boolean => b.bone === "head")!,
      eyes: restBones, resolve, follow, skeleton, carried,
      // Store sparse shifts directly. These checks read positions only.
      shape: (
        shift: Float64Array,
        moved: readonly number[],
      ): ReturnType<ReturnType<typeof prepareHumanSkinTargetShape>> => ({
        indices: [...moved],
        positions: moved.flatMap((v: number): number[] => [
          shift[3 * v]!, shift[3 * v + 1]!, shift[3 * v + 2]!,
        ]),
        normals: new Array<number>(3 * moved.length).fill(0),
      }),
    });
    const skin: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinMeshInto> =
      AutoMovieGeometrySkinning.prepareSkinMeshInto(
        {
          positions, indices: null, normals: null, uvs: null, targets,
          skin: { joints: palette, boneIndices, weights, method: "dual-quaternion" },
        },
        restBones,
        lids.helpers,
      );
    const read: ReturnType<typeof AutoMovieGeometrySkinning.prepareMorphTargetWeights> =
      AutoMovieGeometrySkinning.prepareMorphTargetWeights(targets);
    return (gaze: Partial<IAutoMovieJointPose>, open: readonly string[]) => {
      const level = (channel: string): number =>
        open.some((name: string): boolean => channel.startsWith(name)) ? 1 : 0;
      const pose: IAutoMoviePose = follow(add(
        {
          skeleton: skeleton.id,
          root: null,
          joints: lids.sides.map(({ eye }): IAutoMovieJointPose => ({
            bone: eye, flexion: 0, abduction: null, twist: 0, ...gaze,
          })),
        },
        lids.expressionJoints.map((row: IAutoMovieExpressionJoint): number => level(row.channel)),
      ));
      const active: (number | undefined)[] = read(pose, level);
      targets.forEach((target: IAutoMovieMeshMorphTarget, i: number): void => {
        if (!target.driver) active[i] = level(target.name);
      });
      const bones: readonly IAutoMovieResolvedBone[] = resolve(pose);
      return {
        skin: skin(bones, new Float64Array(3 * count), active, pose.helpers),
        bones,
        keys: targets.flatMap(({ name, driver }: IAutoMovieMeshMorphTarget, i: number): [string, number][] =>
          driver ? [[name, active[i] ?? 0]] : []),
      };
    };
  }

  test.each([
    ["a raised gaze", { flexion: -HUMAN_EYE_TURN.up }, ["eyeBlink"]],
    ["the widened eye", {}, ["eyeBlink", "eyeWide"]],
  ] as const)("a blink against %s lays the lids where the blink alone does", (_: string, gaze, open): void => {
    const fixture: ReturnType<typeof syntheticLids> = syntheticLids();
    // A true sphere, unlike the sampled globe, asks nothing of the lids as the eye turns.
    for (const side of fixture.lids.sides) {
      side.radius = (): number => RADIUS;
      side.gaps = new Float64Array(side.vertices.length).fill(0.0002);
    }
    const read: ReturnType<typeof bindLids> = bindLids(fixture, ["eyeBlink", "eyeWide"]);
    const alone: Float64Array = read({}, ["eyeBlink"]).skin;
    const mixed: Float64Array = read(gaze, open).skin;
    for (const side of fixture.lids.sides)
      for (const v of side.vertices)
        for (let axis: number = 0; axis < 3; ++axis)
          // Beyond the conforming band each of the two keys that the mixture
          // adds drops shifts under 0.01 mm.
          assert.ok(
            nclose(mixed[3 * v + axis]!, alone[3 * v + axis]!, 2e-5),
            `${side.eye} vertex ${v} axis ${axis}: ${mixed[3 * v + axis]} instead of ${alone[3 * v + axis]}`,
          );
  });

  test("no key of the lids weighs anything at rest, and a blink starts none of the squint's", (): void => {
    const read: ReturnType<typeof bindLids> = bindLids(syntheticLids(), ["eyeBlink", "eyeSquint"]);
    const { keys } = read({}, []);
    assert.ok(keys.length > 0);
    assert.deepEqual(keys.filter(([, weight]): boolean => weight !== 0), []);
    const lower: [string, number][] = read({}, ["eyeBlink"]).keys
      .filter(([name]): boolean => /LowerLid_|_squintBlink$/.test(name));
    assert.ok(lower.length > 0);
    assert.deepEqual(lower.filter(([, weight]): boolean => weight !== 0), []);
  });

  test.each([
    ["up", -HUMAN_EYE_TURN.up, 0],
    ["down", HUMAN_EYE_TURN.down, 0],
    ["to the left", 0, HUMAN_EYE_TURN.outer],
    ["to the right", 0, -HUMAN_EYE_TURN.outer],
  ] as const)("a gaze %s without a blink weighs none of the blink's keys on its way", (
    _: string, flexion: number, twist: number,
  ): void => {
    const read: ReturnType<typeof bindLids> = bindLids(syntheticLids(), ["eyeBlink"]);
    for (const share of [0.25, 0.5, 0.75, 1]) {
      const blinks: [string, number][] = read({ flexion: share * flexion, twist: share * twist }, []).keys
        .filter(([name]): boolean => name.endsWith("Blink"));
      assert.ok(blinks.length > 0);
      // At the whole gaze the lid stands where the key starts, but for rounding.
      assert.deepEqual(blinks.filter(([, weight]): boolean => weight > 1e-12), [], `at ${share} of the gaze`);
    }
  });

  test("a lowered inward gaze keeps the lids' clearance off a bulging cornea", (): void => {
    const fixture: ReturnType<typeof syntheticLids> = syntheticLids();
    /** A cornea 1 mm proud at the gaze, falling to the sclera about 40 degrees off it. */
    const bulge = (cosine: number): number => RADIUS + 0.001 * Math.max(0, cosine) ** 8;
    for (const side of fixture.lids.sides) {
      side.radius = (x: number, y: number, z: number): number => bulge(x / Math.hypot(x, y, z));
      side.gaps = Float64Array.from(side.vertices, (v: number): number => {
        const [x, y, z]: AutoMovieVector3Tuple = [0, 1, 2].map(
          (axis: number): number => fixture.positions[3 * v + axis]! - side.centre[axis]!,
        ) as AutoMovieVector3Tuple;
        return Math.hypot(x, y, z) - side.radius(x, y, z);
      });
    }
    const read: ReturnType<typeof bindLids> = bindLids(fixture, []);
    for (const side of fixture.lids.sides) {
      const { skin, bones } = read(
        {
          flexion: HUMAN_EYE_TURN.down,
          twist: side.eye === "leftEye" ? -HUMAN_EYE_TURN.inner : HUMAN_EYE_TURN.inner,
        },
        [],
      );
      const rest: IAutoMovieResolvedBone = fixture.restBones.find(({ bone }): boolean => bone === side.eye)!;
      const turned: IAutoMovieResolvedBone = bones.find(({ bone }): boolean => bone === side.eye)!;
      const { x, y, z, w }: IAutoMovieQuaternion = rest.worldRotation;
      const gaze: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
        turned.worldRotation,
        AutoMovieGeometryQuaternion.rotateVector({ x: -x, y: -y, z: -z, w }, { x: 1, y: 0, z: 0 }),
      );
      side.vertices.forEach((v: number, n: number): void => {
        const px: number = skin[3 * v]! - side.centre[0];
        const py: number = skin[3 * v + 1]! - side.centre[1];
        const pz: number = skin[3 * v + 2]! - side.centre[2];
        const reach: number = Math.hypot(px, py, pz);
        const gap: number = reach - bulge((px * gaze.x + py * gaze.y + pz * gaze.z) / reach);
        assert.ok(
          nclose(gap, side.gaps[n]!, 1e-9),
          `${side.eye} vertex ${v} stands ${gap * 1000} mm off the globe instead of ${side.gaps[n]! * 1000}`,
        );
      });
    }
  });

  test("the lids close to the contact and stop there for any sum of channels and gaze", (): void => {
    const { rig, lids } = syntheticLids();
    const skeleton: IAutoMovieSkeleton = {
      ...rig.skeleton,
      helpers: [...(rig.skeleton.helpers ?? []), ...lids.helpers],
    };
    const add: ReturnType<typeof Rig.prepareAddJointMotions> =
      Rig.prepareAddJointMotions(skeleton, lids.expressionJoints);
    const follow = Rig.prepareResolveHelperFollow(
      skeleton,
      rig.jointAxes,
      rig.restFrames,
    );
    const levels: readonly number[] = [0, 0.5, 1];
    for (const side of lids.sides)
      for (const gaze of [-25, 0, 20, 35])
        for (const blink of levels)
          for (const squint of levels)
            for (const wide of levels)
              for (const cheek of levels) {
                const weight = (channel: string): number =>
                  channel.startsWith("eyeBlink")
                    ? blink
                    : channel.startsWith("eyeSquint")
                      ? squint
                      : channel.startsWith("cheekSquint")
                        ? cheek
                        : wide;
                const joints: IAutoMovieJointPose[] = [
                  { bone: side.eye, flexion: gaze, abduction: null, twist: 0 },
                ];
                const pose: IAutoMoviePose = follow(
                  add(
                    { skeleton: skeleton.id, root: null, joints },
                    lids.expressionJoints.map((row: IAutoMovieExpressionJoint): number => weight(row.channel)),
                  ),
                );
                const angle = (bone: AutoMovieSkinHelperBone): number =>
                  (pose.helpers ?? []).filter((h) => h.bone === bone).at(-1)?.flexion ?? 0;
                const closing: number = angle(side.upper) - angle(side.lower);
                assert.ok(
                  closing <= side.contact + 1e-9,
                  `${side.eye} closes ${closing} past ${side.contact} at gaze ${gaze}, blink ${blink}, squint ${squint}, wide ${wide}, cheek ${cheek}`,
                );
                if (gaze === 0 && blink === 1 && squint === 0 && wide === 0 && cheek === 0)
                  assert.ok(
                    Math.abs(closing - side.contact) < 1e-9,
                    `${side.eye} blink closes ${closing}, contact ${side.contact}`,
                  );
              }
  });
});

describe("blendHumanSkinMotions", (): void => {
  test("solve undoes the blend's linear part", (): void => {
    const motions: IHumanRigidMotion[] = [
      { rotation: normalize([0.1, -0.3, 0.2, 0.9]), translation: [0.01, -0.02, 0.005] },
      { rotation: normalize([-0.2, 0.05, 0.4, 0.8]), translation: [-0.004, 0.003, 0.02] },
    ];
    const point: number[] = [0.03, 1.6, -0.04];
    const shift: number[] = [0.002, -0.001, 0.0035];
    for (const method of ["linear", "dual-quaternion"] as const)
      for (const weights of [
        [0.3, 0.2],
        [0.9, 0.1],
        [0, 0.6],
      ]) {
        const blend = blendHumanSkinMotions(motions, weights, method);
        const back: number[] = [0, 0, 0];
        blend.solve(shift, back);
        const a: number[] = [0, 0, 0];
        const b: number[] = [0, 0, 0];
        blend.apply(point, a);
        blend.apply(
          point.map((c: number, k: number): number => c + back[k]!),
          b,
        );
        for (let k: number = 0; k < 3; ++k)
          assert.ok(Math.abs(b[k]! - a[k]! - shift[k]!) < 1e-12, `${method} ${weights}`);
      }
  });

  test("work-count guard: deriveHumanLidRig AABB reach culling skips x/y reads on distant unrelated body vertices", (): void => {
    const centre: readonly [number, number, number] = [0.08, 1.58, 0.032];
    const radius: number = 0.012;
    const globe: number[] = [];
    for (let i: number = 0; i <= 16; ++i) {
      const a: number = (Math.PI * i) / 16;
      globe.push(radius * Math.cos(a), radius * Math.sin(a), 0);
    }
    // Near eyelid margin vertices within `NEAR * radius` (0.0012 m) of the globe
    // plus 100 distant unrelated vertices on the same +Z half-body whose Z
    // exceeds `centre[2] + REACH * radius`.
    const nearRadius: number = radius + 0.0005;
    const elevRad: number = 0.35;
    const ax: number = nearRadius * Math.cos(elevRad);
    const ay: number = nearRadius * Math.sin(elevRad);
    const basePositions: number[] = [
      centre[0] + ax, centre[1] + ay, centre[2],
      centre[0] + ax, centre[1] - ay, centre[2],
      centre[0] + ax, centre[1] + ay, centre[2] + 0.001,
      centre[0] + ax, centre[1] - ay, centre[2] + 0.001,
    ];
    const extraCount: number = 100;
    const fullPositions: number[] = [...basePositions];
    for (let k: number = 0; k < extraCount; ++k)
      fullPositions.push(0.08, 1.0 - k * 0.005, centre[2] + 0.2 + k * 0.001);

    let distantXReads: number = 0;
    const distantStartOffset: number = basePositions.length;
    const trackedPositions: ArrayLike<number> = new Proxy(fullPositions, {
      get(target: number[], prop: string | symbol): unknown {
        if (typeof prop === "string") {
          const idx: number = Number(prop);
          if (
            Number.isInteger(idx) &&
            idx >= distantStartOffset &&
            idx % 3 === 0
          )
            ++distantXReads;
        }
        return Reflect.get(target, prop);
      },
    });
    const totalVerts: number = fullPositions.length / 3;
    const upper: Float64Array = new Float64Array(totalVerts);
    const lower: Float64Array = new Float64Array(totalVerts);
    upper[0] = 1;
    upper[2] = 1;
    lower[1] = 1;
    lower[3] = 1;
    const eyeRest: IAutoMovieTransform = {
      translation: { x: centre[0], y: centre[1], z: centre[2] },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    };
    const rig: IHumanLidRig | null = deriveHumanLidRig({
      positions: trackedPositions,
      upper,
      lower,
      eyes: [{ bone: "leftEye", rest: eyeRest, centre, globe }],
    });
    assert.ok(rig !== null);
    assert.equal(rig.sides[0]!.vertices.length, 4);
    // Out-of-reach Z vertices must be rejected by `Math.abs(dz) > reach` before reading X/Y.
    assert.equal(distantXReads, 0);
  });

  test("an indexed orbital attachment stays on its lid beyond the radial search", (): void => {
    const { input } = syntheticLids();
    const eye = input.eyes[0]!;
    const positions = Array.from(input.positions);
    const vertex = positions.length / 3;
    positions.push(eye.centre[0] + 0.022, eye.centre[1] + 0.012, eye.centre[2]);
    const rig = deriveHumanLidRig({
      ...input,
      positions,
      upper: Float64Array.from([...input.upper, 0]),
      lower: Float64Array.from([...input.lower, 0]),
      influence: new Map([[vertex, 0]]),
    });
    assert.ok(rig?.sides.find((side) => side.eye === eye.bone)?.vertices.includes(vertex));
  });

  test("closure-prepare guard: prepareHumanGlobeRadius reads zero globe positions after preparation and isolates caller mutations", (): void => {
    // Three meridian rings tracing a non-spherical profile (bulging anterior cornea
    // at +X = 0.013, equator radius 0.012, posterior pole at -X = -0.012).
    const rawGlobe: number[] = [
      0.013, 0, 0,
      0, 0.012, 0,
      0, 0, 0.012,
      -0.012, 0, 0,
    ];
    let reads: number = 0;
    const trackedGlobe: ArrayLike<number> = new Proxy(rawGlobe, {
      get(target: number[], prop: string | symbol): unknown {
        if (typeof prop === "string" && Number.isInteger(Number(prop))) ++reads;
        return Reflect.get(target, prop);
      },
    });
    const radiusFn: (x: number, y: number, z: number) => number =
      prepareHumanGlobeRadius(trackedGlobe);
    const readsAfterPrepare: number = reads;
    assert.ok(readsAfterPrepare > 0);

    // Mutate caller positions after preparation to verify snapshot isolation.
    rawGlobe.fill(0);

    // Shuffled/reversed queries across anterior pole, equator, posterior pole and oblique rays.
    const probes: readonly { dir: readonly [number, number, number]; expected: number }[] = [
      { dir: [-1, 0, 0], expected: 0.012 },
      { dir: [1, 0, 0], expected: 0.013 },
      { dir: [0, 1, 0], expected: 0.012 },
      { dir: [0, 0, -1], expected: 0.012 },
      // 45-degree anterior ray meets the segment from (0.013, 0) to (0, 0.012):
      // t/sqrt(2) * (1/0.013 + 1/0.012) = 1 -> t = sqrt(2) / (1/0.013 + 1/0.012).
      { dir: [1, 1, 0], expected: Math.SQRT2 / (1 / 0.013 + 1 / 0.012) },
      { dir: [-1, 0, 1], expected: Math.SQRT2 * 0.006 },
      { dir: [1, 0, 0], expected: 0.013 },
    ];
    for (const p of probes) {
      const actual: number = radiusFn(p.dir[0], p.dir[1], p.dir[2]);
      assert.ok(
        Math.abs(actual - p.expected) <= 1e-12,
        `dir=${p.dir.join(",")} expected ${p.expected}, got ${actual}`,
      );
    }
    assert.equal(reads, readsAfterPrepare);
  });
});

/** A helper's world frame under a head at rest. */
function world(
  head: IAutoMovieResolvedBone,
  local: { translation: IAutoMovieVector3; rotation: IAutoMovieQuaternion },
): { position: IAutoMovieVector3; rotation: IAutoMovieQuaternion } {
  const offset: IAutoMovieVector3 = rotate(head.worldRotation, local.translation);
  return {
    position: {
      x: head.worldPosition.x + offset.x,
      y: head.worldPosition.y + offset.y,
      z: head.worldPosition.z + offset.z,
    },
    rotation: multiply(head.worldRotation, local.rotation),
  };
}

function rotate(q: IAutoMovieQuaternion, p: IAutoMovieVector3): IAutoMovieVector3 {
  const tx: number = 2 * (q.y * p.z - q.z * p.y);
  const ty: number = 2 * (q.z * p.x - q.x * p.z);
  const tz: number = 2 * (q.x * p.y - q.y * p.x);
  return {
    x: p.x + q.w * tx + (q.y * tz - q.z * ty),
    y: p.y + q.w * ty + (q.z * tx - q.x * tz),
    z: p.z + q.w * tz + (q.x * ty - q.y * tx),
  };
}

function multiply(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): IAutoMovieQuaternion {
  return {
    x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
    y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
    z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
    w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
  };
}

function conjugate(q: IAutoMovieQuaternion): IAutoMovieQuaternion {
  return { x: -q.x, y: -q.y, z: -q.z, w: q.w };
}

function normalize(q: AutoMovieQuaternionTuple): AutoMovieQuaternionTuple {
  const length: number = Math.hypot(...q);
  return [q[0] / length, q[1] / length, q[2] / length, q[3] / length];
}
