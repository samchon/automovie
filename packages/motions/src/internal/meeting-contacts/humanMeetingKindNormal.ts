import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanMeetingKindMet } from "./IHumanMeetingKindMet";

/**
 * The outward normal of a role's contact, its partner's pivot giving the floor
 * direction it faces.
 */
export function humanMeetingKindNormal(own: IHumanMeetingKindMet, partner: IHumanMeetingKindMet): IAutoMovieVector3 {
  const from: IAutoMovieVector3 = own.declared.pivot(own.role).point;
  const other: IAutoMovieVector3 = partner.declared.pivot(partner.role).point;
  const flat: IAutoMovieVector3 = {
    x: other.x - from.x,
    y: 0,
    z: other.z - from.z,
  };
  return own.declared.facing(
    AutoMovieEngineVector3.length(flat) < 1e-9
      ? {
          x: Math.sin((own.role.posture.yaw * Math.PI) / 180),
          y: 0,
          z: Math.cos((own.role.posture.yaw * Math.PI) / 180),
        }
      : AutoMovieEngineVector3.normalize(flat),
  );
}
