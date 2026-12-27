/**
 * Print the outlines of the left arm of a stored skin in the standing pose of the captures, height by height. A name of
 * `HUMAN_TEST_PEOPLE` after the digest tells whose measures hang the arms, averageWoman without one.
 *
 * Run
 * `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/source.ts src/internal/test/skin-rig/tellHumanArmOutline.ts <digest>`
 * from packages/human. The digest names an archive under `node_modules/.cache/automovie/archive/skin`. No picture is drawn.
 *
 * A line stands out from the straight one between the elbow and the wrist. Its turn is that against the row before it, in
 * degrees, so a corner in an outline is a row whose turn is far from those of its neighbours.
 */
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieHumanPreparedSkin, IAutoMovieHumanSkinInstance } from "@automovie/interface";
import * as THREE from "three";

import { HUMAN_CAPTURE_STANCES } from "../../../executable/capture/HUMAN_CAPTURE_STANCES";
import type { HumanCaptureStance } from "../../../executable/capture/HumanCaptureStance";
import type { IHumanCaptureStand } from "../../../executable/capture/IHumanCaptureStand";
import { prepareHumanCaptureStance } from "../../../executable/capture/prepareHumanCaptureStance";
import { prepareHumanCaptureStand } from "../../../executable/capture/prepareHumanCaptureStand";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanInspectionAngle } from "./humanInspectionAngle";
import { readHumanInspectionSkin } from "./readHumanInspectionSkin";
import { HUMAN_TEST_PEOPLE } from "../people/HUMAN_TEST_PEOPLE";

/** Way between two rows and the reach above the elbow and below the wrist, in millimetres. */
const STEP: number = 5;
const REACH: number = 90;
/** The stance itself, and what of it is taken back to tell the shape of the wrist from its bend. */
const CHANGES: Readonly<Record<string, HumanCaptureStance>> = {
  standing: {}, "hand straight": { Hand: [0, null] }, "thumb as bound": { ThumbMetacarpal: [0, 0], ThumbProximal: [0], ThumbDistal: [0] },
  "hand straight, thumb as bound": { Hand: [0, null], ThumbMetacarpal: [0, 0], ThumbProximal: [0], ThumbDistal: [0] },
};

function main([digest, person = "averageWoman"]: readonly string[]): void {
  const skin: IAutoMovieHumanPreparedSkin = readHumanInspectionSkin(digest!);
  const { skin: binding } = skin.bodyMesh;
  const indices: ArrayLike<number> = skin.bodyMesh.indices!;
  const { joints, boneIndices, weights, influences = 4 } = binding!;
  const own: ReadonlySet<number> = new Set(joints.flatMap((name, i) => (/^left(UpperArm|LowerArm|Hand|Thumb|Index|Middle|Ring|Little)/u.test(name) ? [i] : [])));
  const armed: boolean[] = Array.from({ length: weights.length / influences }, (_, i) => {
    let share: number = 0;
    for (let k: number = influences * i; k < influences * (i + 1); ++k) if (own.has(boneIndices[k]!)) share += weights[k]!;
    return share > 0.5;
  });
  const instance: IAutoMovieHumanSkinInstance = skin.instantiate();
  console.log(skin.revision);
  const relaxed: IHumanCaptureStand = prepareHumanCaptureStand(humanBodyAnatomyResolve(HUMAN_TEST_PEOPLE[person as keyof typeof HUMAN_TEST_PEOPLE].params), skin.restBones);
  for (const [title, change] of Object.entries(CHANGES)) {
    const answer = instance.applyPose({ root: null, values: prepareHumanCaptureStance(skin.model.rig!, relaxed)({ ...HUMAN_CAPTURE_STANCES.standing, ...change }) });
    if (!answer.success) throw new Error(JSON.stringify(answer.errors));
    console.log(title);
    tellArm(instance, armed, indices, title === "standing" ? REACH : -Infinity);
  }
  // The same arm farther from the body tells what the body does to it.
  for (const farther of [0, 2, 4, 8]) {
    console.log(`arms hang by ${(relaxed.UpperArm + farther).toFixed(1)} degrees`);
    tellEdges(skin, instance, armed, { ...relaxed, UpperArm: relaxed.UpperArm + farther });
  }
  tellFoot(instance.positions(), indices);
  instance.dispose();
}

