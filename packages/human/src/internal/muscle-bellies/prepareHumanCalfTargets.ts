import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector as V,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieDrivenCurve,
  IAutoMovieDrivenCurvePoint,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

import type { IHumanRestAngles } from "../humanoid-rom/IHumanRestAngles";
import { leastHumanShift } from "../skin-rig/leastHumanShift";
import { prepareHumanTargetShape } from "../skin-rig/prepareHumanTargetShape";
import { HUMAN_CALF_BELLIES } from "./HUMAN_CALF_BELLIES";
import type { IHumanMuscleBelly } from "./IHumanMuscleBelly";
import { liftHumanMuscleBelly } from "./liftHumanMuscleBelly";
import { rampBetween } from "./rampBetween";
import { readHumanBellySection } from "./readHumanBellySection";

/** Places along the shin where its extents are measured. */
const STATIONS: number = 24;

/** Share of the shin's length on either side of a station that it reads. */
const BAND: number = 0.042;

/** Places between which the shin's skin follows the bellies. */
const [ANKLE, KNEE]: readonly [number, number] = [0.085, 0.94];

/**
 * Thicken the calf where its muscles shorten.
 *
 * The trained corrections hold what a bent elbow or knee does to its muscles.
 * They thin the calf by 3 to 4 % as the heel rises, where its muscles work
 * hardest. Each belly gives one morph target per leg, whose weight is the
 * product of its efforts over the ankle and the knee.
 *
 * A point of the skin takes a belly's lift by its distance from the belly's
 * middle in the limb's section, and moves away from the shin's axis. What the
 * bellies add in volume is taken from the skin around them, so a contraction
 * moves volume and adds none.
 *
 * @param skin The rest skin, its joints and optional clinical rest angles, in
 *   metres, +Z to the wearer's right, and the greatest error of a point that
 *   is allowed, metres.
 * @param shape The target reader of this rest surface.
 * @returns The targets, none on a leg without skin round its shin.
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the binding of the lower leg
 *   and the fibres of the calf. Here each target is balanced by itself and carries the lift of
 *   full effort, so efforts scale it evenly
 */
export function prepareHumanCalfTargets(skin: {
  positions: ArrayLike<number>;
  normals: ArrayLike<number>;
  indices: ArrayLike<number>;
  jointPositions: ReadonlyMap<string, AutoMovieVector3Tuple>;
  restFrames?: Readonly<Partial<Record<string, IHumanRestAngles>>>;
  accuracy: number;
}, shape: ReturnType<typeof prepareHumanTargetShape> = prepareHumanTargetShape(
  skin,
)): IAutoMovieMeshMorphTarget[] {
  return (["left", "right"] as const).flatMap(
    (side: "left" | "right"): IAutoMovieMeshMorphTarget[] =>
      legOf(skin, side, shape),
  );
}

