import { AutoMovieCoreBoneIndex, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionMeetingKind,
  IAutoMovieMotionMeetingRole,
  IAutoMovieMotionMeetingTiming,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanMeetingDemand } from "../../meeting-contacts/IHumanMeetingDemand";
import { HUMAN_TARGET_DEFAULTS } from "../../reference-frames/HUMAN_TARGET_DEFAULTS";
import { readHumanVariationRange } from "../../seeded-variation/readHumanVariationRange";
import { varyAccuracy as varyHumanAccuracy } from "../variation/varyAccuracy";
import type { IMeetingContactRole } from "./IMeetingContactRole";
import { placeMeetingContact } from "./placeMeetingContact";
import { readMeetingRest } from "./readMeetingRest";

/**
 * State a contact's kind as what the film resolves once for all its roles.
 *
 * The film keeps the resolved meeting until the contact it foresees has ended,
 * so a role that starts later reads the same place. The foreseen contact comes
 * when the slowest role has aimed its hand at the contact's width.
 *
 * @param context The performer that asks.
 * @param name What tells this meeting from another of the same cast.
 * @param kind The kind's roles and timing.
 * @param sides Each role's hand, by role name.
 * @param point The stated point, for a contact that is not placed here.
 * @param path The address of the roles, for the findings.
 * @returns The demand.
 */
export function createMeetingDemand(
  context: IAutoMovieMotionHumanActionContext,
  name: string,
  kind: IAutoMovieMotionHumanMeeting.IKind,
  sides: Readonly<Record<string, AutoMovieHumanSide>>,
  point: IAutoMovieVector3 | undefined,
  path: string,
): IHumanMeetingDemand {
  function stand(role: IAutoMovieMotionMeetingRole): IMeetingContactRole {
    return {
      role,
      side: sides[role.name]!,
      contact: find(role.name).contact,
    };
  }
  function find(role: string): IAutoMovieMotionHumanMeeting.IKindRole {
    return kind.roles.find(({ name }): boolean => name === role)!;
  }
  return {
    name,
    roles: kind.roles.map(({ name }): string => name),
    contacts: Object.fromEntries(
      kind.roles.map(({ name }) => [name, HUMAN_TARGET_DEFAULTS.ahead]),
    ),
    entryBones: (
      body: IAutoMovieMotionHumanBody,
      role: string,
    ): readonly AutoMovieHumanoidBone[] => {
      const { contact }: IAutoMovieMotionHumanMeeting.IKindRole = find(role);
      return contact.type === "site"
        ? ["hips", body.surfaces.regions[contact.region].bone]
        : [`${sides[role]!}UpperArm`, `${sides[role]!}Hand`];
    },
    surfaces: (
      roles: readonly IAutoMovieMotionMeetingRole[],
    ): IAutoMovieMotionMeetingKind.ISurfaceResult => {
      const [a, b]: readonly IMeetingContactRole[] = roles.map(stand);
      const placed: ReturnType<typeof placeMeetingContact> =
        point === undefined
          ? placeMeetingContact(a!, b!, kind.amplitude ?? 0, path)
          : { success: true, value: [point, point] };
      if (!placed.success) return placed;
      return {
        ...placed,
        value: Object.fromEntries(
          [a!, b!].map(
            (
              own: IMeetingContactRole,
              i: number,
            ): [string, IAutoMovieMotionMeetingKind.ISurface] => [
              own.role.name,
              {
                point: placed.value[i]!,
                normal: readToward(own, i === 0 ? b! : a!),
              },
            ],
          ),
        ),
      };
    },
    timing: (
      role: IAutoMovieMotionMeetingRole,
      contacts: Readonly<Record<string, IAutoMovieVector3>>,
    ): IAutoMovieResult<
      IAutoMovieMotionMeetingTiming,
      IAutoMovieMotionError,
      null
    > => {
      const skill: IAutoMovieMotionHumanActionContext["skill"] =
        role.skill ?? context.skill;
      const aimed: ReturnType<typeof varyHumanAccuracy> = varyHumanAccuracy(
        context,
        {
          distance: AutoMovieCoreVector3.distance(
            readMeetingRest(stand(role)),
            contacts[role.name]!,
          ),
          target: kind.timing.width,
          skill,
        },
      );
      if (!aimed.success) return aimed;
      const { duration }: IAutoMovieMotionHumanVariation.IAccurate =
        aimed.value;
      return {
        ...aimed,
        value: {
          ready: duration,
          stroke: duration,
          relax:
            duration +
            readHumanVariationRange(skill, kind.timing.dwell.seconds),
        },
      };
    },
  };
}

/** The level direction from a role's pivot to its partner's. */
function readToward(
  own: IMeetingContactRole,
  partner: IMeetingContactRole,
): IAutoMovieVector3 {
  const [from, to]: readonly IAutoMovieVector3[] = [own, partner].map(
    ({ role, side, contact }: IMeetingContactRole): IAutoMovieVector3 =>
      role.bones[
        contact.type === "site"
          ? AutoMovieCoreBoneIndex.hips
          : AutoMovieCoreBoneIndex[`${side}UpperArm` as const]
      ]!.worldPosition,
  );
  const gap: IAutoMovieVector3 = {
    x: to!.x - from!.x,
    y: 0,
    z: to!.z - from!.z,
  };
  return AutoMovieCoreVector3.length(gap) < 1e-9
    ? AutoMovieCoreVector3.fromHeading(own.role.posture.yaw)
    : AutoMovieCoreVector3.normalize(gap);
}