/** The sharpest edges near the elbow and the wrist of the standing pose, with the same edges of the bound skin. */
function tellEdges({ bodyMesh, model, restBones }: IAutoMovieHumanPreparedSkin, instance: IAutoMovieHumanSkinInstance, armed: readonly boolean[], stand: IHumanCaptureStand): void {
  const { positions: rest, skin: binding } = bodyMesh;
  const indices: ArrayLike<number> = bodyMesh.indices!;
  const { joints, boneIndices, weights, influences = 4 } = binding!;
  const answer = instance.applyPose({ root: null, values: prepareHumanCaptureStance(model.rig!, stand)(HUMAN_CAPTURE_STANCES.standing) });
  if (!answer.success) throw new Error(JSON.stringify(answer.errors));
  const posed: Float64Array = instance.positions();
  const point = (from: ArrayLike<number>, i: number): THREE.Vector3 => new THREE.Vector3(from[3 * i], from[3 * i + 1], from[3 * i + 2]).multiplyScalar(1000);
  const boundOf = (i: number): string => Array.from({ length: influences }, (_, k) => influences * i + k).filter((k) => weights[k]! > 0.02)
    .map((k) => `${joints[boneIndices[k]!]!.slice(4)} ${weights[k]!.toFixed(2)}`).join("+");
  const angleOf = (from: ArrayLike<number>, a: number, b: number, c: number, d: number): number => {
    const [p, q, r, s]: THREE.Vector3[] = [a, b, c, d].map((i) => point(from, i));
    const way: THREE.Vector3 = q!.clone().sub(p!);
    return humanInspectionAngle(way.clone().cross(r!.clone().sub(p!)), s!.clone().sub(p!).cross(way)) * 180 / Math.PI;
  };
  const third: Map<string, number> = new Map();
  const edges: [number, number, number, number][] = [];
  for (let i: number = 0; i < indices.length; ++i) {
    const [a, b, c]: number[] = [0, 1, 2].map((k) => indices[i - i % 3 + (i + k) % 3]!);
    if (![a, b, c].every((id) => armed[id!])) continue;
    third.set(`${a} ${b}`, c!);
    const other: number | undefined = third.get(`${b} ${a}`);
    if (other !== undefined) edges.push([a!, b!, c!, other]);
  }
  // How far each joint of the skin turns from the bound pose, in the frame of the bone before it: about its length and about the ways across.
  const bones = new Map(instance.resolvedBones().map((bone) => [bone.bone as string, bone]));
  const bound = new Map(restBones.map((bone) => [bone.bone as string, bone]));
  const turnOf = ({ x, y, z, w }: { readonly x: number; readonly y: number; readonly z: number; readonly w: number }): THREE.Quaternion => new THREE.Quaternion(x, y, z, w);
  const chain: string[] = [...bones.keys()].filter((name) => /^left(Shoulder|UpperArm|LowerArm|Hand)/u.test(name));
  for (const [i, name] of chain.entries()) {
    const moved = (of: string): THREE.Quaternion => turnOf(bones.get(of)!.worldRotation).multiply(turnOf(bound.get(of)!.worldRotation).invert());
    const turn: THREE.Quaternion = (i > 0 ? moved(chain[i - 1]!).invert() : new THREE.Quaternion()).multiply(moved(name));
    const { x, y, z } = bound.get(chain[Math.min(i + 1, chain.length - 1)]!)!.worldPosition;
    const from = bound.get(i + 1 < chain.length ? name : chain[i - 1]!)!.worldPosition;
    const along: THREE.Vector3 = new THREE.Vector3(x - from.x, y - from.y, z - from.z).normalize();
    const vector: THREE.Vector3 = new THREE.Vector3(turn.x, turn.y, turn.z).multiplyScalar(turn.w < 0 ? -1 : 1);
    const degrees: number = 2 * AutoMovieGeometryMath.asin(Math.min(1, vector.length())) * 180 / Math.PI;
    console.log(`  ${name}: ${degrees.toFixed(1)} degrees, ${(degrees * vector.normalize().dot(along)).toFixed(1)} of them about its length`);
  }
  // Where the bones and the weights alone would lay a point. What lies elsewhere was moved by another law, such as the contact of the skin.
  const matrixOf = ({ worldPosition: at, worldRotation: turn }: { readonly worldPosition: { readonly x: number; readonly y: number; readonly z: number }; readonly worldRotation: Parameters<typeof turnOf>[0] }): THREE.Matrix4 =>
    new THREE.Matrix4().compose(new THREE.Vector3(at.x, at.y, at.z), turnOf(turn), new THREE.Vector3(1, 1, 1));
  const moves: (THREE.Matrix4 | undefined)[] = joints.map((name) => (bones.has(name) && bound.has(name) ? matrixOf(bones.get(name)!).multiply(matrixOf(bound.get(name)!).invert()) : undefined));
  const pushOf = (i: number): THREE.Vector3 | undefined => {
    const sum: THREE.Vector3 = new THREE.Vector3();
    for (let k: number = influences * i; k < influences * (i + 1); ++k) {
      if (weights[k]! === 0) continue;
      const move: THREE.Matrix4 | undefined = moves[boneIndices[k]!];
      if (!move) return undefined;
      sum.addScaledVector(new THREE.Vector3(rest[3 * i], rest[3 * i + 1], rest[3 * i + 2]).applyMatrix4(move), 1000 * weights[k]!);
    }
    return point(posed, i).sub(sum);
  };
  const elbow: number = bones.get("leftLowerArm")!.worldPosition.y;
  const pushed: Map<number, { size: number; line: string }> = new Map();
  armed.forEach((one, i) => {
    if (!one) return;
    const push: THREE.Vector3 | undefined = pushOf(i);
    if (push === undefined) {
      console.log(`  vertex ${i}: missing bone transform`);
      return;
    }
    const row: number = Math.round((1000 * (posed[3 * i + 1]! - elbow)) / 10);
    if (push.length() <= (pushed.get(row)?.size ?? 0.05)) return;
    pushed.set(row, { size: push.length(), line: `${10 * row}: ${push.length().toFixed(1)} (${push.toArray().map((value) => value.toFixed(1)).join(" ")})` });
  });
  console.log(`  farthest way of a point from where bones and weights alone lay it, by its height from the elbow (to the front, up, to the body): ${
    [...pushed].sort(([a], [b]) => b - a).map(([, { line }]) => line).join(", ")}`);
  for (const name of ["leftLowerArm", "leftHand"]) {
    const { x, y, z } = instance.resolvedBones().find(({ bone }) => bone === name)!.worldPosition;
    const joint: THREE.Vector3 = new THREE.Vector3(x, y, z).multiplyScalar(1000);
    console.log(`edges near ${name}: degrees standing, degrees bound, length bound | from the joint to the front, up, to the body | bones`);
    const near = edges.map((edge) => ({ edge, at: point(posed, edge[0]).add(point(posed, edge[1])).multiplyScalar(0.5).sub(joint) }))
      .filter(({ at }) => Math.abs(at.y) < 30 && at.length() < 80)
      .map(({ edge, at }) => ({ edge, at, now: angleOf(posed, ...edge), then: angleOf(rest, ...edge) })).sort((a, b) => b.now - a.now);
    for (const { edge: [a, b], at, now, then } of near.slice(0, 24))
      console.log(`  ${now.toFixed(0)} ${then.toFixed(0)} ${point(rest, a).distanceTo(point(rest, b)).toFixed(1)} | ${at.toArray().map((one) => one.toFixed(0)).join(" ")} | ${boundOf(a)}`);
  }
}

