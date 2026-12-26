import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeCar } from "../../models/vehicles/land/AutoMovieArchetypeCar";
import type { CarDimension } from "./CarDimension";
import type { ICarBuild } from "./ICarBuild";
import type { ICarLooks } from "./ICarLooks";
import type { ICarTraits } from "./ICarTraits";

/**
 * A car's references: the heights and widths its dimensions state, its wheel
 * arches, and the stations along it. Every station anchor lies on the centre
 * line at the height of the cabin floor.
 */
export interface ICarLayout {
  /** What its body has. */
  body: ICarTraits;

  /** The driver's side: 1 for `+X`, -1 for `-X`. */
  side: -1 | 1;

  /** The car's dimensions; those of parts that its body lacks are absent. */
  d: Readonly<Record<AutoMovieArchetypeCar.Dimension, Bind<number>>>;

  /** What the car is built to beside its dimensions. */
  build: ICarBuild;

  /** The looks of its parts. */
  looks: ICarLooks;

  /** Half the width. */
  half: Bind<number>;

  /** The cabin floor's height, the heel's rest. */
  floor: Bind<number>;

  /** The belt line's height, the doors' top edge and the windows' bottom. */
  belt: Bind<number>;

  /** The roof's height. */
  top: Bind<number>;

  /** The driver's distance from the centre line, positive to the left. */
  driver: Bind<number>;

  /** The front passenger's distance from the centre line, positive to the left. */
  passenger: Bind<number>;

  /** The seat cushions' top. */
  cushion: Bind<number>;

  /** The pedal plane's angle from the floor, degrees. */
  pedal: Bind<number>;

  /** The room every wheel arch leaves round its wheel. */
  arch: {
    /** The half round's radius: the wheel's and its clearance. */
    radius: Bind<number>;

    /** The half round's centre: the axle at full bump, above the floor. */
    height: Bind<number>;

    /** The top of the wheelhouse over the half round. */
    crown: Bind<number>;

    /** The axles' places along the car. */
    front: Bind<number>;
    rear: Bind<number>;

    /** The wheelhouses' inner faces, from the centre line. */
    inside: Readonly<Record<"front" | "rear", Bind<number>>>;
  };

  /** Places along the car, from the middle of the wheelbase. */
  z: {
    /** The front bumper: the front axle's and the front overhang. */
    front: Bind<number>;

    /** The panel over the bumper, behind its front by what the lenses stand out. */
    nose: Bind<number>;

    /** The rear panel's outer face, ahead of the car's end by what stands out from it. */
    rear: Bind<number>;

    /** The front doors' hinges. */
    hinge: Bind<number>;

    /** The front doors' end: the middle pillar, or the cabin's end behind a single row. */
    pillar: Bind<number>;

    /** The cabin's end: the rear pillar, or a partition's rear face. */
    cab: Bind<number>;

    /** The roof's end: the cabin's, or a load room's rear doors' inner face. */
    back: Bind<number>;

    /** The rearmost hinged side door's trailing edge. */
    doorEnd: Bind<number>;
  };

  /** The stations along the car. */
  at: {
    /** The rear panel's outer face. */
    rear: Bind<IAutoMovieModelAnchor>;

    /** The front doors' hinges, behind the front axle by a measured distance. */
    hinge: Bind<IAutoMovieModelAnchor>;

    /** The front doors' end: the middle pillar, or the cabin's end behind a single row. */
    pillar: Bind<IAutoMovieModelAnchor>;

    /** The cabin's end: the rear pillar, or a partition's rear face. */
    cab: Bind<IAutoMovieModelAnchor>;

    /** The roof's end: the cabin's, or a load room's rear doors' inner face. */
    back: Bind<IAutoMovieModelAnchor>;

    /** The rearmost hinged side door's trailing edge. */
    doorEnd: Bind<IAutoMovieModelAnchor>;

    /** The footwell's forward end, at the windscreen's foot. */
    firewall: Bind<IAutoMovieModelAnchor>;

    /** The front seating reference point. */
    seat: Bind<IAutoMovieModelAnchor>;

    /** The rear bench's seating reference point, where there is a second row. */
    rearSeat: Bind<IAutoMovieModelAnchor>;
  };
}

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, CarDimension>;
