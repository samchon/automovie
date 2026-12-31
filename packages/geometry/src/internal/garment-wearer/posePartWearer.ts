import type {
  IAutoMovieCompilerModel,
  IAutoMovieCompilerRegistry,
  IAutoMovieGarmentRing,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryRigidTransform } from "../../math/algebra/AutoMovieGeometryRigidTransform";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import { familyFinding } from "../family/familyFinding";
import { linkBones } from "../rig-pose/linkBones";
import { prepareRigPoser } from "../rig-pose/prepareRigPoser";
import { prepareSkinMesh } from "../skinning/prepareSkinMesh";
import type { IPartWearer } from "./IPartWearer";

/** Transform the ring and its longitudinal line by the link of its nearest admitted surface vertex. */
export function posePartWearer(
  { mesh, rest, frames, model, skin }: IPartWearer,
  rings: Readonly<Record<string, IAutoMovieGarmentRing>>,
  { stance, draw }: IAutoMovieCompilerModel.IWearer,
): IAutoMovieResult<IAutoMovieModelProducts.IWearer, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null> {
  const indices = mesh.indices!;
  const rig = model.rig!;
  const pose = stance?.length ? prepareRigPoser(rig) : undefined;
  const inspection = pose && pose.inspect({ root: null, values: stance! });
  if (inspection?.faults.length)
    return { success: false, value: null, errors: inspection.faults.map((fault) =>
      familyFinding("partModel.wearer", fault.reason === "name" ? "reference" : "range",
        ["stance"], fault.reason === "root" ? null : fault.coordinate.of,
        `The carrier pose has a ${fault.reason} fault.`, "Choose a coordinate and value admitted by this rig.")) };
  const bones = pose && inspection ? linkBones(pose.rig, inspection.place().frames) : rest;
  const joints = new Map(bones.map(({ bone, worldPosition }) => [bone, worldPosition]));
  for (const joint of rig.rig.joints ?? []) {
    const point = joints.get(joint.child);
    if (point) joints.set(joint.id, point);
  }
  for (const [name, control] of Object.entries(rig.rig.controls ?? {})) {
    const point = joints.get(control.target);
    if (point && !joints.has(name)) joints.set(name, point);
  }
  const moved = pose ? Object.fromEntries(Object.entries(rings).map(([id, ring]) => {
    const anchor = ring.points[0]!;
    let nearest = Infinity, row = 0;
    function visit(index: number): void {
      const start = index * 3;
      const distance = AutoMovieGeometryVector3.distance(anchor, {
        x: mesh.positions[start]!, y: mesh.positions[start + 1]!, z: mesh.positions[start + 2]!,
      });
      if (distance < nearest) {
        nearest = distance;
        row = index;
      }
    }
    if (ring.faces?.length)
      for (const face of ring.faces) for (let i = 0; i < 3; ++i) visit(indices[face * 3 + i]!);
    else for (let i = 0; i < mesh.positions.length / 3; ++i) visit(i);
    const slot = mesh.skin!.boneIndices[row]!;
    const before = frames[rest[slot]!.bone]!;
    const after = AutoMovieGeometryRigidTransform.bone(bones[slot]!);
    const local = AutoMovieGeometryRigidTransform.prepareLocalPoint(before);
    const place = AutoMovieGeometryRigidTransform.preparePoint(after);
    const move = (p: IAutoMovieVector3): IAutoMovieVector3 => place(local(p));
    const direction = AutoMovieGeometryRigidTransform.prepareLocalDirection(before)(ring.front);
    return [id, { ...ring, line: ring.line.map(move), points: ring.points.map(move),
      front: AutoMovieGeometryRigidTransform.prepareDirection(after)(direction) }];
  })) : rings;
  return {
    success: true,
    value: {
      positions: pose ? prepareSkinMesh(mesh, rest)(bones) : mesh.positions,
      indices, joints: Object.fromEntries(joints), rings: moved, skin,
      ...(mesh.physicalVertices && { physicalVertices: mesh.physicalVertices }),
      ...(!pose && { frames }),
      ...(draw && { drawing: { model, skin } }),
    },
  };
}
