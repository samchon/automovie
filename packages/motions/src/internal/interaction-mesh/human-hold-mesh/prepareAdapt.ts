import { AutoMovieCoreBoneIndex, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanInteractionMesh,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_BODY_FIT_TOLERANCE } from "../../body-fit/HUMAN_BODY_FIT_TOLERANCE";
import { ZERO } from "../../reference-frames/ZERO";
import { HUMAN_HOLD_MESH_LIMBS } from "../HUMAN_HOLD_MESH_LIMBS";
import { humanInteractionMeshAdapt } from "../humanInteractionMeshAdapt";
import type { IAnchor as IHumanHoldMeshAnchor } from "./IAnchor";
import type { IContact as IHumanHoldMeshContact } from "./IContact";
import type { ILink } from "./ILink";

/**
 * Fix the target bodies and joint pairs before adapting a key pose.
 *
 * @param to The target bodies, in the same order as the key poses.
 * @param contacts The pose's contacts, by role slot and joint.
 * @param anchors Fixed joints, by role slot and joint.
 * @returns The adapter of a key pose into the same frame as the key.
 */
export function prepareAdapt(
  to: readonly IAutoMovieMotionHumanBody[],
  contacts: readonly IHumanHoldMeshContact[],
  anchors?: readonly IHumanHoldMeshAnchor[],
): (
  key: readonly IAutoMovieMotionHumanMeeting.IMeshKey[],
) => IAutoMovieResult<readonly IAutoMovieMotionHumanMeeting.IMeshRole[], IAutoMovieMotionError, null> {
  const links: readonly (readonly ILink[])[] = to.map(
    (body: IAutoMovieMotionHumanBody): readonly ILink[] =>
      body.skeleton.bones.flatMap((bone): ILink[] => {
        if (bone.parent === null) return [];
        const from: number = AutoMovieCoreBoneIndex[bone.bone];
        const to: number = AutoMovieCoreBoneIndex[bone.parent];
        return [
          {
            from,
            to,
            length: AutoMovieCoreVector3.length(
              AutoMovieCoreVector3.subtract(body.rest[from]!, body.rest[to]!),
            ),
          },
        ];
      }),
  );
  return (
    key: readonly IAutoMovieMotionHumanMeeting.IMeshKey[],
  ): IAutoMovieResult<readonly IAutoMovieMotionHumanMeeting.IMeshRole[], IAutoMovieMotionError, null> => {
    const points: IAutoMovieVector3[] = [];
    // Each role's joints' places among the points, by bone index.
    const index: readonly (readonly (number | undefined)[])[] = key.map(
      (
        k: IAutoMovieMotionHumanMeeting.IMeshKey,
      ): readonly (number | undefined)[] => {
        const own: (number | undefined)[] = [];
        for (const { bone } of k.body.skeleton.bones) {
          const resolved: IAutoMovieResolvedBone | undefined =
            k.bones[AutoMovieCoreBoneIndex[bone]];
          if (resolved === undefined) continue;
          own[AutoMovieCoreBoneIndex[bone]] = points.length;
          points.push(resolved.worldPosition);
        }
        return own;
      },
    );
    const bones: IAutoMovieMotionHumanInteractionMesh.IBone[] = [];
    links.forEach((own: readonly ILink[], role: number): void => {
      for (const { from, to: parent, length } of own) {
        const a: number | undefined = index[role]![from];
        const b: number | undefined = index[role]![parent];
        if (a !== undefined && b !== undefined)
          bones.push({ from: a, to: b, length });
      }
    });
    // A reference pose with its original contacts and bone lengths already
    // satisfies the mesh. Only adapted roles consume the points, so there
    // is no need to tetrahedralize an unchanged pose.
    const unchanged: boolean =
      points.length >= 4 && anchors === undefined &&
      contacts.every(({ offset }): boolean => offset === undefined) &&
      key.every(({ body }, role: number): boolean => body === to[role]) &&
      bones.every(({ from, to: parent, length }): boolean =>
        length > 0 &&
        Math.abs(AutoMovieCoreVector3.distance(points[from]!, points[parent]!) - length)
          <= HUMAN_BODY_FIT_TOLERANCE,
      );
    const adapted: ReturnType<typeof humanInteractionMeshAdapt> | undefined =
      unchanged ? undefined : humanInteractionMeshAdapt({
        reference: points,
        bones,
        contacts: contacts.map(
          (
            { a, b, offset }: IHumanHoldMeshContact,
          ): IAutoMovieMotionHumanInteractionMesh.IContact => {
            const first: number = at(a.role, a.bone);
            const second: number = at(b.role, b.bone);
            return {
              a: first,
              b: second,
              offset:
                offset ??
                AutoMovieCoreVector3.subtract(points[first]!, points[second]!),
            };
          },
        ),
        ...(anchors === undefined
          ? {}
          : {
              anchors: anchors.map(
                (
                  { role, bone, point }: IHumanHoldMeshAnchor,
                ): IAutoMovieMotionHumanInteractionMesh.IAnchor => ({
                  index: at(role, bone),
                  point,
                }),
              ),
            }),
      });
    if (adapted?.success === false) return adapted;
    const solved: readonly IAutoMovieVector3[] = adapted?.value.points ??
      points;
    return { ...adapted, success: true, value: key.map(
      (
        own: IAutoMovieMotionHumanMeeting.IMeshKey,
        role: number,
      ): IAutoMovieMotionHumanMeeting.IMeshRole => {
        const joints: (IAutoMovieVector3 | undefined)[] = [];
        for (const { bone } of own.body.skeleton.bones)
          if (own.bones[AutoMovieCoreBoneIndex[bone]] !== undefined)
            joints[AutoMovieCoreBoneIndex[bone]] =
              solved[at(role, bone)]!;
        const limbs: IAutoMovieMotionHumanPosture["limbs"] = {};
        for (const [limb, end, middle] of HUMAN_HOLD_MESH_LIMBS) {
          const point: IAutoMovieVector3 | undefined =
            joints[AutoMovieCoreBoneIndex[end]];
          const bend: IAutoMovieVector3 | undefined =
            joints[AutoMovieCoreBoneIndex[middle]];
          if (point !== undefined && bend !== undefined)
            limbs[limb] = { point, bend };
        }
        return {
          joints,
          shift: AutoMovieCoreVector3.subtract(
            joints[AutoMovieCoreBoneIndex.hips] ?? ZERO,
            own.bones[AutoMovieCoreBoneIndex.hips]?.worldPosition ?? ZERO,
          ),
          limbs,
        };
      },
    ) };

    function at(role: number, bone: AutoMovieHumanoidBone): number {
      return index[role]![AutoMovieCoreBoneIndex[bone]]!;
    }
  };
}
