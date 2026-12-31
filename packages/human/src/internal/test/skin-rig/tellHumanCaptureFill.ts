/**
 * Print which bones' boxes the round pictures of the tube make room for, and how far its skin itself reaches.
 *
 * Run
 * `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/source.ts src/internal/test/skin-rig/tellHumanCaptureFill.ts`
 * from packages/human. No picture is drawn.
 */
import { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type { IAutoMovieHumanPreparedSkin, IAutoMovieHumanSkinInstance, IAutoMovieResolvedBone, IAutoMovieRigPose } from "@automovie/interface";
import * as THREE from "three";

import { HUMAN_CAPTURE_STANCES } from "../../../executable/capture/HUMAN_CAPTURE_STANCES";
import type { HumanCaptureStance } from "../../../executable/capture/HumanCaptureStance";
import { humanCaptureSphereDistance } from "../../../executable/capture/humanCaptureSphereDistance";
import { measureHumanCaptureBones } from "../../../executable/capture/measureHumanCaptureBones";
import { prepareHumanCaptureStance } from "../../../executable/capture/prepareHumanCaptureStance";
import { bindHumanTube } from "./bindHumanTube";

/** Distance from which a camera shows the whole figure, metres. */
const DISTANCE: number = humanCaptureSphereDistance(0.5);

const { skin }: { readonly skin: IAutoMovieHumanPreparedSkin } = bindHumanTube(false, 0.55);
const poser: AutoMovieGeometryRigPoseOperations.IRigPoser = AutoMovieGeometryRigPoseOperations.prepareRigPoser(skin.model.rig!);
const links = (frames: AutoMovieGeometryRigPoseOperations.IPosedRig["frames"]): readonly IAutoMovieResolvedBone[] => AutoMovieGeometryRigPoseOperations.linkBones(poser.rig, frames);
const place = ({ worldPosition: p, worldRotation: q }: IAutoMovieResolvedBone): THREE.Matrix4 =>
  new THREE.Matrix4().compose(new THREE.Vector3(p.x, p.y, p.z), new THREE.Quaternion(q.x, q.y, q.z, q.w), new THREE.Vector3(1, 1, 1));
const rest: readonly IAutoMovieResolvedBone[] = links(poser.rest.frames);
const back: ReadonlyMap<string, THREE.Matrix4> = new Map(rest.map((bone) => [bone.bone, place(bone).invert()]));
const bones: ReturnType<typeof measureHumanCaptureBones> = measureHumanCaptureBones(skin, rest);
const instance: IAutoMovieHumanSkinInstance = skin.instantiate();

const { UpperArm, LowerArm, UpperLeg, Foot } = HUMAN_CAPTURE_STANCES.standing;
const stances: Readonly<Record<string, HumanCaptureStance>> = {
  neutral: {}, arms: { UpperArm, LowerArm }, legs: { UpperLeg, Foot }, standing: HUMAN_CAPTURE_STANCES.standing,
};
for (const [name, stance] of Object.entries(stances)) {
  const pose: IAutoMovieRigPose = { root: null, values: prepareHumanCaptureStance(skin.model.rig!, { UpperArm: 0, UpperLeg: 0, Foot: 0 })(stance) };
  const motions: ReadonlyMap<string, THREE.Matrix4> = new Map(links(poser.pose(pose).frames).map((bone) => [bone.bone, place(bone).multiply(back.get(bone.bone)!)]));
  const points: { bone: string; point: THREE.Vector3 }[] = [...bones].flatMap(([bone, { corners }]) =>
    corners.map((corner) => ({ bone, point: corner.clone().applyMatrix4(motions.get(bone)!) })));
  const box: THREE.Box3 = new THREE.Box3().setFromPoints(points.map(({ point }) => point));
  const answer = instance.applyPose(pose);
  if (!answer.success) throw new Error(JSON.stringify(answer.errors));
  const positions: Float64Array = instance.positions();
  const skinBox: THREE.Box3 = new THREE.Box3();
  for (let i: number = 0; i < positions.length; i += 3) skinBox.expandByPoint(new THREE.Vector3(positions[i], positions[i + 1], positions[i + 2]));
  const told = ({ min, max }: THREE.Box3): string => [min, max].map(({ x, y, z }) => [x, y, z].map((one) => (1000 * one).toFixed(0)).join("/")).join(" to ");
  const ends: string = (["x", "y", "z"] as const).flatMap((axis) => (["min", "max"] as const).map((end) =>
    `${axis} ${end} ${points.find(({ point }) => point[axis] === box[end][axis])!.bone}`)).join(", ");
  console.log(`${name}: boxes ${told(box)} by ${ends} | skin ${told(skinBox)}`);
  // The room that a corner or a vertex takes from the distance of the whole figure, as `prepareHumanCaptureFraming` measures it.
  const aim: THREE.Vector3 = box.getCenter(new THREE.Vector3());
  const room = (point: THREE.Vector3): number => {
    const { x, y, z }: THREE.Vector3 = point.clone().sub(aim);
    const reach: number = Math.sqrt(x * x + z * z);
    return Math.max(Math.abs(y) / (DISTANCE - reach), reach / Math.sqrt(DISTANCE * DISTANCE - reach * reach));
  };
  const most: Map<string, [number, THREE.Vector3]> = new Map();
  for (const { bone, point } of points) if (room(point) > (most.get(bone)?.[0] ?? 0)) most.set(bone, [room(point), point]);
  let own: number = 0;
  for (let i: number = 0; i < positions.length; i += 3) own = Math.max(own, room(new THREE.Vector3(positions[i], positions[i + 1], positions[i + 2])));
  console.log(`  skin ${own.toFixed(4)}, ${[...most].sort((a, b) => b[1][0] - a[1][0]).slice(0, 6).map(([bone, [one, { x, y, z }]]) => `${bone} ${one.toFixed(4)} at ${[x, y, z].map((k) => (1000 * k).toFixed(0)).join("/")}`).join(", ")}`);
}
instance.dispose();
