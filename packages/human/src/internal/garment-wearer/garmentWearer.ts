import type {
  IAutoMovieGarmentSection, IAutoMovieGarmentWearer, IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSkinInstance, IAutoMovieResolvedBone, IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieHumanGarmentWearer as Wearer } from "../../generation/body/measurement/AutoMovieHumanGarmentWearer";
import { readPreparedMeshBuffers } from "../skin-rig/archive/readPreparedMeshBuffers";
import { garmentWearerSection } from "./garmentWearerSection";
import { refuseGarmentWearer } from "./refuseGarmentWearer";

export function garmentWearer(skin: IAutoMovieHumanPreparedSkin): Wearer.Result<Wearer.IBinding> {
  const data: ReturnType<typeof readPreparedMeshBuffers> = readPreparedMeshBuffers(skin.bodyMesh);
  const positions: ArrayLike<number> = data?.positions ?? skin.bodyMesh.positions;
  const indices: ArrayLike<number> | null = data?.indices ?? skin.bodyMesh.indices;
  if (!indices || !indices.length || indices.length % 3 || positions.length !== skin.coordinates.length)
    return refuseGarmentWearer("bodyMesh",positions.length,"Expected an indexed skin with source coordinates.");
  // A wrist or digit can cross the waist plane without belonging to the torso.
  const allowed: boolean[] = skin.owners.map((name: string): boolean =>
    /^(?:trunk|(?:band\.)?(?:leg|breast)|root\.arm)(?:\.mirror)?$/u.test(name));
  function joints(bones: readonly IAutoMovieResolvedBone[]): IAutoMovieGarmentWearer["joints"] {
    return Object.fromEntries(bones.map((bone: IAutoMovieResolvedBone): [string,IAutoMovieVector3] =>
      [bone.bone,{...bone.worldPosition}]));
  }
  const {physicalVertices} = skin.bodyMesh;
  const neutral: IAutoMovieGarmentWearer = {
    positions,indices,joints:joints(skin.restBones),
    ...(physicalVertices === undefined ? {} : {physicalVertices}),
    accepts:(i: number): boolean => allowed[skin.coordinates[i*3]!] === true,
  };
  return {success:true,value:{
    neutral,
    section:(center: IAutoMovieVector3): Wearer.Result<IAutoMovieGarmentSection> => garmentWearerSection(neutral,center),
    pose(instance: IAutoMovieHumanSkinInstance, revision: number): Wearer.Result<IAutoMovieGarmentWearer> {
      if (instance.disposed || instance.prepared !== skin || revision !== instance.poseRevision)
        return refuseGarmentWearer("poseRevision",revision,"Disposed, stale or unrelated pose.");
      const posed: Float64Array = instance.positions().slice();
      if (posed.length !== positions.length || !posed.every(Number.isFinite))
        return refuseGarmentWearer("positions",posed.length,"Invalid posed vertex field.");
      return {success:true,value:{...neutral,positions:posed,joints:joints(instance.resolvedBones())}};
    },
  }};
}