function legOf(
  skin: Parameters<typeof prepareHumanCalfTargets>[0],
  side: "left" | "right",
  shape: ReturnType<typeof prepareHumanTargetShape>,
): IAutoMovieMeshMorphTarget[] {
  const { positions, indices, jointPositions }: typeof skin = skin;
  const sign: number = side === "right" ? 1 : -1;
  const [ankle, knee, toes]: AutoMovieVector3Tuple[] = (
    ["Foot", "LowerLeg", "Toes"] as const
  ).map((part): AutoMovieVector3Tuple => jointPositions.get(`${side}${part}`)!);
  const length: number = V.norm(V.sub(knee!, ankle!));
  const up: AutoMovieVector3Tuple = V.scale(V.sub(knee!, ankle!), 1 / length);
  const toe: AutoMovieVector3Tuple = V.sub(toes!, ankle!);
  const ahead: AutoMovieVector3Tuple = V.sub(toe, V.scale(up, V.dot(toe, up)));
  const front: AutoMovieVector3Tuple = V.scale(ahead, 1 / V.norm(ahead));
  // +X forward crossed with +Y up is +Z, the right side's outside.
  const out: AutoMovieVector3Tuple = V.scale(V.cross(front, up), sign);

  const samples: ISample[] = [];
  for (let v: number = 0; v < positions.length / 3; ++v) {
    const point: AutoMovieVector3Tuple = [
      positions[3 * v]!,
      positions[3 * v + 1]!,
      positions[3 * v + 2]!,
    ];
    if (sign * point[2] <= 0) continue;
    const from: AutoMovieVector3Tuple = V.sub(point, ankle!);
    const at: number = V.dot(from, up) / length;
    const x: number = V.dot(from, out);
    const z: number = V.dot(from, front);
    if (
      at < 0.015 ||
      at > 1 ||
      AutoMovieGeometryMath.hypot(x, z) > 0.31 * length
    )
      continue;
    samples.push({ v, at, x, z });
  }

  const measured: number[][] = [];
  for (let i: number = 0; i <= STATIONS; ++i) {
    const at: number = Math.min(KNEE, Math.max(0.09, i / STATIONS));
    const near: ISample[] = samples.filter(
      (sample: ISample): boolean => Math.abs(sample.at - at) <= BAND,
    );
    if (near.length === 0) return [];
    const [x0, x1, z0, z1]: number[] = near.reduce(
      ([a, b, c, d]: number[], { x, z }: ISample): number[] => [
        Math.min(a!, x),
        Math.max(b!, x),
        Math.min(c!, z),
        Math.max(d!, z),
      ],
      [Infinity, -Infinity, Infinity, -Infinity],
    );
    if (x1! <= x0! || z1! <= z0!) return [];
    measured.push([
      (x0! + x1!) / 2,
      (z0! + z1!) / 2,
      (x1! - x0!) / 2,
      (z1! - z0!) / 2,
    ]);
  }
  const rows: number[][] = measured.map((row: number[], i: number): number[] =>
    row.map(
      (own: number, k: number): number =>
        0.5 * own +
        0.25 * ((measured[i - 1] ?? row)[k]! + (measured[i + 1] ?? row)[k]!),
    ),
  );
  /** Middle and half extents of the shin, outward and forward. */
  const sectionAt = (at: number): number[] => {
    const f: number = Math.min(1, Math.max(0, at)) * STATIONS;
    const i: number = Math.min(STATIONS - 1, Math.floor(f));
    return rows[i]!.map(
      (own: number, k: number): number => own + (f - i) * (rows[i + 1]![k]! - own),
    );
  };

  const points: Map<number, IPoint> = new Map();
  for (const { v, at, x, z } of samples) {
    if (at <= ANKLE || at >= KNEE) continue;
    const [cx, cz, rx, rz]: number[] = sectionAt(at);
    const [u, w]: number[] = [(x - cx!) / rx!, (z - cz!) / rz!];
    const reach: number = AutoMovieGeometryMath.hypot(u!, w!);
    if (reach < 0.2) continue;
    const [a, b]: number[] = [u! / reach, w! / reach];
    const edge: number = rampBetween(ANKLE, 0.24, at) *
      rampBetween(KNEE, 0.8, at);
    const height: number = (at - 0.38) / 0.24;
    points.set(v, {
      at,
      a: a!,
      b: b!,
      edge,
      extent: [rx!, rz!],
      flux: 0,
      balance:
        edge *
        Math.min(rx!, rz!) *
        rampBetween(0.82, -0.18, b!) *
        (0.26 + 0.74 * AutoMovieGeometryMath.exp(-height * height)),
    });
  }

  // First-order change of the enclosed volume per metre of each point's lift.
  let whole: number = 0;
  for (let t: number = 0; t < indices.length; t += 3) {
    const corners: number[] = [indices[t]!, indices[t + 1]!, indices[t + 2]!];
    if (!corners.some((v: number): boolean => points.has(v))) continue;
    const [p, q, r]: AutoMovieVector3Tuple[] = corners.map(
      (v: number): AutoMovieVector3Tuple => [
        positions[3 * v]!,
        positions[3 * v + 1]!,
        positions[3 * v + 2]!,
      ],
    );
    const normal: AutoMovieVector3Tuple = V.cross(V.sub(q!, p!), V.sub(r!, p!));
    for (const v of corners) {
      const point: IPoint | undefined = points.get(v);
      if (point === undefined) continue;
      const share: number = V.dot(normal, out) * point.a +
        V.dot(normal, front) * point.b;
      point.flux += share;
      whole += share * point.balance;
    }
  }
  if (whole <= 0) return [];

  const shift: Float64Array = new Float64Array(positions.length);
  const leastShift: number = leastHumanShift(skin.accuracy);
  const ankleRest: number = skin.restFrames?.[`${side}Foot`]?.flexion?.neutral ??
    0;
  return HUMAN_CALF_BELLIES.map((
    belly: IHumanMuscleBelly,
  ): IAutoMovieMeshMorphTarget => {
    const lifts: Map<number, number> = new Map();
    let added: number = 0;
    for (const [v, point] of points) {
      const own: number = transfer(belly, point);
      lifts.set(v, own);
      added += point.flux * own;
    }
    const moved: number[] = [];
    for (const [v, { a, b, balance }] of points) {
      const own: number = lifts.get(v)! - (balance * added) / whole;
      if (Math.abs(own) < leastShift) continue;
      moved.push(v);
      for (let k: number = 0; k < 3; ++k)
        shift[3 * v + k] = own * (a * out[k]! + b * front[k]!);
    }
    const stored: ReturnType<typeof shape> = shape(shift, moved);
    for (const v of moved) shift.fill(0, 3 * v, 3 * v + 3);
    const [far, near]: IHumanMuscleBelly["effort"] = belly.effort;
    return {
      name: `${side}LowerLeg_${belly.name}`,
      ...stored,
      weight: {
        factors: [
          {
            coordinate: { of: `${side}Foot`, axis: "flexion" },
            curve: anchorEffortAtRest(far, ankleRest),
          },
          { coordinate: { of: `${side}LowerLeg`, axis: "flexion" }, curve: near },
        ],
      },
    };
  });
}

