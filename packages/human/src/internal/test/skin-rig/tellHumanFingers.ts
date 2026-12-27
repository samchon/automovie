/**
 * Print the way of each finger's first two bones on a stored skin, bound and in the standing pose of the captures, from
 * the joints and from the skin over them.
 *
 * Run
 * `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/source.ts src/internal/test/skin-rig/tellHumanFingers.ts <digest>`
 * from packages/human. The digest names an archive under `node_modules/.cache/automovie/archive/skin`. No picture is drawn.
 *
 * A way is told by the degrees that it leaves the hand's middle line to the side of the index finger. The skin's way runs
 * between the middles of the rings of skin near both ends of a bone, so a fat fingertip or a web does not turn it.
 */
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieHumanPreparedSkin, IAutoMovieHumanSkinInstance } from "@automovie/interface";
import * as THREE from "three";

import { HUMAN_CAPTURE_STANCES } from "../../../executable/capture/HUMAN_CAPTURE_STANCES";
import type { HumanCaptureStance } from "../../../executable/capture/HumanCaptureStance";
import { prepareHumanCaptureStance } from "../../../executable/capture/prepareHumanCaptureStance";
import { humanInspectionAngle } from "./humanInspectionAngle";
import { readHumanInspectionSkin } from "./readHumanInspectionSkin";

const FINGERS = ["Index", "Middle", "Ring", "Little"] as const;
const BONES = [["Proximal", "Intermediate"], ["Intermediate", "Distal"]] as const;
/** Shares of a bone at which the two rings of skin lie, and half the way over which one is gathered. */
const RINGS: readonly [number, number] = [0.45, 0.85];
const HALF: number = 0.1;

