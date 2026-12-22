/**
 * Generate the tongue's rig from MakeHuman's HM08 tongue bones, weights and
 * face pose units.
 *
 * Run
 * `pnpm exec ttsx --no-plugins --noCheck src/executable/convertHumanTongueRig.ts --write`
 * from packages/human. Without `--write` it only reports the table. The inputs
 * stay in memory and their pins must match before writing. No program code of
 * MakeHuman or MPFB2 was copied.
 *
 * @reference MakeHuman a8bc2d54ff, `data/rigs/default.mhskel` and
 *   `data/poseunits/face-poseunits.bvh`, CC0 by `LICENSE.md` section C and the
 *   files' own licence fields. The bones' ends and the tongue units are taken.
 * @reference MPFB2 d9648f3257, `data/3dobjs/base.obj`, `data/targets` and
 *   `data/rigs/standard/weights.default.json`, CC0. The tongue's surface and
 *   weights are taken (`fetchHumanHm08Bodies`).
 */
import type {
  AutoMovieQuaternionTuple,
  AutoMovieSkinHelperBone,
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
  IAutoMovieHumanTonguePose,
  IAutoMovieVector3,
} from "@automovie/interface";
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";

import { prepareHumanSkinContours } from "../internal/garment-wearer/prepareHumanSkinContours";
import { humanSkeletonMathFromAxisAngle } from "../internal/kinematics/skeleton-math/humanSkeletonMathFromAxisAngle";
import { humanSkeletonMathMultiply } from "../internal/kinematics/skeleton-math/humanSkeletonMathMultiply";
import { humanSkeletonMathRotate } from "../internal/kinematics/skeleton-math/humanSkeletonMathRotate";
import type { IHumanTongueLaw } from "../internal/skin-rig/IHumanTongueLaw";
import type { IHumanHm08Body } from "./IHumanHm08Body";
import { fetchHumanHm08Bodies } from "./fetchHumanHm08Bodies";

const UNITS_URL: string =
  "https://raw.githubusercontent.com/makehumancommunity/makehuman/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data/poseunits/face-poseunits.bvh";
const UNITS_SHA256: string =
  "42a8e69692e30010371ee6993a6e5d3b468d35065559ec0953c936e31b8d903f";

/** A helper, the bones it stands for and the vertices round its place. */
interface IBone {
  readonly helper: AutoMovieSkinHelperBone;
  readonly parent: AutoMovieSkinJoint;
  /** Bones that turn it, from the parent outward. Each turns about its own head. */
  readonly turns: readonly { readonly bone: string; readonly head: readonly number[] }[];
  /** Bones whose weights it takes. */
  readonly weights: readonly string[];
  /** Vertices whose mean is its place: the head of a chain bone, the end of a margin. */
  readonly place: readonly number[];
}

const ring = (first: number, last: number): number[] =>
  Array.from({ length: last - first + 1 }, (_, i): number => first + i);
const HEADS = {
  floor: [991],
  root: ring(14582, 14589),
  body: ring(14574, 14581),
  blade: ring(14558, 14565),
  tip: [...ring(14550, 14557), ...ring(14558, 14565)],
} as const;

/** `tongue05` turns only a side of the root, which has no helper of its own. */
const BONES: readonly IBone[] = [
  { helper: "tongueRoot", parent: "jaw", place: HEADS.root,
    turns: [{ bone: "tongue00", head: HEADS.floor }, { bone: "tongue01", head: HEADS.root }],
    weights: ["tongue00", "tongue01", "tongue05.L", "tongue05.R"] },
  { helper: "tongueBody", parent: "tongueRoot", place: HEADS.body,
    turns: [{ bone: "tongue02", head: HEADS.body }], weights: ["tongue02"] },
  { helper: "leftTongueBodyMargin", parent: "tongueBody", place: [13527],
    turns: [{ bone: "tongue06.L", head: HEADS.blade }], weights: ["tongue06.L"] },
  { helper: "rightTongueBodyMargin", parent: "tongueBody", place: [13427],
    turns: [{ bone: "tongue06.R", head: HEADS.blade }], weights: ["tongue06.R"] },
  { helper: "tongueBlade", parent: "tongueBody", place: HEADS.blade,
    turns: [{ bone: "tongue03", head: HEADS.blade }], weights: ["tongue03"] },
  { helper: "leftTongueBladeMargin", parent: "tongueBlade", place: [13564],
    turns: [{ bone: "tongue07.L", head: HEADS.tip }], weights: ["tongue07.L"] },
  { helper: "rightTongueBladeMargin", parent: "tongueBlade", place: [13464],
    turns: [{ bone: "tongue07.R", head: HEADS.tip }], weights: ["tongue07.R"] },
  { helper: "tongueTip", parent: "tongueBlade", place: HEADS.tip,
    turns: [{ bone: "tongue04", head: HEADS.tip }], weights: ["tongue04"] },
];