/** Heights of the top of the left foot over its length, from the toes back, on lines from the inner to the outer side. */
function tellFoot(positions: Float64Array, indices: ArrayLike<number>): void {
  const corners: number[][] = [];
  for (let i: number = 0; i < indices.length; i += 3) {
    const face: number[] = [0, 1, 2].flatMap((k) => [0, 1, 2].map((axis) => 1000 * positions[3 * indices[i + k]! + axis]!));
    // Only the left foot, below the ankle, and only faces that look up.
    const [ax, ay, az, bx, by, bz, cx, cy, cz]: number[] = face;
    if (Math.max(ay!, by!, cy!) > 90 || Math.min(az!, bz!, cz!) > 0) continue;
    if ((bz! - az!) * (cx! - ax!) - (bx! - ax!) * (cz! - az!) > 0) corners.push(face);
  }
  const [xs, zs]: [number[], number[]] = [corners.flatMap((face) => [face[0]!, face[3]!, face[6]!]), corners.flatMap((face) => [face[2]!, face[5]!, face[8]!])];
  const [front, inner, outer]: [number, number, number] = [Math.max(...xs), Math.max(...zs), Math.min(...zs)];
  const lines: number[] = Array.from({ length: 9 }, (_, i) => inner + (outer - inner) * (i + 1) / 10);
  console.log(`foot from ${front.toFixed(0)}, breadth ${(inner - outer).toFixed(0)}: way back from the tip | height of the top on nine lines from the inner side`);
  for (let back: number = 5; back < 120; back += 4) {
    const x: number = front - back;
    const tops: string[] = lines.map((z) => {
      const heights: number[] = corners.flatMap(([ax, ay, az, bx, by, bz, cx, cy, cz]) => {
        const area: number = (bx! - ax!) * (cz! - az!) - (cx! - ax!) * (bz! - az!);
        const b: number = ((x - ax!) * (cz! - az!) - (cx! - ax!) * (z - az!)) / area;
        const c: number = ((bx! - ax!) * (z - az!) - (x - ax!) * (bz! - az!)) / area;
        return b < 0 || c < 0 || b + c > 1 ? [] : [ay! + b * (by! - ay!) + c * (cy! - ay!)];
      });
      return heights.length ? Math.max(...heights).toFixed(1) : "-";
    });
    console.log(`${back}: ${tops.join(" ")}`);
  }
}

