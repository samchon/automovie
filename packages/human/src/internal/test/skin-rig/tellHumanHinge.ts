/**
 * Print how far the skin beside a hinge of a stored skin stands off its two bones in the standing pose, against the bound skin,
 * with the shapes that the hinge has.
 *
 * Run
 * `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/source.ts src/internal/test/skin-rig/tellHumanHinge.ts <digest> [person] [hinge] [end]`
 * from packages/human. The digest names an archive under `node_modules/.cache/automovie/archive/skin`. The hinge is
 * `leftLowerArm` and its lower bone ends at `leftHand` without the last two words. No picture is drawn.
 */
import { AutoMovieGeometryMath, AutoMovieGeometrySkinning, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieHumanPreparedSkin, IAutoMovieHumanSkinInstance, IAutoMovieResolvedBone, IAutoMovieVector3 } from "@automovie/interface";
import { readFileSync } from "node:fs";

import { HUMAN_CAPTURE_STANCES } from "../../../executable/capture/HUMAN_CAPTURE_STANCES";
import { prepareHumanCaptureStance } from "../../../executable/capture/prepareHumanCaptureStance";
import { prepareHumanCaptureStand } from "../../../executable/capture/prepareHumanCaptureStand";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { HUMAN_SKIN_ARCHIVE_LIMIT } from "../../skin-rig/archive/HUMAN_SKIN_ARCHIVE_LIMIT";
import { decodeHumanSkin } from "../../skin-rig/archive/decodeHumanSkin";
import { smoothSkinNormals } from "../../skin-rig/smoothSkinNormals";
import { HUMAN_TEST_PEOPLE } from "../people/HUMAN_TEST_PEOPLE";

/** Height of a row and the reach over and under the hinge, millimetres. */
const [ROW, REACH]: readonly [number, number] = [10, 120];

