import type { IAutoMovieHumanPreparedSkin, IAutoMovieResolvedBone } from "@automovie/interface";
import * as THREE from "three";

import { listLinkParents } from "../../internal/skin-rig/listLinkParents";
import { AutoMovieHumanoidBoneParents } from "../../kinematics/skeleton/AutoMovieHumanoidBoneParents";
import type { IHumanCaptureBone } from "./IHumanCaptureBone";

/**
 * Measure how much skin each bone of one person moves.
 *
 * The weights tell it, so a picture of a hand or a knee is as large as the hand
 * or the knee of the person that is drawn. What a link that only carries skin moves counts for
 * the bone that it hangs on.
 *
 * @param rest The links of the empty pose.
 */
export function measureHumanCaptureBones(
  { bodyMesh: { positions, skin }, model }: Pick<IAutoMovieHumanPreparedSkin, "bodyMesh" | "model">,
  rest: readonly IAutoMovieResolvedBone[],
): ReadonlyMap<string, IHumanCaptureBone> {
  if (!skin) throw new Error("A capture needs a body whose skin follows its bones.");
  const parents: ReadonlyMap<string, string | null> = listLinkParents(model.rig!.rig);
  const names: readonly string[] = skin.joints.map((joint: string): string => {
    let name: string = joint;
    for (let next = parents.get(name); next && !(name in AutoMovieHumanoidBoneParents); next = parents.get(name)) name = next;
    return name;
  });
  const found: ReadonlyMap<string, IFound> = new Map(rest.filter(({ bone }) => bone in AutoMovieHumanoidBoneParents).map(({ bone, worldPosition: p, worldRotation: q }) => {
    const joint: THREE.Vector3 = new THREE.Vector3(p.x, p.y, p.z);
    const out: THREE.Matrix4 = new THREE.Matrix4().compose(joint, new THREE.Quaternion(q.x, q.y, q.z, q.w), new THREE.Vector3(1, 1, 1));
    return [bone, { joint, out, into: out.clone().invert(), box: new THREE.Box3(), fold: 0 }];
  }));

  const influences: number = skin.influences ?? 4;
  const shares: Map<string, number> = new Map();
  const [point, own]: [THREE.Vector3, THREE.Vector3] = [new THREE.Vector3(), new THREE.Vector3()];
  for (let vertex: number = 0; 3 * vertex < positions.length; ++vertex) {
    shares.clear();
    let most: string | undefined;
    for (let slot: number = vertex * influences; slot < (vertex + 1) * influences; ++slot) {
      const weight: number = skin.weights[slot]!;
      if (weight <= 0) continue;
      const name: string = names[skin.boneIndices[slot]!]!;
      shares.set(name, (shares.get(name) ?? 0) + weight);
      if (most === undefined || shares.get(name)! > shares.get(most)!) most = name;
    }
    point.set(positions[3 * vertex]!, positions[3 * vertex + 1]!, positions[3 * vertex + 2]!);
    const largest = most === undefined ? 0 : shares.get(most)!;
    for (const [name, share] of shares) {
      const bone: IFound | undefined = found.get(name);
      if (bone && share === largest)
        bone.box.expandByPoint(own.copy(point).applyMatrix4(bone.into));
      if (bone !== undefined && share >= SHARED && (shares.get(parents.get(name) ?? "") ?? 0) >= SHARED)
        bone.fold = Math.max(bone.fold, point.distanceTo(bone.joint));
    }
  }
  return new Map([...found].map(([name, { joint, out, box, fold }]): [string, IHumanCaptureBone] => {
    const corners: THREE.Vector3[] = box.isEmpty() ? [joint] : [0, 1, 2, 3, 4, 5, 6, 7].map((i): THREE.Vector3 => new THREE.Vector3(
      (i & 1 ? box.max : box.min).x, (i & 2 ? box.max : box.min).y, (i & 4 ? box.max : box.min).z,
    ).applyMatrix4(out));
    // Without shared skin the joint folds none, and its picture shows what the bone moves.
    return [name, { joint, corners, fold: fold || Math.max(...corners.map((corner) => corner.distanceTo(joint))) }];
  }));
}

interface IFound {
  readonly joint: THREE.Vector3;
  readonly out: THREE.Matrix4;
  readonly into: THREE.Matrix4;
  readonly box: THREE.Box3;
  fold: number;
}

/** The least share of a vertex by which a bone and its parent both move it visibly. */
const SHARED: number = 0.25;
