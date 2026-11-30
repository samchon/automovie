# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.IConveyorProps

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names the conveyor's entity, placement, kind, closed band path, band link, incline, pitch, rated speed, direction, epoch and rails, each with its unit and frame.

## @evidence contracts/development/design.md#principled-representation

One band travel moves every tread, so treads and rails cannot drift. The law admits the speed and incline against EN 115-1 for the kind, and the path against the engine conveyor.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Escalators and moving walkways are the shipped conveyors; rails are optional for a walkway without them.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.IConveyorProps.band

## @evidence contracts/development/common.md#meaningful-documentation

The prismatic link carrying the working run, valued by the band's travel.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.IConveyorProps.direction

## @evidence contracts/development/common.md#meaningful-documentation

The path's way (1) or against it (-1).

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.IConveyorProps.entity

## @evidence contracts/development/common.md#meaningful-documentation

The fixture's entity.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.IConveyorProps.epoch

## @evidence contracts/development/common.md#meaningful-documentation

The second each station holds the tread it names.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.IConveyorProps.incline

## @evidence contracts/development/common.md#meaningful-documentation

The working run's inclination, degrees.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.IConveyorProps.kind

## @evidence contracts/development/common.md#meaningful-documentation

Escalator or walkway, which sets the speed's bound.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.IConveyorProps.path

## @evidence contracts/development/common.md#meaningful-documentation

The band's closed path through the treads, working run first.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.IConveyorProps.pitch

## @evidence contracts/development/common.md#meaningful-documentation

The step or pallet pitch, metres.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.IConveyorProps.placement

## @evidence contracts/development/common.md#meaningful-documentation

Its world placement.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.IConveyorProps.rails

## @evidence contracts/development/common.md#meaningful-documentation

The handrails, none when absent.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.IConveyorProps.speed

## @evidence contracts/development/common.md#meaningful-documentation

The rated band speed, metres per second.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.IRail

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names a handrail above the tread under it, at the band's speed as EN 115-1 couples them.

## @evidence contracts/development/design.md#principled-representation

An offset and a height from the tread place it; the law refuses rails that share a name.

## @evidence contracts/development/design.md#minimal-and-owned-surface

A hand on the rail reads exactly this point.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.IRail.height

## @evidence contracts/development/common.md#meaningful-documentation

Its height above the tread's top centre.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.IRail.name

## @evidence contracts/development/common.md#meaningful-documentation

Its name, unique among the rails.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.IRail.offset

## @evidence contracts/development/common.md#meaningful-documentation

Its lateral offset, +X left.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.IConveyor

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names the running conveyor's plan and its tread and rail readers, their frames and failures.

## @evidence contracts/development/design.md#principled-representation

The plan carries the band link's travel and the tread cycle. A tread or rail frame depends on a station, which no entity pose can name, so the readers return it.

## @evidence contracts/development/design.md#minimal-and-owned-surface

A rider standing on a tread and a hand on a rail are the two readers.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.IConveyor.plan

## @evidence contracts/development/common.md#meaningful-documentation

The fixture's plan.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.IConveyor.rail

## @evidence contracts/development/common.md#meaningful-documentation

A rail's point above a station's tread at a second, refused for an unknown rail.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.IConveyor.success

## @evidence contracts/development/common.md#meaningful-documentation

The true literal marks a running conveyor.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.IConveyor.tread

## @evidence contracts/development/common.md#meaningful-documentation

The level tread holding a station at the epoch, at a second.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.ISwingProps

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names the swing's hanger, pendulum length, first turning point, epoch and pumping, with the source.

## @evidence contracts/development/design.md#principled-representation

The turning points follow from the start, the pumps and the increment in closed form; the law refuses a length that is not positive, a start at 60 degrees or more, an increment outside [0, 15) and more pumps than half swings.

## @evidence contracts/development/design.md#minimal-and-owned-surface

These are the playground swing's existing parameters.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.ISwingProps.entity

## @evidence contracts/development/common.md#meaningful-documentation

The swing frame's entity.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.ISwingProps.epoch

## @evidence contracts/development/common.md#meaningful-documentation

The second of the first turning point.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.ISwingProps.halves

## @evidence contracts/development/common.md#meaningful-documentation

Half swings after it.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.ISwingProps.hanger

## @evidence contracts/development/common.md#meaningful-documentation