/**
 * Anchor a decreasing ankle-effort curve so the bound rest posture carries
 * zero lift even when the neutral skin stands slightly plantarflexed.
 */
function anchorEffortAtRest(
  curve: IAutoMovieDrivenCurve,
  rest: number,
): IAutoMovieDrivenCurve {
  const first: IAutoMovieDrivenCurvePoint = curve.points[0]!;
  const last: IAutoMovieDrivenCurvePoint = curve.points[curve.points.length -
    1]!;
  if (rest >= last.source) return curve;
  return {
    points: [
      { source: Math.min(first.source, rest - 1), output: first.output },
      { source: rest, output: last.output },
    ],
  };
}

/** The share of a belly's lift that reaches one point of the skin. */
function transfer(belly: IHumanMuscleBelly, point: IPoint): number {
  const { sections, gain, flank }: IHumanMuscleBelly = belly;
  const { out, front, width, depth }: IHumanMuscleBelly.ISection =
    readHumanBellySection(sections, point.at);
  const x: number = (point.a - out) / (width + 0.22);
  const z: number = (point.b - front) / (depth + 0.23);
  return (
    point.edge *
    (gain + flank * point.a * point.a) *
    AutoMovieGeometryMath.exp(-0.77 * (x * x + z * z)) *
    liftHumanMuscleBelly(belly, point.extent, point.at)
  );
}

/** A skin vertex beside the shin: its place along it, outward and forward. */
interface ISample {
  v: number;
  at: number;
  x: number;
  z: number;
}

/** A skin vertex that the bellies move. */
interface IPoint {
  at: number;
  /** Direction away from the shin's axis, outward and forward. */
  a: number;
  b: number;
  /** Half extents of the limb at its place, outward and forward, in metres. */
  extent: readonly [out: number, front: number];
  /** Fades out towards both joints. */
  edge: number;
  /** Volume swept per metre of lift, six times. */
  flux: number;
  /** Metres it gives back for the volume that the bellies add. */
  balance: number;
}