/** The last frames of the file, by the order of `face-poseunits.json`. */
const FRAMES: readonly (readonly [keyof IAutoMovieHumanTonguePose, 1 | -1] | null)[] = [
  ["protrusion", 1], // TongueOut
  null, // TongueUshape answers no field.
  ["height", 1], // TongueUp
  ["height", -1], // TongueDown
  ["lateral", 1], // TongueLeft
  ["lateral", -1], // TongueRight
  ["curl", 1], // TonguePointUp
  ["curl", -1], // TonguePointDown
];

const STATIONS: number = 10;
const PHASES: number = 8;

type IPart = Pick<IHumanTongueLaw, "length" | "joints" | "weights" | "motions">;

async function main(): Promise<void> {
  const units: ReadonlyMap<string, number[]>[] = await readUnits();
  const parts: IPart[] = (await fetchHumanHm08Bodies()).map((body) => measure(body, units));
  const [woman, man] = parts as [IPart, IPart];
  const mean = (a: number, b: number, digits: number): number => {
    const scale: number = 10 ** digits;
    return Math.round((scale * (a + b)) / 2) / scale + 0;
  };
  const means = (a: readonly number[], b: readonly number[], digits: number): string =>
    `[${a.map((value, i) => mean(value, b[i]!, digits)).join(", ")}]`;
  const lines: string[] = [
    'import type { IHumanTongueLaw } from "./IHumanTongueLaw";',
    "",
    "/**",
    " * The tongue's joints, weights and pose units. Generated by",
    " * `convertHumanTongueRig` from the tongue of MakeHuman's average young woman",
    " * and man.",
    " *",
    " * @reference MakeHuman a8bc2d54ff, `default.mhskel` and `face-poseunits.bvh`, CC0.",
    " * @reference MPFB2 d9648f3257, `base.obj` and `weights.default.json`, CC0.",
    " */",
    'export const HUMAN_TONGUE_HM08: Pick<IHumanTongueLaw, "length" | "joints" | "weights" | "motions"> = {',
    `  length: ${mean(woman.length, man.length, 2)},`,
    "  joints: [",
    ...woman.joints.map((joint, i): string => {
      const other = man.joints[i]!;
      return `    { helper: "${joint.helper}", parent: "${joint.parent}", basis: "${joint.basis}", station: ${mean(joint.station, other.station, 4)}, lateral: ${mean(joint.lateral, other.lateral, 4)}, vertical: ${mean(joint.vertical, other.vertical, 4)} },`;
    }),
    "  ],",
    "  weights: [",
    ...woman.weights.map((row, i): string => {
      const other = man.weights[i]!;
      return `    { joint: "${row.joint}", left: ${row.left}, mean: ${mean(row.mean, other.mean, 5)}, station: ${means(row.station, other.station, 4)}, phase: ${means(row.phase, other.phase, 4)} },`;
    }),
    "  ],",
    "  motions: [",
    ...woman.motions.map((row, i): string =>
      `    { field: "${row.field}", direction: ${row.direction}, helper: "${row.helper}", values: ${means(row.values, man.motions[i]!.values, 2)} },`),
    "  ],",
    "};",
    "",
  ];
  console.log(lines.join("\n"));
  if (process.argv.includes("--write"))
    writeFileSync("src/internal/skin-rig/HUMAN_TONGUE_HM08.ts", lines.join("\n"));
}

/** Read each tongue bone's X, Y and Z angles in the last frames, degrees. */
async function readUnits(): Promise<ReadonlyMap<string, number[]>[]> {
  const response: Response = await fetch(UNITS_URL);
  if (!response.ok) throw new Error(`The pose units returned ${response.status}.`);
  const bytes: Buffer = Buffer.from(await response.arrayBuffer());
  const digest: string = createHash("sha256").update(bytes).digest("hex");
  if (digest !== UNITS_SHA256) throw new Error(`Unexpected bytes of the pose units: ${digest}.`);
  const names: string[] = [];
  const rows: number[][] = [];
  for (const line of bytes.toString("utf8").split(/\r?\n/u)) {
    const cells: string[] = line.trim().split(/\s+/u);
    if (cells[0] === "ROOT" || cells[0] === "JOINT") names.push(cells[1]!);
    else if (cells.length === 3 * names.length + 3) rows.push(cells.map(Number));
  }
  // The root has three more channels, its place, before its angles.
  return rows.slice(-FRAMES.length).map((row) => new Map(
    names.map((name, i): [string, number[]] => [name, row.slice(3 * i + 3, 3 * i + 6)]),
  ));
}