function main([digest]: readonly string[]): void {
  const skin: IAutoMovieHumanPreparedSkin = readHumanInspectionSkin(digest!);
  const rest: ArrayLike<number> = skin.bodyMesh.positions;
  const { joints, boneIndices, weights, influences = 4 } = skin.bodyMesh.skin!;
  const instance: IAutoMovieHumanSkinInstance = skin.instantiate();
  const readBones = (): Map<string, THREE.Vector3> =>
    new Map(instance.resolvedBones().map(({ bone, worldPosition: { x, y, z } }) => [bone, new THREE.Vector3(x, y, z)]));
  const bound: Map<string, THREE.Vector3> = readBones();
  let height: number = 0;
  for (let i: number = 1; i < rest.length; i += 3) height = Math.max(height, rest[i]!);
  console.log(`${skin.revision}, ${(1000 * height).toFixed(0)} mm high`);

  /** Vertices round a bone of the bound hand at either of its two rings. Those of another finger lie farther off than half of it. */
  const ringsOf = (from: string, to: string): number[][] => {
    const start: THREE.Vector3 = bound.get(from)!;
    const way: THREE.Vector3 = bound.get(to)!.clone().sub(start);
    const palette: number = joints.indexOf(from);
    return RINGS.map((ring) => Array.from({ length: rest.length / 3 }, (_, i) => i).filter((i) => {
      const share: number = new THREE.Vector3(rest[3 * i], rest[3 * i + 1], rest[3 * i + 2]).sub(start).dot(way) / way.lengthSq();
      if (Math.abs(share - ring) > HALF) return false;
      let own: number = 0;
      for (let k: number = influences * i; k < influences * (i + 1); ++k) if (boneIndices[k] === palette) own += weights[k]!;
      return own > 0.3;
    }));
  };
  const rings: Map<string, number[][]> = new Map(["left", "right"].flatMap((side) => FINGERS.flatMap((finger) =>
    BONES.map(([from, to]) => [`${side}${finger}${from}`, ringsOf(`${side}${finger}${from}`, `${side}${finger}${to}`)] as const))));

  /** Vertices of the outer half of each fingertip. */
  const ends: Map<string, number[]> = new Map(["left", "right"].flatMap((side) => FINGERS.map((finger): [string, number[]] => {
    const start: THREE.Vector3 = bound.get(`${side}${finger}Distal`)!;
    const way: THREE.Vector3 = start.clone().sub(bound.get(`${side}${finger}Intermediate`)!).normalize();
    const palette: number = joints.indexOf(`${side}${finger}Distal`);
    const own: [number, number][] = [];
    for (let i: number = 0; i < rest.length / 3; ++i) {
      let share: number = 0;
      for (let k: number = influences * i; k < influences * (i + 1); ++k) if (boneIndices[k] === palette) share += weights[k]!;
      if (share > 0.5) own.push([i, new THREE.Vector3(rest[3 * i], rest[3 * i + 1], rest[3 * i + 2]).sub(start).dot(way)]);
    }
    const most: number = Math.max(...own.map(([, far]) => far));
    return [`${side}${finger}`, own.filter(([, far]) => far > most / 2).map(([i]) => i)];
  })));
  const downOf = (way: THREE.Vector3): number => humanInspectionAngle(way, new THREE.Vector3(0, -1, 0)) * 180 / Math.PI;

  const tell = (title: string): void => {
    const [bones, positions]: [Map<string, THREE.Vector3>, Float64Array] = [readBones(), instance.positions()];
    // The middle of a ring's outline, by the box of its points along the three axes of the world.
    const middleOf = (vertices: readonly number[]): THREE.Vector3 => new THREE.Box3().setFromPoints(
      vertices.map((i) => new THREE.Vector3(positions[3 * i], positions[3 * i + 1], positions[3 * i + 2]))).getCenter(new THREE.Vector3());
    for (const side of ["left", "right"]) {
      const bone = (from: string, to: string): THREE.Vector3 => bones.get(side + to)!.clone().sub(bones.get(side + from)!).normalize();
      const along: THREE.Vector3 = bone("Hand", "MiddleProximal");
      const across: THREE.Vector3 = bone("LittleProximal", "IndexProximal");
      across.addScaledVector(along, -across.dot(along)).normalize();
      const degrees = (way: THREE.Vector3): number => AutoMovieGeometryMath.asin(way.dot(across)) * 180 / Math.PI;
      BONES.forEach(([from, to], i) => {
        const of: [number, number][] = FINGERS.map((finger) => {
          const [near, far]: number[][] = rings.get(`${side}${finger}${from}`)!;
          return [degrees(bone(finger + from, finger + to)), degrees(middleOf(far!).sub(middleOf(near!)).normalize())];
        });
        const list = (k: 0 | 1): string => `${of.map((one) => one[k].toFixed(1)).join(", ")}, index to little ${(of[0]![k] - of[3]![k]).toFixed(1)}`;
        console.log(`${title}, ${side}, bone ${i + 1}: joints ${list(0)} | skin ${list(1)}`);
        // Every finger bends in a plane that stands across the hand's breadth, so the gap to its neighbour is told on that breadth.
        const edges: [number, number][] = FINGERS.map((finger) => {
          const breadth: number[] = rings.get(`${side}${finger}${from}`)![1]!.map((v) => 1000 * across.dot(new THREE.Vector3(positions[3 * v], positions[3 * v + 1], positions[3 * v + 2])));
          return [Math.min(...breadth), Math.max(...breadth)];
        });
        const ends: number[] = FINGERS.map((finger) => 1000 * across.dot(bones.get(`${side}${finger}${to}`)!));
        console.log(`  breadths ${edges.map(([least, most]) => (most - least).toFixed(1)).join(", ")}, gaps ${edges.slice(1).map(([, most], k) => (edges[k]![0] - most).toFixed(1)).join(", ")}, joints apart ${ends.slice(1).map((one, k) => (ends[k]! - one).toFixed(1)).join(", ")}`);
      });
      // The last bone has no end of its own, so its skin says where it goes: from its joint to the middle of its outer half.
      const tips: { readonly down: number; readonly breadth: readonly [number, number] }[] = FINGERS.map((finger) => {
        const start: THREE.Vector3 = bones.get(`${side}${finger}Distal`)!;
        const vertices: readonly THREE.Vector3[] = (ends.get(`${side}${finger}`)!).map((i) => new THREE.Vector3(positions[3 * i], positions[3 * i + 1], positions[3 * i + 2]));
        const breadth: number[] = vertices.map((point) => 1000 * across.dot(point));
        return { down: downOf(new THREE.Box3().setFromPoints([...vertices]).getCenter(new THREE.Vector3()).sub(start)), breadth: [Math.min(...breadth), Math.max(...breadth)] };
      });
      console.log(`  from straight down, hand ${downOf(along).toFixed(1)}: ${FINGERS.map((finger, i) => `${finger} ${[
        ...BONES.map(([from, to]) => downOf(bone(finger + from, finger + to))), tips[i]!.down].map((one) => one.toFixed(1)).join(" ")}`).join(", ")}`);
      console.log(`  tips broad ${tips.map(({ breadth: [least, most] }) => (most - least).toFixed(1)).join(", ")}, gaps ${tips.slice(1).map(({ breadth }, k) => (tips[k]!.breadth[0] - breadth[1]).toFixed(1)).join(", ")}`);
    }
  };
  tell("bound");
  const answer = instance.applyPose({ root: null, values: prepareHumanCaptureStance(skin.model.rig!)(HUMAN_CAPTURE_STANCES.standing) });
  if (!answer.success) throw new Error(JSON.stringify(answer.errors));
  tell("standing");
  for (const [title, line] of [["stated", readThumb(skin, instance, {})], ["nearest", seekThumb(skin, instance)]] as const) console.log(`thumb ${title}: ${line}`);
  instance.dispose();
}

