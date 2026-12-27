import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRigPoseOperations as RigPose,
} from "@automovie/geometry";
import type { IAutoMovieHumanOralAnatomy, IAutoMovieResolvedBone, IAutoMovieRigPose } from "@automovie/interface";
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
 * The body has one distance for all views, in which every asked pose fits. The figure
 * fills the picture in its own pose, with one scale for all level views. A
 * region is shown as large as its skin is, from the distance of the whole figure, so that no
 * nearer limb hides it. The mouth and the tongue are seen from near.
 *
 * @param poses The poses that are shown whole.
 */
export function prepareHumanCaptureFraming(
  { prepared, instance: { model }, camera, centre, size }: Pick<IHumanCaptureFigure, "prepared" | "instance" | "camera" | "centre" | "size">,
  poses: readonly IAutoMovieRigPose[],
): {
  /** Radius of the sphere about the figure's centre that holds each of the poses, metres. */
  readonly radius: number;

  /** Frame what a shot shows in a pose. The tongue is read from the placed figure. */
  read(region: IHumanCaptureShot["region"], pose: IAutoMovieRigPose): IHumanCaptureFraming;
} {
  const poser: RigPose.IRigPoser = RigPose.prepareRigPoser(prepared.model.rig!);
  const linksOf = ({ frames }: RigPose.IPosedRig): readonly IAutoMovieResolvedBone[] => RigPose.linkBones(poser.rig, frames);
  const rest: readonly IAutoMovieResolvedBone[] = linksOf(poser.rest);
  const bones: ReadonlyMap<string, IHumanCaptureBone> = measureHumanCaptureBones(prepared, rest);
  const back: ReadonlyMap<string, THREE.Matrix4> = new Map(rest.map((bone) => [bone.bone, placeOf(bone).invert()]));

  /** How far each link has come from its rest (evaluated freshly so a mutated pose never reads stale frames). */
  function motionsOf(pose: IAutoMovieRigPose): ReadonlyMap<string, THREE.Matrix4> {
    return new Map(
      linksOf(poser.pose(pose)).map((bone) => [bone.bone, placeOf(bone).multiply(back.get(bone.bone)!)]),
    );
  }
  function find<Value>(values: ReadonlyMap<string, Value>, bone: string): Value {
    const value: Value | undefined = values.get(bone);
    if (value === undefined) throw new Error(`Human capture cannot frame missing joint "${bone}".`);
    return value;
  }

  const middle: THREE.Vector3 = model.object.worldToLocal(centre.clone());
  let radius: number = size / 2;
  for (const pose of poses) {
    const motions: ReadonlyMap<string, THREE.Matrix4> = motionsOf(pose);
    for (const [name, { corners }] of bones)
      for (const corner of corners)
        radius = Math.max(radius, corner.clone().applyMatrix4(motions.get(name)!).distanceTo(middle));
  }
  const overview: number = humanCaptureSphereDistance(radius);

  const { mouth }: { mouth: IAutoMovieHumanOralAnatomy } = prepared;
  // The mouth is as wide as half of its picture, whose middle lies halfway down the widest opening.
  const lens: number = AutoMovieGeometryMath.tan(camera.fov * Math.PI / 360);
  const near: number = 2 * mouth.width / (1000 * lens);
  const lips: THREE.Vector3 = new THREE.Vector3(
    mouth.front / 1000, (mouth.stomion - AutoMovieHumanJawPose.opening(prepared, prepared.jaw.flexionLimit) / 2) / 1000, 0,
  );

  function regionOf({ bones: own = [], joints = [], fixed, heights }: IHumanCaptureRegion, pose: IAutoMovieRigPose): IHumanCaptureFraming {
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
    if (heights !== undefined) {
      const [bottom, top]: readonly [number, number] = heights;
      if (top <= bottom) throw new Error("A picture must end above the height at which it begins.");
      return {
        centre: model.object.localToWorld(aim).setY((bottom + top) / 2),
        distance: (top - bottom) / (2 * lens),
        overview,
      };
    }
    return {
      centre: model.object.localToWorld(aim.clone()),
      distance: humanCaptureSphereDistance(Math.max(...shown.map(({ point, radius: r }) => point.distanceTo(aim) + r))),
      overview,
    };
  }

  /** Fill the picture with the figure. A corner may face the camera in any view, so all views have one scale. */
  function figureOf(pose: IAutoMovieRigPose): IHumanCaptureFraming {
    const motions: ReadonlyMap<string, THREE.Matrix4> = motionsOf(pose);
    const points: THREE.Vector3[] = [...bones].flatMap(([bone, { corners }]) =>
      corners.map((corner) => corner.clone().applyMatrix4(find(motions, bone))));
    const aim: THREE.Vector3 = new THREE.Box3().setFromPoints(points).getCenter(new THREE.Vector3());
    let tangent: number = 0;
    for (const point of points) {
      const { x, y, z }: THREE.Vector3 = point.sub(aim);
      const reach: number = Math.sqrt(x * x + z * z);
      tangent = Math.max(tangent, Math.abs(y) / (overview - reach), reach / Math.sqrt(overview * overview - reach * reach));
    }
    return {
      centre: model.object.localToWorld(aim),
      distance: overview * tangent / ((1 - 2 * MARGIN) * lens),
      overview,
    };
  }

  return {
    radius,
    read(region: IHumanCaptureShot["region"], pose: IAutoMovieRigPose): IHumanCaptureFraming {
      if (region === "body") return { centre, distance: overview };
      if (region === "figure") return figureOf(pose);
      if (region === "mouth")
        return { centre: model.object.localToWorld(lips.clone().applyMatrix4(find(motionsOf(pose), "head"))), distance: near };
      if (region === "tongue")
        return { centre: requireHumanCaptureJoint(model.bones, "tongueBlade").getWorldPosition(new THREE.Vector3()), distance: near };
      return regionOf(region, pose);
    },
  };
}

/** Own: share of the picture that stays free on each side of a figure that fills it. */
const MARGIN: number = 0.04;

function placeOf({ worldPosition: p, worldRotation: q }: IAutoMovieResolvedBone): THREE.Matrix4 {
  return new THREE.Matrix4().compose(
    new THREE.Vector3(p.x, p.y, p.z), new THREE.Quaternion(q.x, q.y, q.z, q.w), new THREE.Vector3(1, 1, 1),
  );
}
