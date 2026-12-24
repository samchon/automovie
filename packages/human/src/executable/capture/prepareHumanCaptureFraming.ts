import { AutoMovieGeometryKinematicsOperations } from "@automovie/geometry";
import type { IAutoMovieHumanOralAnatomy, IAutoMoviePose, IAutoMovieResolvedBone } from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieHumanJawPose } from "../../skeleton/pose/AutoMovieHumanJawPose";
import type { IHumanCaptureBone } from "./IHumanCaptureBone";
import type { IHumanCaptureFigure } from "./IHumanCaptureFigure";
import type { IHumanCaptureFraming } from "./IHumanCaptureFraming";
import type { IHumanCaptureRegion } from "./IHumanCaptureRegion";
import type { IHumanCaptureShot } from "./IHumanCaptureShot";
import { humanCaptureSphereDistance } from "./humanCaptureSphereDistance";
import { measureHumanCaptureBones } from "./measureHumanCaptureBones";
import { requireHumanCaptureJoint } from "./requireHumanCaptureJoint";

/**
 * Prepare the cameras of one person from that person's own measures.
 *
 * The whole figure has one distance for all views, in which every asked pose fits. A
 * region is shown as large as its skin is, from the distance of the whole figure, so that no
 * nearer limb hides it. The mouth and the tongue are seen from near.
 *
 * @param poses The poses that are shown whole.
 */
export function prepareHumanCaptureFraming(
  { prepared, instance: { model }, camera, centre, size }: Pick<IHumanCaptureFigure, "prepared" | "instance" | "camera" | "centre" | "size">,
  poses: readonly IAutoMoviePose[],
): {
  /** Radius of the sphere about the figure's centre that holds each of the poses, metres. */
  readonly radius: number;

  /** Frame what a shot shows in a pose. The tongue is read from the placed figure. */
  read(region: IHumanCaptureShot["region"], pose: IAutoMoviePose): IHumanCaptureFraming;
} {
  const { skeleton, jointAxes, restFrames }: typeof prepared = prepared;
  const resolve: (pose: IAutoMoviePose) => readonly IAutoMovieResolvedBone[] =
    AutoMovieGeometryKinematicsOperations.prepareResolvePose(skeleton, jointAxes, restFrames);
  const rest: readonly IAutoMovieResolvedBone[] = resolve({ skeleton: skeleton.id, root: null, joints: [] });
  const bones: ReadonlyMap<string, IHumanCaptureBone> = measureHumanCaptureBones(prepared, rest);
  const back: ReadonlyMap<string, THREE.Matrix4> = new Map(rest.map((bone) => [bone.bone, placeOf(bone).invert()]));

  const known: WeakMap<IAutoMoviePose, ReadonlyMap<string, THREE.Matrix4>> = new WeakMap();
  /** How far each bone has come from its rest. */
  function motionsOf(pose: IAutoMoviePose): ReadonlyMap<string, THREE.Matrix4> {
    let motions: ReadonlyMap<string, THREE.Matrix4> | undefined = known.get(pose);
    if (motions === undefined) {
      motions = new Map(resolve(pose).map((bone) => [bone.bone, placeOf(bone).multiply(back.get(bone.bone)!)]));
      known.set(pose, motions);
    }
    return motions;
  }
  function find<Value>(values: ReadonlyMap<string, Value>, bone: string): Value {
    const value: Value | undefined = values.get(bone);
    if (value === undefined) throw new Error(`Human capture cannot frame missing joint "${bone}".`);
    return value;
  }

  const middle: THREE.Vector3 = model.object.worldToLocal(centre.clone());
  let radius: number = size / 2;
  for (const pose of poses)
    for (const [name, motion] of motionsOf(pose))
      for (const corner of bones.get(name)!.corners)
        radius = Math.max(radius, corner.clone().applyMatrix4(motion).distanceTo(middle));
  const overview: number = humanCaptureSphereDistance(radius);

  const { mouth }: { mouth: IAutoMovieHumanOralAnatomy } = prepared;
  const limit: number = skeleton.bones.find(({ bone }) => bone === "jaw")?.constraint?.flexion?.max ?? 0;
  // The mouth is as wide as half of its picture, whose middle lies halfway down the widest opening.
  const near: number = 2 * mouth.width / (1000 * Math.tan(camera.fov * Math.PI / 360));
  const lips: THREE.Vector3 = new THREE.Vector3(
    mouth.front / 1000, (mouth.stomion - AutoMovieHumanJawPose.opening(prepared, limit) / 2) / 1000, 0,
  );

  function regionOf({ bones: own = [], joints = [], fixed }: IHumanCaptureRegion, pose: IAutoMoviePose): IHumanCaptureFraming {
    const motions: ReadonlyMap<string, THREE.Matrix4> = motionsOf(pose);
    const shown: { readonly point: THREE.Vector3; readonly radius: number }[] = [
      ...own.flatMap((bone) => find(bones, bone).corners.map((corner) =>
        ({ point: corner.clone().applyMatrix4(find(motions, fixed ?? bone)), radius: 0 }))),
      ...joints.map((bone) => {
        const { joint, fold }: IHumanCaptureBone = find(bones, bone);
        return { point: joint.clone().applyMatrix4(find(motions, bone)), radius: fold };
      }),
    ];
    const box: THREE.Box3 = new THREE.Box3();
    for (const { point, radius: r } of shown)
      box.union(new THREE.Box3(point.clone().subScalar(r), point.clone().addScalar(r)));
    const aim: THREE.Vector3 = box.getCenter(new THREE.Vector3());
    return {
      centre: model.object.localToWorld(aim.clone()),
      distance: humanCaptureSphereDistance(Math.max(...shown.map(({ point, radius: r }) => point.distanceTo(aim) + r))),
      overview,
    };
  }

  return {
    radius,
    read(region: IHumanCaptureShot["region"], pose: IAutoMoviePose): IHumanCaptureFraming {
      if (region === "body") return { centre, distance: overview };
      if (region === "mouth")
        return { centre: model.object.localToWorld(lips.clone().applyMatrix4(find(motionsOf(pose), "head"))), distance: near };
      if (region === "tongue")
        return { centre: requireHumanCaptureJoint(model.helpers, "tongueBlade").getWorldPosition(new THREE.Vector3()), distance: near };
      return regionOf(region, pose);
    },
  };
}

function placeOf({ worldPosition: p, worldRotation: q }: IAutoMovieResolvedBone): THREE.Matrix4 {
  return new THREE.Matrix4().compose(
    new THREE.Vector3(p.x, p.y, p.z), new THREE.Quaternion(q.x, q.y, q.z, q.w), new THREE.Vector3(1, 1, 1),
  );
}