The revolute link valued by the swing angle, positive toward +Z.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.ISwingProps.increment

## @evidence contracts/development/common.md#meaningful-documentation

The amplitude each pumped half swing adds, in [0, 15) degrees.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.ISwingProps.length

## @evidence contracts/development/common.md#meaningful-documentation

Pivot to the seated centre of mass.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.ISwingProps.placement

## @evidence contracts/development/common.md#meaningful-documentation

Its world placement.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.ISwingProps.pumps

## @evidence contracts/development/common.md#meaningful-documentation

The first half swings pumped.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.ISwingProps.start

## @evidence contracts/development/common.md#meaningful-documentation

The angle at the first turning point, in (-60, 60).

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.IElevatorProps

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names the car, landings, rated ride, doors, door time and trips, each with its unit.

## @evidence contracts/development/design.md#principled-representation

Trips name landings by index, so a car is always at a landing between them. The law refuses landing indices outside the list, rated caps or door times that are not positive, and a trip that starts before the previous trip's doors are open.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Doors are optional for a goods lift without them.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.IElevatorProps.car

## @evidence contracts/development/common.md#meaningful-documentation

The car's prismatic link along +Y.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.IElevatorProps.doorTime

## @evidence contracts/development/common.md#meaningful-documentation

Seconds to open or shut.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.IElevatorProps.doors

## @evidence contracts/development/common.md#meaningful-documentation

The doors, none when absent.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.IElevatorProps.entity

## @evidence contracts/development/common.md#meaningful-documentation

The elevator's entity.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.IElevatorProps.landing

## @evidence contracts/development/common.md#meaningful-documentation

The landing the car stands at before the first trip.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.IElevatorProps.landings

## @evidence contracts/development/common.md#meaningful-documentation

The car's height at each landing.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.IElevatorProps.placement

## @evidence contracts/development/common.md#meaningful-documentation

Its world placement.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.IElevatorProps.rated

## @evidence contracts/development/common.md#meaningful-documentation

The rated speed, acceleration and jerk of the car's S-curve.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.IElevatorProps.trips

## @evidence contracts/development/common.md#meaningful-documentation

The trips in film-second order.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.IRated

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names the car's rated limits and units.

## @evidence contracts/development/design.md#principled-representation

They are the seven-segment profile's three caps.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The engine's jerk-limited profile reads exactly these.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.IRated.acceleration

## @evidence contracts/development/common.md#meaningful-documentation

Metres per second squared.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.IRated.jerk

## @evidence contracts/development/common.md#meaningful-documentation

Metres per second cubed.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.IRated.speed

## @evidence contracts/development/common.md#meaningful-documentation

Metres per second.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.IDoor

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names an elevator door's link and open value.

## @evidence contracts/development/design.md#principled-representation

A link and its open value; 0 is shut, and the law moves it on the minimum-jerk share.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Sliding and hinged doors both fit.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.IDoor.link

## @evidence contracts/development/common.md#meaningful-documentation

The door's prismatic or revolute link.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.IDoor.open

## @evidence contracts/development/common.md#meaningful-documentation

Its value open.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.ITrip

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names a trip's target landing and start, and what happens through it.

## @evidence contracts/development/design.md#principled-representation

A landing index and a start second; the ride's end follows from the caps.

## @evidence contracts/development/design.md#minimal-and-owned-surface

A call to a floor is exactly this.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.ITrip.start

## @evidence contracts/development/common.md#meaningful-documentation

The second the doors begin to shut.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.ITrip.to

## @evidence contracts/development/common.md#meaningful-documentation

The landing ridden to.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.ISuccess

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names a fixture's plan.

## @evidence contracts/development/design.md#principled-representation

The `success` literal discriminates the result.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The entity plan is all a reader needs.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.ISuccess.plan

## @evidence contracts/development/common.md#meaningful-documentation

The plan.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.ISuccess.success

## @evidence contracts/development/common.md#meaningful-documentation

The true literal marks a planned fixture.

# src/motion/IAutoMovieMotionFixture.ts#IAutoMovieMotionFixture.IFailure

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc says why a fixture cannot run as authored.

## @evidence contracts/development/design.md#principled-representation

It reuses the course's failure shape.

## @evidence contracts/development/design.md#minimal-and-owned-surface

No second refusal shape is added.