function main([digest, person = "averageMan", hinge = "leftLowerArm", end = "leftHand"]: readonly string[]): void {
  const bytes: Buffer = readFileSync(`node_modules/.cache/automovie/archive/skin/${digest}`);
  const { __metadata__: { identity } } = JSON.parse(bytes.toString("utf8", 8, 8 + Number(bytes.readBigUInt64LE(0)))) as { __metadata__: { identity: string } };
  const skin: IAutoMovieHumanPreparedSkin = decodeHumanSkin(bytes, identity, HUMAN_SKIN_ARCHIVE_LIMIT);
  const { positions: bound, normals, targets = [], skin: binding } = skin.bodyMesh;
  const parentOf: ReadonlyMap<string, string | null> = new Map(skin.restBones.map(({ bone, parent }) => [bone, parent ?? null]));
  const upper: string = parentOf.get(hinge)!;
  const stand = prepareHumanCaptureStand(humanBodyAnatomyResolve(HUMAN_TEST_PEOPLE[person as keyof typeof HUMAN_TEST_PEOPLE].params), skin.restBones);
  const values = prepareHumanCaptureStance(skin.model.rig!, stand)(HUMAN_CAPTURE_STANCES.standing);
  console.log(`${hinge} stands at ${values.filter(({ coordinate }) => coordinate.of === hinge).map(({ coordinate, value }) => `${coordinate.axis} ${value.toFixed(2)}`).join(", ")}`);
  for (const { name, positions, weight } of targets.filter((one) => one.name.startsWith(`${hinge}_`))) {
    let most: number = 0;
    for (let i: number = 0; i < positions.length; i += 3) most = Math.max(most, AutoMovieGeometryMath.hypot(positions[i]!, positions[i + 1]!, positions[i + 2]!));
    console.log(`  ${name}: ${positions.length / 3} points, at most ${(1000 * most).toFixed(2)}; ${
      weight?.factors.map(({ coordinate, curve: { points } }) => `${JSON.stringify(coordinate)} ${points.map(({ source, output }) => `${source.toFixed(1)}:${output.toFixed(2)}`).join(" ")}`).join(" x ") ?? "by its own channel"}`);
  }

  const instance: IAutoMovieHumanSkinInstance = skin.instantiate();
  const answer = instance.applyPose({ root: null, values });
  if (!answer.success) throw new Error(JSON.stringify(answer.errors));
  const [posed, bones]: [Float64Array, readonly IAutoMovieResolvedBone[]] = [instance.positions(), instance.resolvedBones()];
  const { joints, boneIndices, weights, influences = 4 } = binding!;
  /** Whether a joint belongs to this limb: the hinge, what hangs on it and the bone over it with its helpers. */
  const own: readonly boolean[] = joints.map((joint) => {
    for (let one: string | null | undefined = joint; one; one = parentOf.get(one)) if (one === upper) return true;
    return joint.startsWith(upper);
  });
  const [before, after] = [skin.restBones, bones].map((all) => [upper, hinge, end].map((name) => all.find(({ bone }) => bone === name)!.worldPosition));
  const level: number = after![1]!.y;
  type IRow = { readonly front: number[]; readonly back: number[]; readonly outline: number[]; readonly vertices: number[] };
  const rows: Map<number, IRow> = new Map();
  for (let v: number = 0; v < bound.length / 3; ++v) {
    let share: number = 0;
    for (let k: number = influences * v; k < influences * (v + 1); ++k) if (own[boneIndices[k]!]) share += weights[k]!;
    const point: IAutoMovieVector3 = pointOf(posed, v);
    const down: number = 1000 * (level - point.y);
    if (share < 0.9 || Math.abs(down) > REACH) continue;
    const ahead: number = normals![3 * v]!;
    if (Math.abs(ahead) < 0.7) continue;
    const row: IRow = rows.get(Math.round(down / ROW)) ?? { front: [], back: [], outline: [], vertices: [] };
    row.vertices.push(v);
    rows.set(Math.round(down / ROW), row);
    const change: number = 1000 * (offOf(point, after!) - offOf(pointOf(bound, v), before!));
    (ahead > 0 ? row.front : row.back).push(change);
    row.outline.push(1000 * (point.x - after![1]!.x));
  }
  const listed: Int32Array = Int32Array.from([...rows.values()].flatMap(({ vertices }) => vertices));
  const places: ReadonlyMap<number, number> = new Map(Array.from(listed, (v, k) => [v, k]));
  const drawn: Float64Array = drawNormals(skin, bones, instance.morphWeights(), listed);
  const real: ArrayLike<number> = smoothSkinNormals(Array.from(posed), skin.bodyMesh.indices!);
  /** Mean way up of the drawn normals and of those of the posed skin, and the greatest angle between both, on one side. */
  const leanOf = (vertices: readonly number[], ahead: 1 | -1): string => {
    const [ups, truths, apart]: [number[], number[], number[]] = [[], [], []];
    for (const v of vertices) {
      if (Math.sign(normals![3 * v]!) !== ahead) continue;
      const [seen, own]: IAutoMovieVector3[] = [pointOf(drawn, places.get(v)!), pointOf(real, v)];
      for (const [list, { x, y, z }] of [[ups, seen!], [truths, own!]] as const) list.push(AutoMovieGeometryMath.atan2(y, AutoMovieGeometryMath.hypot(x, z)) * DEGREES);
      apart.push(AutoMovieGeometryMath.acos(Math.min(1, AutoMovieGeometryVector3.dot(seen!, own!))) * DEGREES);
    }
    return ups.length ? `${mean(ups).toFixed(1)} for ${mean(truths).toFixed(1)}, ${Math.max(...apart).toFixed(1)} apart` : "-";
  };
  console.log("way under the hinge: change of the distance to the nearer bone from the bound skin, least, mean and most in front | behind | foremost and hindmost skin | drawn normals up, for those of the posed skin, in front | behind");
  const told = (list: readonly number[]): string => (list.length ? [Math.min(...list), mean(list), Math.max(...list)].map((one) => one.toFixed(1)).join(" ") : "-");
  for (const [row, { front, back, outline, vertices }] of [...rows].sort(([a], [b]) => a - b))
    console.log(`${row * ROW}: ${told(front)} | ${told(back)} | ${Math.max(...outline).toFixed(1)} ${Math.min(...outline).toFixed(1)} | ${leanOf(vertices, 1)} | ${leanOf(vertices, -1)}`);
  instance.dispose();
}

