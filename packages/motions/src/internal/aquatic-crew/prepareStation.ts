import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanAquaticCrew,
  IAutoMovieMotionSlot,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareScullSeatPoint } from "../aquatic-ensemble/prepare-scull-station/prepareScullSeatPoint";
import type { Links } from "./Links";
import type { SiteRead } from "./SiteRead";
import type { StationRead } from "./StationRead";

/** Bind the seven sites of one station to the prepared world link slots. */
export function prepareStation(
  station: IAutoMovieMotionHumanAquaticCrew.IStationIdentity,
  bind: (
    site: string,
    kind: IAutoMovieAffordance["kind"],
    role?: IAutoMovieMotionSlot.Role,
  ) => SiteRead,
  waterline: number,
): StationRead {
  const seat: SiteRead = bind(station.seat, "seat", "seat");
  const seatPoint: ReturnType<typeof prepareScullSeatPoint> =
    prepareScullSeatPoint(seat.depth);
  const leftFoot: SiteRead = bind(station.leftFoot, "surface");
  const rightFoot: SiteRead = bind(station.rightFoot, "surface");
  const leftGrip: SiteRead = bind(station.leftGrip, "handle", "grip");
  const rightGrip: SiteRead = bind(station.rightGrip, "handle", "grip");
  const leftBlade: SiteRead = bind(station.leftBlade, "surface");
  const rightBlade: SiteRead = bind(station.rightBlade, "surface");
  function blade(
    frame: IAutoMovieRigidTransform,
  ): IAutoMovieMotionHumanAquaticCrew.IBlade {
    return { frame, inWater: frame.position.y < waterline };
  }
  return (links: Links): IAutoMovieMotionHumanAquaticCrew.IStationFrame => {
    const sitting: IAutoMovieRigidTransform = seat.frame(links);
    return {
      seat: sitting,
      seatPoint: seatPoint(sitting.position, sitting.rotation),
      leftFoot: leftFoot.frame(links),
      rightFoot: rightFoot.frame(links),
      leftGrip: leftGrip.frame(links),
      rightGrip: rightGrip.frame(links),
      leftBlade: blade(leftBlade.frame(links)),
      rightBlade: blade(rightBlade.frame(links)),
    };
  };
}
