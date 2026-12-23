/**
 * Read the laws of the jaw, the lids and the opening lips from MakeHuman's
 * face targets on HM08 (CC0), which the package already holds.
 *
 * Run from the repository root, bundled in memory:
 * `test/node_modules/.bin/esbuild packages/human/src/executable/convertHumanFaceLaws.ts --bundle --platform=node | node -`
 * It reads no file and no address outside the package and prints the values of
 * `HUMAN_JAW_LAW`, `HUMAN_LID_LAW`, `HUMAN_LIP_OPENING` and `HUMAN_MOUTH_FLOOR`,
 * with the residual of every fit.
 *
 * Every turn is Horn's least-squares fit of a target's vertices. Places are
 * metres in the figure frame (+X forward, +Y up, +Z the person's right), and
 * printed lengths are millimetres. Both sides are averaged in the left one's
 * frame, so the laws are mirror images of each other.
 */
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieQuaternionTuple,
  AutoMovieVector3Tuple,
  IAutoMovieFitRigidMeshTransform,
} from "@automovie/interface";

import { HUMAN_FACE_UNITS_HM08 } from "../internal/face-units/HUMAN_FACE_UNITS_HM08";
import type { IHumanFaceUnits } from "../internal/face-units/IHumanFaceUnits";
import { decodeHumanFaceUnits } from "../internal/face-units/decodeHumanFaceUnits";
import { HUMAN_MOUTH_PRIOR_LOWER } from "../internal/head/mouth-prior/HUMAN_MOUTH_PRIOR_LOWER";
import { humanSkeletonMathRotate } from "../internal/kinematics/skeleton-math/humanSkeletonMathRotate";
import { humanJawAngles } from "../internal/skin-rig/humanJawAngles";

const UNITS: IHumanFaceUnits = decodeHumanFaceUnits(HUMAN_FACE_UNITS_HM08);
const DEGREES: number = 180 / Math.PI;

/** A lid's turn on the eye's clinical axes, degrees, and its fit. */
interface ITurn {
  readonly flexion: number;
  readonly abduction: number;
  readonly twist: number;
  /** Root mean square distance the turn leaves, millimetres. */
  readonly residual: number;
}

function main(): void {
  readJaw();
  readLids();
  readLips();
  readFloor();
}

/** The mandible: the rigid motion of the lower teeth under each jaw target. */
function readJaw(): void {
  const eye: AutoMovieVector3Tuple = mean([landmark("leftGlobe"), landmark("rightGlobe")]);
  const incisor: AutoMovieVector3Tuple = incisorEdge();
  console.log("incisor from the eyes' midpoint", millimetres(minus(incisor, eye)));
  const teeth: number[] = Array.from(
    { length: UNITS.vertexCount - UNITS.teethStart },
    (_, i): number => UNITS.teethStart + i,
  );
  const open: IAutoMovieFitRigidMeshTransform.IResult = fit("jawOpen", teeth);
  // The opening's fixed point in the midsagittal plane, (I - R) p = t.
  const angle: number = 2 * Math.atan2(open.rotation.z, open.rotation.w);
  const t: AutoMovieVector3Tuple = apply(open, [0, 0, 0]);
  const half: number = 1 / Math.tan(angle / 2);
  const pivot: AutoMovieVector3Tuple = [
    (t[0] - half * t[1]) / 2, (t[1] + half * t[0]) / 2, 0,
  ];
  console.log("pivot from the eyes' midpoint", millimetres(minus(pivot, eye)),
    "missed by", millimetres(minus(apply(open, pivot), pivot)));
  for (const name of ["jawOpen", "jawLeft", "jawRight", "jawForward"]) {
    const motion: IAutoMovieFitRigidMeshTransform.IResult = fit(name, teeth);
    const { x, y, z, w } = motion.rotation;
    const sine: number = Math.hypot(x, y, z);
    console.log(name, {
      axis: sine === 0 ? null : [x / sine, y / sine, z / sine].map(round),
      degrees: round(2 * Math.atan2(sine, w) * DEGREES),
      slide: millimetres(minus(apply(motion, pivot), pivot)),
      incisorShift: millimetres(minus(apply(motion, incisor), incisor)),
      residual: residual(name, teeth, (p): AutoMovieVector3Tuple => apply(motion, p)),
    });
  }
}