function tellArm(instance: IAutoMovieHumanSkinInstance, armed: readonly boolean[], indices: ArrayLike<number>, above: number): void {
  const positions: Float64Array = instance.positions();
  const at = (name: string): readonly [number, number, number] => {
    const { x, y, z } = instance.resolvedBones().find(({ bone }) => bone === name)!.worldPosition;
    return [1000 * x, 1000 * y, 1000 * z];
  };
  const [elbow, wrist] = [at("leftLowerArm"), at("leftHand")];
  const creases: ReadonlyMap<number, readonly [number, string]> = creasesOf(positions, armed, indices, elbow);
  console.log(`elbow at ${elbow[1].toFixed(0)}, wrist at ${wrist[1].toFixed(0)}\nheight: front (turn) back (turn) | outside (turn) inside (turn) | sharpest edge between two faces in degrees, and its side`);
  let before: { readonly sides: readonly number[]; readonly slopes: readonly number[] | undefined } | undefined;
  for (let height: number = above > 0 ? elbow[1] + above : wrist[1] + 30; height > wrist[1] - REACH / 2; height -= STEP) {
    const share: number = (elbow[1] - height) / (elbow[1] - wrist[1]);
    const [x, z]: readonly number[] = [0, 2].map((axis) => elbow[axis]! + share * (wrist[axis]! - elbow[axis]!));
    const [ahead, aside]: [number[], number[]] = [[], []];
    for (let i: number = 0; i < indices.length; ++i) {
      const [a, b]: [number, number] = [indices[i]!, indices[i % 3 === 2 ? i - 2 : i + 1]!];
      if (!armed[a] || !armed[b]) continue;
      const [low, high]: [number, number] = [1000 * positions[3 * a + 1]! - height, 1000 * positions[3 * b + 1]! - height];
      if (low < 0 === high < 0) continue;
      const on = (axis: number): number => 1000 * (positions[3 * a + axis]! + (positions[3 * b + axis]! - positions[3 * a + axis]!) * low / (low - high));
      ahead.push(on(0) - x!);
      aside.push(on(2) - z!);
    }
    if (ahead.length === 0) continue;
    // The figure looks along +X with its left side at -Z.
    const sides: readonly number[] = [Math.max(...ahead), -Math.min(...ahead), -Math.min(...aside), Math.max(...aside)];
    const prior: typeof before = before;
    const slopes: readonly number[] | undefined = prior && sides.map((one, i) =>
      AutoMovieGeometryMath.atan2((one - prior.sides[i]!) / STEP, 1) * 180 / Math.PI);
    const told: string[] = sides.map((one, i) =>
      `${one.toFixed(1)} (${slopes && prior?.slopes ? (slopes[i]! - prior.slopes[i]!).toFixed(0) : "no previous slope"})`);
    console.log(`${(height - elbow[1]).toFixed(0)}/${(height - wrist[1]).toFixed(0)}: ${told[0]} ${told[1]} | ${told[2]} ${told[3]} | ${creases.get(Math.round((height - elbow[1]) / STEP))?.[1] ?? ""}`);
    before = { sides, slopes };
  }
}

