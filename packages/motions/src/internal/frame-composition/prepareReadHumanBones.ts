import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSegment,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IHumanPoseBones } from "../body-kinematics/IHumanPoseBones";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareReadAuthoredHumanDisplay } from "./prepareReadAuthoredHumanDisplay";

interface IBodyBonesDemandCache {
  readonly poseResolution: IAutoMovieMotionHumanBody["poseResolution"];
  readonly prepareBones: IAutoMovieMotionHumanBody["poseResolution"]["prepareBones"];
  readonly resolveMap: IAutoMovieMotionHumanBody["poseResolution"]["resolveMap"];
  all?: IHumanPoseBones;
  readonly byKey: Map<string, IHumanPoseBones>;
}

const BODY_BONES_DEMAND_CACHE: WeakMap<
  IAutoMovieMotionHumanBody,
  IBodyBonesDemandCache
> = new WeakMap();

/** Reuse stateless bone-demand readers across performers sharing one body. */
function readCachedPoseBones(
  body: IAutoMovieMotionHumanBody,
  requested: readonly AutoMovieHumanoidBone[] | undefined,
): IHumanPoseBones {
  let cache: IBodyBonesDemandCache | undefined =
    BODY_BONES_DEMAND_CACHE.get(body);
  if (
    cache === undefined ||
    cache.poseResolution !== body.poseResolution ||
    cache.prepareBones !== body.poseResolution.prepareBones ||
    cache.resolveMap !== body.poseResolution.resolveMap
  ) {
    cache = {
      poseResolution: body.poseResolution,
      prepareBones: body.poseResolution.prepareBones,
      resolveMap: body.poseResolution.resolveMap,
      byKey: new Map<string, IHumanPoseBones>(),
    };
    BODY_BONES_DEMAND_CACHE.set(body, cache);
  }
  if (requested === undefined) {
    if (cache.all === undefined) cache.all = preparePoseBones(body);
    return cache.all;
  }
  const key: string = requested.join(",");
  let reader: IHumanPoseBones | undefined = cache.byKey.get(key);
  if (reader === undefined) {
    reader = preparePoseBones(body, requested);
    cache.byKey.set(key, reader);
  }
  return reader;
}

/** Read a settled display's demanded bones on the same clock as its full pose. */
export function prepareReadHumanBones(
  person: IAutoMovieMotionHumanSegment.IPerson,
  requested?: readonly AutoMovieHumanoidBone[],
  resolve: ReturnType<typeof preparePoseBones> = readCachedPoseBones(
    person.performer.body,
    requested,
  ),
): (t: number) => IAutoMovieResolvedBones {
  return prepareReadAuthoredHumanDisplay(person, requested, resolve, (bones) =>
    bones.map((bone) =>
      bone === undefined
        ? undefined
        : {
            bone: bone.bone,
            localRotation: { ...bone.localRotation },
            worldRotation: { ...bone.worldRotation },
            worldPosition: { ...bone.worldPosition },
          },
    ),
  );
}