/** Middle and end joint, in degrees: a resting thumb is nearly straight. The search leaves them alone. */
const BENT: readonly [number, number] = [10, 5];

/** Where the tip of the left thumb lies from the middle joint of the index finger, in millimetres. */
function readThumb(skin: IAutoMovieHumanPreparedSkin, instance: IAutoMovieHumanSkinInstance, more: HumanCaptureStance): string {
  const { along, aside, out } = placeThumb(skin, instance, more);
  return `${along.toFixed(1)} along the hand, ${aside.toFixed(1)} to its thumb side and ${out.toFixed(1)} out of the palm from the index finger's middle joint`;
}

function placeThumb(skin: IAutoMovieHumanPreparedSkin, instance: IAutoMovieHumanSkinInstance, more: HumanCaptureStance): Record<"along" | "aside" | "out", number> {
  const answer = instance.applyPose({ root: null, values: prepareHumanCaptureStance(skin.model.rig!)({ ...HUMAN_CAPTURE_STANCES.standing, ...more }) });
  if (!answer.success) throw new Error(JSON.stringify(answer.errors));
  const posed = new Map(instance.resolvedBones().map((bone) => [bone.bone as string, bone]));
  const at = (name: string): THREE.Vector3 => {
    const { x, y, z } = posed.get(`left${name}`)!.worldPosition;
    return new THREE.Vector3(x, y, z);
  };
  const along: THREE.Vector3 = at("MiddleProximal").sub(at("Hand")).normalize();
  const across: THREE.Vector3 = at("IndexProximal").sub(at("LittleProximal"));
  across.addScaledVector(along, -across.dot(along)).normalize();
  const palm: THREE.Vector3 = new THREE.Vector3().crossVectors(along, across);
  // The last bone goes on as the one before it does in the bound hand, by nine tenths of its length.
  const rest = new Map(skin.restBones.map((bone) => [bone.bone as string, bone]));
  const [from, to] = ["leftThumbProximal", "leftThumbDistal"].map((name) => {
    const { x, y, z } = rest.get(name)!.worldPosition;
    return new THREE.Vector3(x, y, z);
  });
  const turn = (bone: { readonly worldRotation: { readonly x: number; readonly y: number; readonly z: number; readonly w: number } }): THREE.Quaternion =>
    new THREE.Quaternion(bone.worldRotation.x, bone.worldRotation.y, bone.worldRotation.z, bone.worldRotation.w);
  const last: THREE.Vector3 = to!.clone().sub(from!).multiplyScalar(0.9)
    .applyQuaternion(turn(rest.get("leftThumbDistal")!).invert()).applyQuaternion(turn(posed.get("leftThumbDistal")!));
  const off: THREE.Vector3 = at("ThumbDistal").add(last).sub(at("IndexIntermediate")).multiplyScalar(1000);
  return { along: off.dot(along), aside: off.dot(across), out: off.dot(palm) };
}

/** The turns of the thumb's root that lay its tip beside the index finger's middle joint, a finger's breadth away. */
function seekThumb(skin: IAutoMovieHumanPreparedSkin, instance: IAutoMovieHumanSkinInstance): string {
  let best: { off: number; line: string } = { off: Infinity, line: "" };
  for (let flexion: number = -25; flexion <= 25; flexion += 2.5)
    for (let spread: number = -26.5; spread <= 10; spread += 2.5) {
      const more: HumanCaptureStance = {
        ThumbMetacarpal: [flexion < 0 ? flexion / 25 : flexion / 42, spread / 26.5], ThumbProximal: [BENT[0] / 55], ThumbDistal: [BENT[1] / 90],
      };
      const { along, aside, out } = placeThumb(skin, instance, more);
      const off: number = AutoMovieGeometryMath.hypot(along, aside - 18, out);
      if (off < best.off) best = { off, line: `flexion ${flexion}, spread ${spread}, ${off.toFixed(1)} off: ${readThumb(skin, instance, more)}` };
    }
  return best.line;
}

main(process.argv.slice(2));
