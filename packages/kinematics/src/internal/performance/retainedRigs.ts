import { AutoMovieGeometryBoneIndex as Index, AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type { AutoMovieHumanModel } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieBodyMeasure,
  IAutoMovieModelProducts,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResolvedBones,
  IAutoMoviePhysicalProfile,
  IAutoMovieSkeleton,
  IAutoMoviePose,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IStepClock } from "../human-step-over/IStepClock";
import type { IBodyGeometry } from "./IBodyGeometry";

export const retainedRigs: unique symbol = Symbol("retainedRigs");

export interface IRig {
  readonly airborne?: readonly Reader.IAction["interval"][];
  readonly steps?: readonly { action: Reader.IAction; clock: IStepClock }[];
  readonly measures?: ReadonlyMap<keyof IAutoMovieBodyMeasure, number>;
  readonly stature?: number;
  readonly hipHeight?: number;
  readonly human?: boolean;
  readonly skeleton?: IAutoMovieSkeleton;
  readonly resolve?: (pose: IAutoMoviePose) => IAutoMovieResolvedBones;
  readonly geometry?: IBodyGeometry;
  readonly segments?: IAutoMovieModelProducts.IHumanSegments;
  readonly profile?: IAutoMoviePhysicalProfile;
  readonly parents: ReadonlyMap<Bone, Bone | null>;
  readonly sites: ReadonlyMap<string, { bone: Bone; frame: Frame }>;
  readonly display?: ReturnType<typeof AutoMovieHumanModel.prepareDisplay>;
}

export type Rigs = ReadonlyMap<string, IRig>;

function isBone(name: string): name is Bone {
  return Object.hasOwn(Index, name);
}

export function rigSite(
  rig: IRig,
  bones: IAutoMovieResolvedBones,
  name: string,
): Frame | undefined {
  const site = rig.sites.get(name);
  const bone = site ? bones[Index[site.bone]] : isBone(name) ? bones[Index[name]] : undefined;
  if (!bone) return undefined;
  const frame = { position: bone.worldPosition, rotation: bone.worldRotation };
  return site ? Rigid.prepareCompose(frame)(site.frame) : frame;
}

export function projectPolygon(
  rig: IRig, root: Frame, bones: IAutoMovieResolvedBones,
): Reader.ISubject["polygon"] {
  if (!rig.display) return null;
  const world = Rigid.prepareCompose(root);
  return rig.display.posed(bones.map((bone) => {
    if (!bone) return undefined;
    const pose = world({ position: bone.worldPosition, rotation: bone.worldRotation });
    return { ...bone, worldPosition: pose.position, worldRotation: pose.rotation };
  }));
}

export function rigsOf(reader: Reader): Rigs | undefined {
  const bound: Reader & { readonly [retainedRigs]?: Rigs } = reader;
  return bound[retainedRigs];
}