/** Give a tenth between two rings of vertices, which holds none, the line between its neighbours. */
function fill(station: readonly number[]): number[] {
  return station.map((value, i): number => {
    if (!Number.isNaN(value)) return value;
    let [low, high]: [number, number] = [i, i];
    while (Number.isNaN(station[low]!)) --low;
    while (Number.isNaN(station[high]!)) ++high;
    return station[low]! + ((station[high]! - station[low]!) * (i - low)) / (high - low);
  });
}

function measure(
  { positions, tongue, weights }: IHumanHm08Body,
  units: readonly ReadonlyMap<string, number[]>[],
): IPart {
  const at = (vertex: number): AutoMovieVector3Tuple =>
    [1000 * positions[3 * vertex]!, 1000 * positions[3 * vertex + 1]!, 1000 * positions[3 * vertex + 2]!];
  const centre = (vertices: readonly number[]): AutoMovieVector3Tuple => {
    const sum: AutoMovieVector3Tuple = [0, 0, 0];
    for (const vertex of vertices)
      at(vertex).forEach((value, axis) => { sum[axis]! += value / vertices.length; });
    return sum;
  };
  const vertices: number[] = [...new Set(tongue)];
  const places: AutoMovieVector3Tuple[] = vertices.map(at);
  const tip: AutoMovieVector3Tuple = places.reduce((best, one) => (one[0] > best[0] ? one : best));
  const back: number = Math.min(...places.map(([x]) => x));
  const length: number = tip[0] - back;

  // A section reads as in the resting tongue's law: its extremes at one place.
  const cut = prepareHumanSkinContours({ positions, indices: tongue, joints: {} });
  const section = (x: number): { bottom: number; top: number; half: number } => {
    const inside: number = Math.max(back + 0.002 * length, Math.min(tip[0] - 0.002 * length, x));
    const points: IAutoMovieVector3[] = cut({ x: inside / 1000, y: 0, z: 0 }, { x: 1, y: 0, z: 0 })
      .flatMap((contour) => [...contour.points]);
    return {
      bottom: 1000 * Math.min(...points.map(({ y }) => y)),
      top: 1000 * Math.max(...points.map(({ y }) => y)),
      half: 1000 * Math.max(...points.map(({ z }) => Math.abs(z))),
    };
  };

  const joints: IHumanTongueLaw.IJoint[] = BONES
    .filter(({ helper }) => !helper.startsWith("right"))
    .map(({ helper, parent, place }): IHumanTongueLaw.IJoint => {
      const [x, y, z] = centre(place);
      const station: number = (tip[0] - x) / length;
      if (!helper.startsWith("left"))
        return { helper, parent, basis: "tip", station, lateral: 0, vertical: (y - tip[1]) / length };
      const { bottom, top, half } = section(x);
      return { helper, parent, basis: "section", station, lateral: z / half, vertical: (y - bottom) / (top - bottom) };
    });
  return { length, joints, weights: measureWeights(), motions: measureMotions() };

  /** Mean each helper's weights by tenth of length and eighth of phase, both sides as one. */
  function measureWeights(): IHumanTongueLaw.IWeight[] {
    const bins: { station: number; phase: number }[] = places.map(([x, y, z]) => {
      const { bottom, top, half } = section(x);
      const angle: number = Math.atan2((2 * (y - bottom)) / (top - bottom) - 1, z / half);
      return {
        station: Math.min(STATIONS - 1, Math.floor((STATIONS * (tip[0] - x)) / length)),
        phase: (Math.round((PHASES * angle) / (2 * Math.PI)) + PHASES) % PHASES,
      };
    });
    const total: Map<number, number> = new Map(vertices.map((vertex) => [vertex, 0]));
    for (const { weights: names } of BONES)
      for (const name of names)
        for (const [vertex, weight] of weights[name] ?? [])
          if (total.has(vertex)) total.set(vertex, total.get(vertex)! + weight);
    // What no tongue bone holds stays on the jaw.
    const held: Map<string, Map<number, number>> = new Map([["jaw", new Map(
      [...total].map(([vertex, sum]) => [vertex, Math.max(0, 1 - sum)]),
    )]]);
    for (const { helper, weights: names } of BONES) {
      const own: Map<number, number> = new Map();
      for (const name of names)
        for (const [vertex, weight] of weights[name] ?? [])
          if (total.has(vertex))
            own.set(vertex, (own.get(vertex) ?? 0) + weight / Math.max(1, total.get(vertex)!));
      held.set(helper, own);
    }
    const read = (rows: ReadonlyMap<number, number>, mirrored: boolean, keep: (i: number) => boolean): number => {
      let [sum, count] = [0, 0];
      vertices.forEach((vertex, i) => {
        if (!keep(mirrored ? -1 - i : i)) return;
        sum += rows.get(vertex) ?? 0;
        ++count;
      });
      return count ? sum / count : NaN;
    };
    const rows: IHumanTongueLaw.IWeight[] = [];
    for (const [joint, own] of held) {
      if (joint.startsWith("right")) continue;
      const left: boolean = joint.startsWith("left");
      const other: ReadonlyMap<number, number> = held.get(joint.replace(/^left/u, "right"))!;
      const both = (keep: (bin: { station: number; phase: number }, mirrored: boolean) => boolean): number => {
        const sides: number[] = [false, true].map((mirrored) =>
          read(mirrored ? other : own, mirrored, (i) => keep(bins[i < 0 ? -1 - i : i]!, mirrored)));
        return (sides[0]! + sides[1]!) / 2;
      };
      rows.push({
        joint: joint as AutoMovieSkinJoint, left,
        mean: both(() => true),
        station: fill(Array.from({ length: STATIONS }, (_, s) => both((bin) => bin.station === s))),
        phase: Array.from({ length: PHASES }, (_, p) =>
          both((bin, mirrored) => (mirrored ? (PHASES + PHASES / 2 - bin.phase) % PHASES : bin.phase) === p)),
      });
    }
    return rows.filter((row) => row.mean > 0);
  }

  /** Express each unit as clinical angles about a helper's axes and a slide in its parent's. */
  function measureMotions(): IHumanTongueLaw.IMotion[] {
    // The file counts to the person's left, backward and up, turning X, Y, Z outward in.
    const axes: readonly AutoMovieVector3Tuple[] = [[0, 0, -1], [-1, 0, 0], [0, 1, 0]];
    const rows: IHumanTongueLaw.IMotion[] = [];
    FRAMES.forEach((frame, i) => {
      if (!frame) return;
      for (const { helper, turns, place } of BONES) {
        if (helper.startsWith("right")) continue;
        const rest: AutoMovieVector3Tuple = centre(place);
        let turn: AutoMovieQuaternionTuple = [0, 0, 0, 1];
        let moved: AutoMovieVector3Tuple = rest;
        for (const { bone, head } of [...turns].reverse()) {
          const angles: readonly number[] = units[i]!.get(bone)!;
          const own: AutoMovieQuaternionTuple = axes.reduce<AutoMovieQuaternionTuple>(
            (sum, axis, k) => humanSkeletonMathMultiply(sum, humanSkeletonMathFromAxisAngle(axis, angles[k]!)),
            [0, 0, 0, 1],
          );
          const pivot: AutoMovieVector3Tuple = centre(head);
          const arm: AutoMovieVector3Tuple = humanSkeletonMathRotate(own, [
            moved[0] - pivot[0], moved[1] - pivot[1], moved[2] - pivot[2],
          ]);
          moved = [pivot[0] + arm[0], pivot[1] + arm[1], pivot[2] + arm[2]];
          turn = humanSkeletonMathMultiply(own, turn);
        }
        // Rz(-flexion) Ry(abduction) Rx(twist), read off the turned axes.
        const x: AutoMovieVector3Tuple = humanSkeletonMathRotate(turn, [1, 0, 0]);
        const y: AutoMovieVector3Tuple = humanSkeletonMathRotate(turn, [0, 1, 0]);
        const z: AutoMovieVector3Tuple = humanSkeletonMathRotate(turn, [0, 0, 1]);
        const degrees: number = 180 / Math.PI;
        const values: IHumanTongueLaw.IMotion["values"] = [
          -Math.atan2(x[1], x[0]) * degrees,
          Math.asin(Math.max(-1, Math.min(1, -x[2]))) * degrees,
          Math.atan2(y[2], z[2]) * degrees,
          moved[0] - rest[0], moved[1] - rest[1], moved[2] - rest[2],
        ];
        if (values.some((value) => Math.abs(value) >= 0.01))
          rows.push({ field: frame[0], direction: frame[1], helper, values });
      }
    });
    return rows;
  }
}

void main();
