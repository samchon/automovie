import type { AutoMovieHumanoidBone } from "@automovie/interface";
import * as THREE from "three";

import type { IHumanCaptureAction } from "./IHumanCaptureAction";
import type { IHumanCaptureBodyRegion } from "./IHumanCaptureBodyRegion";
import type { IHumanCaptureContactPose } from "./IHumanCaptureContactPose";
import type { IHumanCaptureFraming } from "./IHumanCaptureFraming";
import { humanCaptureSphereDistance } from "./humanCaptureSphereDistance";
import { requireHumanCaptureJoint } from "./requireHumanCaptureJoint";

/**
 * Frame a joint or a terminal chain in its posed location. A close-up
 * centred on a wrist or ankle alone can lose the ends of the digits.
 * Each caller borrows the framing until the next placement.
 */
export function prepareHumanCaptureRegion(): (
  bones: Bones,
  action: IHumanCaptureAction,
  region: Focus,
) => IHumanCaptureFraming {
  const centre: THREE.Vector3 = new THREE.Vector3();
  let box: THREE.Box3 | undefined;
  let source: Bones | undefined;
  let last: IHumanCaptureAction | undefined;
  let focus: Focus | undefined;
  const framing: IHumanCaptureFraming = { centre, distance: 0 };
  return function frame(
    bones: Bones,
    action: IHumanCaptureAction,
    region: Focus,
  ): IHumanCaptureFraming {
    if (source === bones && last === action && focus === region) return framing;
    let primary: AutoMovieHumanoidBone;
    let distance: number;
    let landmarks: readonly AutoMovieHumanoidBone[] | undefined;
    if ("centre" in region) {
      primary = region.centre;
      distance = region.distance;
      if (region.span) landmarks = region.bones;
    } else [primary, distance, ...landmarks] = region;
    requireHumanCaptureJoint(bones, primary).getWorldPosition(centre);
    if (landmarks?.length) {
      box ??= new THREE.Box3();
      box.makeEmpty().expandByPoint(centre);
      for (const bone of landmarks)
        if (bone !== primary)
          box.expandByPoint(requireHumanCaptureJoint(bones, bone).getWorldPosition(centre));
      distance =
        Math.max(distance, humanCaptureSphereDistance(box.getSize(centre).length() / 2));
      box.getCenter(centre);
    }
    source = bones;
    last = action;
    focus = region;
    framing.distance = distance;
    return framing;
  };
}
type Focus = IHumanCaptureBodyRegion | NonNullable<IHumanCaptureContactPose["closeup"]>;

type Bones = ReadonlyMap<AutoMovieHumanoidBone, THREE.Object3D>;
