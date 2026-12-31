import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieModelReader,
  IAutoMovieResult,
  IAutoMovieRig,
  IAutoMovieSkinRig,
} from "@automovie/interface";

import { AutoMovieGeometryRigidTransform } from "../../math/algebra/AutoMovieGeometryRigidTransform";
import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import { familyFinding } from "../family/familyFinding";
import { mergeMeshes } from "../mesh-building/mergeMeshes";
import { transformMesh } from "../mesh-building/transformMesh";
import { realizeGeometry } from "../primitive-meshing/realizeGeometry";
import { linkBones } from "../rig-pose/linkBones";
import { prepareRigPoser } from "../rig-pose/prepareRigPoser";
import type { IPartWearer } from "./IPartWearer";

/** Place the drawing once at rest. Each rigid vertex follows exactly its compiled link. */
export function preparePartWearer(
  input: Pick<IAutoMovieGeometryPartCompiled, "features" | "links" | "rootLink">,
  scene: IAutoMovieModel,
  rig: IAutoMovieRig,
  surface?: string,
): IAutoMovieResult<IPartWearer, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null> {
  const selected = surface === undefined ? undefined : new Set(input.features.filter(
    ({ source, partId }) => partId === surface || source.path.slice(1).join("/") === surface,
  ).map(({ partId }) => partId));
  const members = selected ? scene.parts.filter(({ id }) => selected.has(id)) : scene.parts;
  if (!members.length || (selected && members.length !== 1))
    return refuse("Name one active mesh by its relative occurrence path.");
  const binding: IAutoMovieSkinRig = {
    rig, root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
  const poser = prepareRigPoser(binding);
  const rest = linkBones(poser.rig, poser.rest.frames);
  const frames = Object.fromEntries(rest.map((bone) =>
    [bone.bone, AutoMovieGeometryRigidTransform.bone(bone)]));
  const joints = rest.map(({ bone }) => bone);
  const palette = new Map(joints.map((name, index) => [name, index]));
  const boneIndices: number[] = [];
  const meshes: IAutoMovieMesh[] = [];
  const link = (id: string): string => input.links[id] === input.rootLink ? joints[0]! : input.links[id]!;
  for (const part of members) {
    const slot = palette.get(link(part.id));
    if (slot === undefined) return refuse(`The surface ${part.id} has no carrier link.`);
    const mesh = realizeGeometry(part.geometry).mesh;
    if (mesh.skin) return refuse(`The surface ${part.id} has a separate skin binding.`);
    const placed = part.transform ? transformMesh(mesh, part.transform) : mesh;
    meshes.push(placed);
    for (let i = 0; i < placed.positions.length; i += 3) boneIndices.push(slot);
  }
  const shape = meshes.length === 1 ? meshes[0]! : mergeMeshes(meshes);
  const mesh: IAutoMovieMesh = {
    ...shape,
    indices: shape.indices ?? Array.from({ length: boneIndices.length }, (_, i) => i),
    skin: { influences: 1, joints, boneIndices, weights: new Array<number>(boneIndices.length).fill(1) },
  };
  const first = members[0]!;
  const skin = first.id;
  // The carrying part retains every skin row. Other materials draw their own
  // triangles on the corresponding rigid links, once each.
  const drawn = meshes.length === 1 ? mesh : {
    ...mesh, indices: meshes[0]!.indices ?? Array.from(
      { length: meshes[0]!.positions.length / 3 }, (_, i) => i,
    ),
  };
  const parts: IAutoMovieModelPart[] = [];
  for (const part of scene.parts) {
    if (part === first)
      parts.push({ ...part, attachedBone: null, transform: null, geometry: { type: "mesh", mesh: drawn } });
    else {
      const name = link(part.id);
      const frame = frames[name];
      if (!frame) return refuse(`The drawing ${part.id} has no carrier link.`);
      const local = AutoMovieGeometryRigidTransform.prepareRelative(frame)({
        position: part.transform?.translation ?? binding.root.position,
        rotation: part.transform?.rotation ?? binding.root.rotation,
      });
      parts.push({ ...part, attachedBone: name, transform: {
        translation: local.position, rotation: local.rotation,
        scale: part.transform?.scale ?? { x: 1, y: 1, z: 1 },
      } });
    }
  }
  return {
    success: true,
    value: { mesh, rest, frames, skin, model: { ...scene, parts, rig: binding } },
  };

  function refuse(reason: string): IAutoMovieResult.IFailure<null, ReturnType<typeof finding>> {
    return { success: false, value: null, errors: [finding(reason)] };
  }
  function finding(reason: string) {
    return familyFinding("partModel.wearer", "reference", ["root", "part", "wearerSurface"],
      surface ?? null, reason, "Select an active rigid surface in this assembly.");
  }
}