/** The lids: the turn of each lid's margin about its globe centre. */
function readLids(): void {
  for (const name of [
    "eyeBlink", "eyeWide", "eyeSquint", "cheekSquint",
    "eyeLookDown", "eyeLookUp", "eyeLookIn", "eyeLookOut",
  ])
    for (const lid of ["upperLid", "lowerLid"] as const)
      console.log(name, lid, turnOf(name, lid));
}

function turnOf(name: string, lid: "upperLid" | "lowerLid"): ITurn[] {
  return (["Left", "Right"] as const).map((side): ITurn => {
    const right: boolean = side === "Right";
    const centre: AutoMovieVector3Tuple = landmark(right ? "rightGlobe" : "leftGlobe");
    const weights: Float32Array = UNITS[lid];
    const vertices: number[] = [];
    let peak: number = 0;
    for (let v: number = 0; v < UNITS.teethStart; ++v)
      if (place(v)[2] > 0 === right) peak = Math.max(peak, weights[v]!);
    for (let v: number = 0; v < UNITS.teethStart; ++v)
      if (place(v)[2] > 0 === right && weights[v]! >= MARGIN * peak) vertices.push(v);
    const target: string = `${name}${side}`;
    const motion: IAutoMovieFitRigidMeshTransform.IResult = fit(target, vertices, centre);
    const { x, y, z, w } = motion.rotation;
    // The mirror through the midsagittal plane turns the other way about X and Y.
    const rotation: AutoMovieQuaternionTuple = right ? [-x, -y, z, w] : [x, y, z, w];
    // Flexion about -Z, abduction about +X, twist about +Y.
    const [flexion, abduction, twist]: ReturnType<typeof humanJawAngles> =
      humanJawAngles(rotation, [[0, 1, 0], [-1, 0, 0], [0, 0, 1]]);
    return {
      flexion: round(flexion),
      abduction: round(abduction),
      twist: round(twist),
      residual: residual(target, vertices, (p): AutoMovieVector3Tuple => apply(motion, p)),
    };
  });
}

/**
 * The lips' free edge under the opening, in shares of the lower lip's travel,
 * how far that lip leaves the mandible's turn, in shares of the incisors' travel,
 * and the slope that ends the profile from a lip's centre to its corner.
 */
