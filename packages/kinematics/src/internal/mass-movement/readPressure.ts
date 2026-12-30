import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { AutoMovieCompilerSide, IAutoMovieVector3 as Vector } from "@automovie/interface";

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
  centre: Vector,
  burdens: readonly IMassBurden[],
  frame: ILevelFrame,
): IPressure {
  const own: Vector = frame.leave(centre);
  let fixed: number = 0;
  let { force, moment }: IWrench = sumAppliedForces(
    stretch.source.applied, second, side, own,
    (push) => { fixed -= frame.enter(push).y; },
  );
  const applied: Vector = force;
  for (const burden of burdens) {
    const push: Vector = frame.leave(burden.force);
    force = V.add(force, push);
    if (!burden.place) continue;
    moment = V.add(moment, V.cross(V.subtract(frame.leave(burden.place), own), push));
    fixed -= burden.force.y;
  }
  return { own, applied, force, moment, fixed, contacts: placeStretchContacts(stretch, second, side) };
}

interface IPressure extends IWrench {
  /** World centre about which the moments were read. */
  readonly own: Vector;
  /** Applied force before adding the carried groups, in world axes. */
  readonly applied: Vector;
  /** Downward force in newtons at places that do not move with the centre. */
  readonly fixed: number;
  readonly contacts: readonly AutoMovieKinematicsMassSupport.IContact[];
}