const mean = (list: readonly number[]): number => list.reduce((sum, one) => sum + one, 0) / list.length;

/**
 * Normals as a draw finds them: the normal at rest with what the shapes add, carried by the derivative of the blend at the place at rest.
 * That derivative is read from two points beside each vertex, with the weights that their slopes give there.
 */
function drawNormals(
  { bodyMesh: mesh, restBones }: IAutoMovieHumanPreparedSkin, bones: readonly IAutoMovieResolvedBone[], shapes: readonly number[], vertices: Int32Array,
): Float64Array {
  const { positions, normals, targets = [], skin } = mesh;
  const added: Float64Array = Float64Array.from(normals!);
  targets.forEach(({ indices, normals: more }, i) => {
    const share: number = shapes[i]!;
    if (!share || !more) return;
    for (let k: number = 0; k < more.length / 3; ++k) for (let d: number = 0; d < 3; ++d) added[3 * (indices?.[k] ?? k) + d]! += share * more[3 * k + d]!;
  });
  const { ranges, joints, write } = AutoMovieGeometrySkinning.prepareSkinSlopes(mesh)!;
  const slopes: Float32Array = new Float32Array(4 * joints.length);
  write(positions, slopes);
  const own: number = skin!.influences ?? 4;
  const wide: number = own + Math.max(...Array.from(vertices, (v) => ranges[2 * v + 1]!));
  const [places, boneIndices, weights]: [number[], number[], number[]] = [[], [], []];
  for (const v of vertices) {
    const up: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(pointOf(added, v));
    const across: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.cross(Math.abs(up.y) < 0.9 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 }, up));
    for (const way of [{ x: 0, y: 0, z: 0 }, across, AutoMovieGeometryVector3.cross(up, across)]) {
      const { x, y, z }: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(pointOf(positions, v), way, BESIDE);
      places.push(x, y, z);
      for (let k: number = 0; k < own; ++k) {
        boneIndices.push(skin!.boneIndices[own * v + k]!);
        weights.push(skin!.weights[own * v + k]!);
      }
      for (let k: number = 0; k < wide - own; ++k) {
        const at: number = 4 * (ranges[2 * v]! + k);
        const held: boolean = k < ranges[2 * v + 1]!;
        boneIndices.push(held ? slopes[at + 3]! : 0);
        weights.push(held ? BESIDE * AutoMovieGeometryVector3.dot(pointOf(slopes.subarray(at), 0), way) : 0);
      }
    }
  }
  const beside: Float64Array = AutoMovieGeometrySkinning.prepareSkinMeshInto({
    positions: places, normals: null, uvs: null, indices: null, skin: { method: skin!.method, joints: skin!.joints, influences: wide, boneIndices, weights },
  }, restBones)(bones, new Float64Array(places.length));
  return Float64Array.from(Array.from(vertices, (_, k) => {
    const [at, a, b]: IAutoMovieVector3[] = [0, 1, 2].map((i) => pointOf(beside, 3 * k + i));
    const { x, y, z }: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.cross(AutoMovieGeometryVector3.subtract(a!, at!), AutoMovieGeometryVector3.subtract(b!, at!)));
    return [x, y, z];
  }).flat());
}

/** Way beside a vertex at which the derivative of the blend is read, metres. */
const BESIDE: number = 1e-4;
const DEGREES: number = 180 / Math.PI;

const pointOf = (list: ArrayLike<number>, v: number): IAutoMovieVector3 => ({ x: list[3 * v]!, y: list[3 * v + 1]!, z: list[3 * v + 2]! });

/** Way from a point to the nearer one of two bones in a row. */
function offOf(point: IAutoMovieVector3, joints: readonly IAutoMovieVector3[]): number {
  return Math.min(...joints.slice(1).map((to, i) => {
    const from: IAutoMovieVector3 = joints[i]!;
    const along: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(to, from);
    const share: number = Math.min(1, Math.max(0, AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.subtract(point, from), along) / AutoMovieGeometryVector3.dot(along, along)));
    return AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.subtract(point, AutoMovieGeometryVector3.addScaled(from, along, share)));
  }));
}

main(process.argv.slice(2));
