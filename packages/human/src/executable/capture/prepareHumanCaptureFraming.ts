import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRigPoseOperations,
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
 * @param figures Which of those poses also fill the picture at their own scale.
 */
export function prepareHumanCaptureFraming(
  { prepared, instance: { model }, camera, centre, size }: Pick<IHumanCaptureFigure, "prepared" | "instance" | "camera" | "centre" | "size">,
  poses: readonly IAutoMovieRigPose[],
  figures?: ReadonlySet<IAutoMovieRigPose>,
): {
  /** Radius of the sphere about the figure's centre that holds each of the poses, metres. */
  readonly radius: number;

  /** Frame what a shot shows in a pose. The tongue is read from the placed figure. */
  read(region: IHumanCaptureShot["region"], pose: IAutoMovieRigPose): IHumanCaptureFraming;
} {
  const poser: AutoMovieGeometryRigPoseOperations.IRigPoser = AutoMovieGeometryRigPoseOperations.prepareRigPoser(prepared.model.rig!);
  const linksOf = ({ frames }: AutoMovieGeometryRigPoseOperations.IPosedRig): readonly IAutoMovieResolvedBone[] => AutoMovieGeometryRigPoseOperations.linkBones(poser.rig, frames);
  const rest: readonly IAutoMovieResolvedBone[] = linksOf(poser.rest);
  let envelopes: ReadonlyMap<string, IHumanCaptureBone> | undefined;
  function bonesOf(): ReadonlyMap<string, IHumanCaptureBone> {
    envelopes ??= measureHumanCaptureBones(prepared, rest);
    return envelopes;
  }
  const back: ReadonlyMap<string, THREE.Matrix4> = new Map(rest.map((bone) => [bone.bone, placeOf(bone).invert()]));

  /** How far each link has come from its rest (evaluated freshly so a mutated pose never reads stale frames). */
  function motionsOf({ root, values }: IAutoMovieRigPose): ReadonlyMap<string, THREE.Matrix4> {
    return new Map(
      linksOf(poser.pose({ root, values })).map((bone) => [bone.bone, placeOf(bone).multiply(back.get(bone.bone)!)]),
    );
  }
  function find<Value>(values: ReadonlyMap<string, Value>, bone: string): Value {
    const value: Value | undefined = values.get(bone);
    if (value === undefined) throw new Error(`Human capture cannot frame missing joint "${bone}".`);
    return value;
  }

  const middle: THREE.Vector3 = model.object.worldToLocal(centre.clone());
  const extents = new Map<IAutoMovieRigPose, IExtent>();
  const lens: number = AutoMovieGeometryMath.tan(camera.fov * Math.PI / 360);
  let radius: number = size / 2;
  const overview: number = measureOverview();

  /** Keep corners only until the common camera distance is known. */
  function measureOverview(): number {
    const pending = new Map<IAutoMovieRigPose, { state: IAutoMovieRigPose; points: THREE.Vector3[] }>();
    for (const pose of poses) {
      const state = { root: pose.root, values: pose.values };
      const motions = motionsOf(state);
      const points: THREE.Vector3[] | undefined = figures === undefined || figures.has(pose) ? [] : undefined;
      for (const [name, { corners }] of bonesOf())
        for (const corner of corners) {
          const point = corner.clone().applyMatrix4(find(motions, name));
          radius = Math.max(radius, point.distanceTo(middle));
          points?.push(point);
        }
      if (points) pending.set(pose, { state: copyPose(state), points });
    }
    const distance = humanCaptureSphereDistance(radius);
    for (const [pose, { state, points }] of pending)
      extents.set(pose, extentOf(state, points, distance));
    return distance;
  }

  const { mouth }: { mouth: IAutoMovieHumanOralAnatomy } = prepared;
  // The mouth is as wide as half of its picture, whose middle lies halfway down the widest opening.
  const near: number = 2 * mouth.width / (1000 * lens);
  const lips: THREE.Vector3 = new THREE.Vector3(
    mouth.front / 1000, (mouth.stomion - AutoMovieHumanJawPose.opening(prepared, prepared.jaw.flexionLimit) / 2) / 1000, 0,
  );

  function regionOf({ bones: own = [], joints = [], fixed, heights }: IHumanCaptureRegion, pose: IAutoMovieRigPose): IHumanCaptureFraming {
    const motions: ReadonlyMap<string, THREE.Matrix4> = motionsOf(pose);
    const bones = bonesOf();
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
  function extentOf(state: IAutoMovieRigPose, points: THREE.Vector3[], distance: number): IExtent {
    const aim: THREE.Vector3 = new THREE.Box3().setFromPoints(points).getCenter(new THREE.Vector3());
    let tangent: number = 0;
    for (const point of points) {
      const { x, y, z }: THREE.Vector3 = point.sub(aim);
      const reach: number = Math.sqrt(x * x + z * z);
      tangent = Math.max(tangent, Math.abs(y) / (distance - reach), reach / Math.sqrt(distance * distance - reach * reach));
    }
    return { state, aim, distance: distance * tangent / ((1 - 2 * MARGIN) * lens) };
  }

  function figureOf(pose: IAutoMovieRigPose): IHumanCaptureFraming {
    const state = { root: pose.root, values: pose.values };
    let extent = extents.get(pose);
    if (!extent || !samePose(state, extent.state)) {
      const motions = motionsOf(state);
      const points: THREE.Vector3[] = [];
      for (const [bone, { corners }] of bonesOf())
        for (const corner of corners)
          points.push(corner.clone().applyMatrix4(find(motions, bone)));
      const next = extentOf(copyPose(state), points, overview);
      if (extent) extents.set(pose, next);
      extent = next;
    }
    return { centre: model.object.localToWorld(extent.aim.clone()), distance: extent.distance, overview };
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

interface IExtent {
  readonly state: IAutoMovieRigPose;
  readonly aim: THREE.Vector3;
  readonly distance: number;
}

/** Actions can be edited in place, including individual coordinates and root components. */
function copyPose({ root, values }: IAutoMovieRigPose): IAutoMovieRigPose {
  return {
    root: root && {
      position: { x: root.position.x, y: root.position.y, z: root.position.z },
      rotation: { x: root.rotation.x, y: root.rotation.y, z: root.rotation.z, w: root.rotation.w },
    },
    values: values.map(({ coordinate: { of, axis }, value }) => ({
      coordinate: axis === undefined ? { of } : { of, axis }, value,
    })),
  };
}

function samePose({ root, values }: IAutoMovieRigPose, saved: IAutoMovieRigPose): boolean {
  if (root && saved.root) {
    const { position: p, rotation: q } = saved.root;
    for (const axis of ["x", "y", "z"] as const)
      if (!Object.is(root.position[axis], p[axis]) || !Object.is(root.rotation[axis], q[axis])) return false;
    if (!Object.is(root.rotation.w, q.w)) return false;
  } else if (root !== saved.root) return false;
  return values.length === saved.values.length && values.every(({ coordinate, value }, i) => {
    const before = saved.values[i]!;
    return coordinate.of === before.coordinate.of && coordinate.axis === before.coordinate.axis && Object.is(value, before.value);
  });
}
