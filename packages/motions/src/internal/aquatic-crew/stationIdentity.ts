import type { IAutoMovieMotionHumanAquaticCrew } from "@automovie/interface";

/** Copy the station identity away from its admission inputs. */
export function stationIdentity({
  performer,
  seat,
  leftFoot,
  rightFoot,
  leftGrip,
  rightGrip,
  leftBlade,
  rightBlade,
}: IAutoMovieMotionHumanAquaticCrew.IStation): IAutoMovieMotionHumanAquaticCrew.IStationIdentity {
  return {
    performer,
    seat,
    leftFoot,
    rightFoot,
    leftGrip,
    rightGrip,
    leftBlade,
    rightBlade,
  };
}