function readLips(): void {
  const moved: Map<number, AutoMovieVector3Tuple> = shifts("jawOpen");
  const cheilion: AutoMovieVector3Tuple = landmark("rightCheilion");
  const rim: number[] = [];
  for (let v: number = 0; v < UNITS.teethStart; ++v)
    if ((UNITS.flags[v]! & 2) !== 0 && Math.abs(place(v)[2]) <= cheilion[2] + 1e-6) rim.push(v);
  const shift = (v: number): AutoMovieVector3Tuple => moved.get(v) ?? [0, 0, 0];
  const nearest = (list: readonly number[], to: AutoMovieVector3Tuple): number =>
    list.reduce((a, b): number =>
      Math.hypot(...minus(place(b), to)) < Math.hypot(...minus(place(a), to)) ? b : a);
  const corner: number = nearest(rim, cheilion);
  const middle: number[] = rim.filter((v): boolean => Math.abs(place(v)[2]) < 1e-4);
  const [upper, lower]: number[] = middle.sort((a, b): number => place(b)[1] - place(a)[1]);
  const travel: AutoMovieVector3Tuple = shift(lower!);
  const end: AutoMovieVector3Tuple = shift(corner);
  console.log("lower centre", millimetres(travel), "upper centre", millimetres(shift(upper!)));
  console.log("corner's shares", [
    end[0] / travel[0], end[1] / travel[1], end[2] / Math.hypot(travel[0], travel[1]),
  ].map(round));
  // What the lower lip leaves the mandible's turn by, at its edge and its border.
  const teeth: number[] = Array.from(
    { length: UNITS.vertexCount - UNITS.teethStart },
    (_, i): number => UNITS.teethStart + i,
  );
  const jaw: IAutoMovieFitRigidMeshTransform.IResult = fit("jawOpen", teeth);
  const incisor: AutoMovieVector3Tuple = incisorEdge();
  const chord: number = Math.hypot(...minus(apply(jaw, incisor), incisor));
  const front: number[] = Array.from({ length: UNITS.teethStart }, (_, v): number => v)
    .filter((v): boolean => (UNITS.flags[v]! & 1) === 0 && Math.abs(place(v)[2]) < 1e-3);
  for (const [name, v] of [
    ["edge", lower!], ["border", nearest(front, landmark("labraleInferius"))],
  ] as const) {
    const past: AutoMovieVector3Tuple = minus(plus(place(v), shift(v)), apply(jaw, place(v)));
    console.log(name, [past[0] / chord, past[1] / chord].map(round));
  }
  // c(s) = s²(3 - 2s) + m (s³ - s²), least squares over both lips and sides.
  let product: number = 0;
  let square: number = 0;
  const rows: [number, number][] = [];
  for (const v of rim) {
    const s: number = Math.abs(place(v)[2]) / cheilion[2];
    const from: AutoMovieVector3Tuple = shift(place(v)[1] > place(corner)[1] ? upper! : lower!);
    const span: AutoMovieVector3Tuple = minus(end, from);
    const d: AutoMovieVector3Tuple = minus(shift(v), from);
    const share: number = (d[0] * span[0] + d[1] * span[1]) / (span[0] ** 2 + span[1] ** 2);
    const basis: number = s ** 3 - s ** 2;
    rows.push([s, share]);
    product += basis * (share - s * s * (3 - 2 * s));
    square += basis * basis;
  }
  const slope: number = product / square;
  console.log("end slope", round(slope), "root mean square error", round(Math.sqrt(rows.reduce(
    (sum, [s, share]): number =>
      sum + (s * s * (3 - 2 * s) + slope * (s ** 3 - s ** 2) - share) ** 2, 0) / rows.length)));
}

/**
 * The jaw's weight along the floor of the mouth: the oral cavity's median
 * vertices below the lower teeth, each at its depth behind the incisors' edge
 * in lengths of the lower arch.
 */
function readFloor(): void {
  let back: number = Infinity;
  let bottom: number = Infinity;
  for (let v: number = UNITS.teethStart; v < UNITS.vertexCount; ++v) {
    const [x, y]: AutoMovieVector3Tuple = place(v);
    back = Math.min(back, x);
    bottom = Math.min(bottom, y);
  }
  const front: number = incisorEdge()[0];
  const rows: number[][] = [];
  for (let v: number = 0; v < UNITS.teethStart; ++v) {
    const [x, y, z]: AutoMovieVector3Tuple = place(v);
    if ((UNITS.flags[v]! & 1) !== 0 && Math.abs(z) < 1e-4 && y < bottom)
      rows.push([(front - x) / (front - back), UNITS.jaw[v]!].map(round));
  }
  rows.sort((a, b): number => a[0]! - b[0]!);
  console.log("mouth floor, depth and jaw's share", rows);
}

/** The lower central incisors' edge: the highest front teeth on the median plane. */
function incisorEdge(): AutoMovieVector3Tuple {
  const front: AutoMovieVector3Tuple[] = [];
  for (let v: number = UNITS.teethStart; v < UNITS.vertexCount; ++v) {
    const p: AutoMovieVector3Tuple = place(v);
    if (Math.abs(p[2]) < CENTRAL && p[0] > landmark("leftCheilion")[0]) front.push(p);
  }
  front.sort((a, b): number => b[1] - a[1]);
  const edge: AutoMovieVector3Tuple[] = front.filter((p): boolean => front[0]![1] - p[1] < 1e-3);
  const [x, y]: AutoMovieVector3Tuple = mean(edge);
  return [x, y, 0];
}