/** The sharpest edge of the arm in each row of heights from the elbow, which draws a line in the light. */
function creasesOf(
  positions: Float64Array, armed: readonly boolean[], indices: ArrayLike<number>, elbow: readonly [number, number, number],
): ReadonlyMap<number, readonly [number, string]> {
  const point = (i: number): THREE.Vector3 => new THREE.Vector3(positions[3 * i], positions[3 * i + 1], positions[3 * i + 2]).multiplyScalar(1000);
  const faces: Map<string, THREE.Vector3> = new Map();
  const found: Map<number, readonly [number, string]> = new Map();
  for (let i: number = 0; i < indices.length; i += 3) {
    const ids: number[] = [indices[i]!, indices[i + 1]!, indices[i + 2]!];
    if (ids.some((id) => !armed[id])) continue;
    const [a, b, c]: THREE.Vector3[] = ids.map(point);
    const normal: THREE.Vector3 = b!.clone().sub(a!).cross(c!.clone().sub(a!)).normalize();
    for (const [from, to] of [[ids[0]!, ids[1]!], [ids[1]!, ids[2]!], [ids[2]!, ids[0]!]] as const) {
      const other: THREE.Vector3 | undefined = faces.get(`${to} ${from}`);
      if (!other) {
        faces.set(`${from} ${to}`, normal);
        continue;
      }
      const middle: THREE.Vector3 = point(from).add(point(to)).multiplyScalar(0.5);
      const row: number = Math.round((middle.y - elbow[1]) / STEP);
      const turn: number = humanInspectionAngle(normal, other) * 180 / Math.PI;
      if (turn <= (found.get(row)?.[0] ?? 0)) continue;
      const side: string = Math.abs(normal.x) > Math.abs(normal.z) ? (normal.x > 0 ? "front" : "back") : normal.z < 0 ? "outside" : "inside";
      found.set(row, [turn, `${turn.toFixed(0)} ${side}`]);
    }
  }
  return found;
}

main(process.argv.slice(2));
