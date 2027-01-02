import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { AutoMovieCompilerSide, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { IWrench } from "../motion-measuring/IWrench";
import type { ILevelFrame } from "./ILevelFrame";
import type { IMassBurden } from "./IMassBurden";
import type { IMassStretch } from "./IMassStretch";
import { placeStretchContacts } from "./placeStretchContacts";
import { sumAppliedForces } from "./sumAppliedForces";

/** Read the forces and footprints once for the outlines at this centre, second and side. */
export function readPressure(
  stretch: IMassStretch,
  second: number,
  side: AutoMovieCompilerSide,
  centre: IAutoMovieVector3,
  burdens: readonly IMassBurden[],
  frame: ILevelFrame,
  placed?: (face: AutoMovieKinematicsMassSupport.IContact) => void,
): IPressure {
  const own: IAutoMovieVector3 = frame.leave(centre);
  let fixed: number = 0;
  let { force, moment }: IWrench = sumAppliedForces(
    stretch.source.applied, second, side, own,
    (push) => { fixed -= frame.enter(push).y; },
  );
  const applied: IAutoMovieVector3 = force;
  for (const burden of burdens) {
    const push: IAutoMovieVector3 = frame.leave(burden.force);
    force = AutoMovieGeometryVector3.add(force, push);
    if (!burden.place) continue;
    moment = AutoMovieGeometryVector3.add(moment, AutoMovieGeometryVector3.cross(AutoMovieGeometryVector3.subtract(frame.leave(burden.place), own), push));
    fixed -= burden.force.y;
  }
  return { own, applied, force, moment, fixed, contacts: placeStretchContacts(stretch, second, side, placed) };
}

interface IPressure extends IWrench {
  /** World centre about which the moments were read. */
  readonly own: IAutoMovieVector3;
  /** Applied force before adding the carried groups, in world axes. */
  readonly applied: IAutoMovieVector3;
  /** Downward force in newtons at places that do not move with the centre. */
  readonly fixed: number;
  readonly contacts: readonly AutoMovieKinematicsMassSupport.IContact[];
}