/**
 * Fit a target's rigid motion over some vertices. With a centre, every point
 * enters with its reflection through it. Both point sets then have that centre
 * as their centroid, and the fitted motion is a pure turn about it.
 */
function fit(
  name: string,
  vertices: readonly number[],
  centre?: AutoMovieVector3Tuple,
): IAutoMovieFitRigidMeshTransform.IResult {
  const moved: Map<number, AutoMovieVector3Tuple> = shifts(name);
  const reference: number[] = [];
  const target: number[] = [];
  for (const v of vertices) {
    const p: AutoMovieVector3Tuple = place(v);
    const q: AutoMovieVector3Tuple = plus(p, moved.get(v) ?? [0, 0, 0]);
    reference.push(...p);
    target.push(...q);
    if (centre === undefined) continue;
    reference.push(...minus(plus(centre, centre), p));
    target.push(...minus(plus(centre, centre), q));
  }
  return AutoMovieGeometryMath.prepareFitRigidMeshTransform(
    reference,
    Array.from({ length: reference.length / 3 }, (_, i): number => i),
  )(target);
}

function apply(
  motion: IAutoMovieFitRigidMeshTransform.IResult,
  p: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  const { rotation: q, referenceCenter: a, targetCenter: b } = motion;
  return plus(
    humanSkeletonMathRotate([q.x, q.y, q.z, q.w], minus(p, [a.x, a.y, a.z])),
    [b.x, b.y, b.z],
  );
}

function residual(
  name: string,
  vertices: readonly number[],
  carry: (p: AutoMovieVector3Tuple) => AutoMovieVector3Tuple,
): number {
  const moved: Map<number, AutoMovieVector3Tuple> = shifts(name);
  let sum: number = 0;
  for (const v of vertices) {
    const p: AutoMovieVector3Tuple = place(v);
    sum += Math.hypot(...minus(plus(p, moved.get(v) ?? [0, 0, 0]), carry(p))) ** 2;
  }
  return round(1000 * Math.sqrt(sum / vertices.length));
}

function shifts(name: string): Map<number, AutoMovieVector3Tuple> {
  const target: IHumanFaceUnits["targets"][number] | undefined =
    UNITS.targets.find((one): boolean => one.name === name);
  if (target === undefined) throw new Error(`HM08 has no target ${name}.`);
  return new Map(Array.from(target.indices, (v, i): [number, AutoMovieVector3Tuple] =>
    [v, [target.deltas[3 * i]!, target.deltas[3 * i + 1]!, target.deltas[3 * i + 2]!]]));
}

function landmark(name: string): AutoMovieVector3Tuple {
  const point: readonly number[] | undefined = UNITS.landmarks.get(name);
  if (point === undefined) throw new Error(`HM08 has no landmark ${name}.`);
  return [point[0]!, point[1]!, point[2]!];
}

function place(v: number): AutoMovieVector3Tuple {
  return [UNITS.positions[3 * v]!, UNITS.positions[3 * v + 1]!, UNITS.positions[3 * v + 2]!];
}

function plus(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function minus(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function mean(points: readonly AutoMovieVector3Tuple[]): AutoMovieVector3Tuple {
  const sum: AutoMovieVector3Tuple = points.reduce(plus, [0, 0, 0]);
  return [sum[0] / points.length, sum[1] / points.length, sum[2] / points.length];
}

function millimetres(v: AutoMovieVector3Tuple): number[] {
  return v.map((value): number => round(1000 * value));
}

function round(value: number): number {
  return Math.round(1e3 * value) / 1e3;
}

/**
 * Breadth of one lower central incisor, metres (Wheeler). The pair meets on the
 * median plane, so this is also the pair's half breadth.
 */
const CENTRAL: number = HUMAN_MOUTH_PRIOR_LOWER[0]!.width / 1000;

/**
 * ESTIMATE: least share of a lid's largest weight at its margin. HM08 marks no
 * margin. The bound must keep the vertices that turn with the lid and drop the
 * skin that blends into the face. From 0.5 to 0.75 the blink's flexion changes
 * by 1.7 degrees, and the residual is least at 0.75.
 */
const MARGIN: number = 0.75;

main();
