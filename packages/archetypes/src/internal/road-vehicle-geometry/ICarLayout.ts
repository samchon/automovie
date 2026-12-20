import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { CarDimension } from "./CarDimension";
import type { IAutoMovieModelAnchor } from "@automovie/interface";

import type { AutoMovieArchetypeCar } from "../../models/vehicles/land/AutoMovieArchetypeCar";

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, CarDimension>;

/**
 * A car's references: the heights and widths its dimensions state, and the
 * stations along it as faces of its own parts. Every station anchor lies on
 * the centre line at the height of the cabin floor.
 */
export interface ICarLayout {
  /** The class. */
  kind: AutoMovieArchetypeCar.Kind;

  /** The driver's side: 1 for `+X`, -1 for `-X`. */
  side: -1 | 1;

  /** The class's dimensions; those of other classes are absent. */
  d: Readonly<Record<AutoMovieArchetypeCar.Dimension, Bind<number>>>;

  /** Half the width. */
  half: Bind<number>;

  /** The front bumper's station: the front axle's and the front overhang. */
  front: Bind<number>;

  /** The cabin floor's height, the heel's rest. */
  floor: Bind<number>;

  /** The belt line's height, the doors' top edge and the windows' bottom. */
  belt: Bind<number>;

  /** The roof's height. */
  top: Bind<number>;

  /** The driver's distance from the centre line, positive to the left. */
  driver: number;

  /** The seat cushions' top. */
  cushion: Bind<number>;

  /** The pedal plane's angle from the floor, degrees. */
  pedal: Bind<number>;

  /** The stations along the car. */
  at: {
    /** The rear bumper, the floor's rear face. */
    rear: Bind<IAutoMovieModelAnchor>;

    /** The front doors' hinges, behind the front axle by a measured distance. */
    hinge: Bind<IAutoMovieModelAnchor>;

    /** The middle pillar's station, or the van partition's cargo face. */
    pillar: Bind<IAutoMovieModelAnchor>;

    /**
     * The rear of the passenger cabin: the rear pillar at the rear doors'
     * trailing edge, a pickup's cab back, a van's rear doors' inner face.
     */
    back: Bind<IAutoMovieModelAnchor>;

    /** The footwell's forward end, at the windscreen's foot. */
    firewall: Bind<IAutoMovieModelAnchor>;

    /** The front seating reference point. */
    seat: Bind<IAutoMovieModelAnchor>;
  };
}
