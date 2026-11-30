import type { IAutoMovieMotionFixture } from "@automovie/interface";

import { fixtureConveyor } from "./internal/fixtureConveyor";
import { fixtureElevator } from "./internal/fixtureElevator";
import { fixtureSwing } from "./internal/fixtureSwing";

/**
 * Fixture laws: an escalator or moving walkway running, a playground swing
 * pumped, an elevator riding its trips, each as its installed entity's pose
 * over film seconds.
 *
 * Every law is closed form. A conveyor's treads ride the engine's conveyor
 * (`AutoMovieEngineMotionConveyor`) at one band travel, so treads and handrails
 * never drift apart, as EN 115-1 couples them. A swing's half swings run
 * between their turning points. An elevator's car rides the seven-segment
 * S-curve (`AutoMovieEngineMotionProfile`, `jerk-limited`) between landings,
 * and its doors open and shut on the minimum-jerk profile.
 */
export namespace AutoMovieMotionFixture {
  /**
   * Run a conveyor at its rated speed.
   *
   * The band's travel at a film second is `direction · speed · (seconds −
   * epoch)`: the band link's value, and the travel every tread rides. A tread
   * stays level. A handrail point is `offset` across and `height` above the
   * tread under it, moving with it. The plan publishes the `tread` cycle, one
   * turn per pitch of travel, and never settles. The rated speed is admitted
   * against EN 115-1: an escalator inclined at most 30 degrees runs at most
   * 0.75 m/s, one up to 35 degrees at most 0.5 m/s, and none steeper; a moving
   * walkway is inclined at most 12 degrees and runs at most 0.75 m/s (KONE,
   * Escalator planning guide, section 5.4).
   *
   * @param props The fixture, its band, speed, direction and rails.
   * @returns The running conveyor, or a refusal: a speed that is not positive
   *   or exceeds its bound, an incline past its kind's, a pitch that is not
   *   positive, a band link the rig lacks or that is not prismatic, rails that
   *   share a name, or a path with no loop.
   */
  export function conveyor<Link extends string>(
    props: IAutoMovieMotionFixture.IConveyorProps<Link>,
  ):
    | IAutoMovieMotionFixture.IConveyor<Link>
    | IAutoMovieMotionFixture.IFailure {
    return fixtureConveyor(props);
  }
  /**
   * Swing a pumped playground swing.
   *
   * The seat is a simple pendulum of the hanging length to the seated centre of
   * mass, with angular frequency `ω = sqrt(g / length)`. Each half swing runs
   * from one turning point to the next on a cosine whose ends are those points,
   * `θ = (a + b) / 2 + ((a − b) / 2) cos(ω τ)`, so the seat is still at each
   * turning point and its path stays smooth while the amplitude grows. A pumped
   * half swing ends one increment wider than it began, capped at 59 degrees;
   * the rest keep their amplitude. The hanger's value is the swing angle. The
   * plan publishes the `swing` cycle, one turn per two half swings, and a
   * `turn<k>` instant at each turning point after the first.
   *
   * @param props The frame, its hanger, the pendulum and the pumping.
   * @returns The plan, or a refusal: a hanger the rig lacks or that is not
   *   revolute, a length that is not positive, a start at 60 degrees or more,
   *   or an increment outside `[0, 15)`, or more pumps than half swings.
   */
  export function swing<Link extends string>(
    props: IAutoMovieMotionFixture.ISwingProps<Link>,
  ): IAutoMovieMotionFixture.ISuccess<Link> | IAutoMovieMotionFixture.IFailure {
    return fixtureSwing(props);
  }
  /**
   * Ride an elevator through its trips.
   *
   * Each trip shuts the doors from `start` over `doorTime`, then rides the car
   * from its landing to the trip's on the rated S-curve, whose end follows from
   * the distance and the caps, then opens the doors over `doorTime`; they stay
   * open until the next trip. Doors move on the minimum-jerk profile. A trip to
   * the landing the car stands at only shuts and reopens its doors. The
   * instants are `shut<k>`, `depart<k>`, `arrive<k>` and `open<k>` for the k-th
   * trip from 1.
   *
   * @param props The elevator, its landings, ride, doors and trips.
   * @returns The plan, or a refusal: a car link the rig lacks or that is not
   *   prismatic, a door link that is neither prismatic nor revolute, a landing
   *   index outside the landings, a rated cap or door time that is not
   *   positive, or a trip that starts before the previous trip's doors are
   *   open.
   */
  export function elevator<Link extends string>(
    props: IAutoMovieMotionFixture.IElevatorProps<Link>,
  ): IAutoMovieMotionFixture.ISuccess<Link> | IAutoMovieMotionFixture.IFailure {
    return fixtureElevator(props);
  }
}
