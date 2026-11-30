# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc says the sheet names links and figures but carries no motion, which law and kernels read it, the frame and units, and what each of the four variants covers, with sources.

## @evidence contracts/development/design.md#principled-representation

A union tagged by a literal `type` keeps each kinematic model's fields together, so a car can never carry a fork or a hull a column. Links are the entity's own vocabulary (`Link`). Wheel positions are read from the rig's rest pose, never repeated here. The law's admission establishes the rest: every named link exists with the joint type its role needs.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Every variant has a law branch in `AutoMovieMotionVehicle.drive` and a shipped vehicle family: cars and buses, wheelchairs and prams, bicycles and motorcycles, rowboats. Suspension and tyre numbers reuse the engine kernels' own contracts (`IAutoMovieMotionSuspension`, `IAutoMovieMotionVehicle.ITyre`). A towed variant is left out until the towing law lands.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IAckermann

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names a four-wheeled Ackermann vehicle and each field's unit, sign and default.

## @evidence contracts/development/design.md#principled-representation

Wheelbase, track and the root's distance to the rear axle are what the Ackermann closed form reads; the column, ratio and lock are what a steering wheel adds. The law refuses a bend tighter than the lock.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Suspension, road load and pedals are optional because a cart or a toy car has none; each has a law reader.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IAckermann.accelerator

## @evidence contracts/development/common.md#meaningful-documentation

The accelerator pedal, none when absent.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IAckermann.brake

## @evidence contracts/development/common.md#meaningful-documentation

The brake pedal, none when absent.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IAckermann.column

## @evidence contracts/development/common.md#meaningful-documentation

The steering column's revolute link, positive left, set to the ratio times the mean road-wheel angle.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IAckermann.lock

## @evidence contracts/development/common.md#meaningful-documentation

The column's lock in degrees to either side; a course that needs more is refused.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IAckermann.ratio

## @evidence contracts/development/common.md#meaningful-documentation

Column degrees per road-wheel degree.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IAckermann.rear

## @evidence contracts/development/common.md#meaningful-documentation

The root's distance ahead of the rear axle, half the wheelbase for a centred root.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IAckermann.resistance

## @evidence contracts/development/common.md#meaningful-documentation

The road load that keeps the accelerator pressed at a held speed, none when absent.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IAckermann.suspension

## @evidence contracts/development/common.md#meaningful-documentation

The sprung body's modes, a rigid body when absent.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IAckermann.track

## @evidence contracts/development/common.md#meaningful-documentation

The distance between the steered wheels' kingpins.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IAckermann.type

## @evidence contracts/development/common.md#meaningful-documentation

The literal selects Ackermann steering.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IAckermann.wheelbase

## @evidence contracts/development/common.md#meaningful-documentation

The distance between the axles.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IAckermann.wheels

## @evidence contracts/development/common.md#meaningful-documentation

The road wheels.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IDifferential

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names a vehicle steered by its driven wheels' speed difference.

## @evidence contracts/development/design.md#principled-representation

Only the driven axle's place and the wheels are needed: the turn centre lies on that axle's line, so each wheel's path follows in closed form.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Wheelchairs and prams have no steered wheel, so no column or knuckle field is offered.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IDifferential.rear

## @evidence contracts/development/common.md#meaningful-documentation

The root's distance ahead of the driven axle, 0 on it.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IDifferential.type

## @evidence contracts/development/common.md#meaningful-documentation

The literal selects differential steering.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IDifferential.wheels

## @evidence contracts/development/common.md#meaningful-documentation

The wheels, the driven pair included.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.ITwoWheel

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names a single-track vehicle and each field's unit, limit and effect: lean limit, tyre correction, the centre of mass's height for the countersteer, and the chain.

## @evidence contracts/development/design.md#principled-representation

Wheelbase, caster and lean are what the lean and fork closed forms read. The fork, tyre, height and chain are optional because a motorcycle has no chain and a toy bicycle no measured tyre. The law refuses a lean past the limit.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Each optional field has a law reader. A throttle is left out until a motorcycle gives a throttle link.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.ITwoWheel.caster

## @evidence contracts/development/common.md#meaningful-documentation

The steering head's caster from vertical, in [0, 90) degrees.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.ITwoWheel.chain

## @evidence contracts/development/common.md#meaningful-documentation

The pedalled drive, none for an unpowered or motor-driven vehicle.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.ITwoWheel.fork

## @evidence contracts/development/common.md#meaningful-documentation

The fork's revolute link, positive left, or none.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.ITwoWheel.height

## @evidence contracts/development/common.md#meaningful-documentation

The centre of mass's height, which turns the fork onto the contact path's curvature and gives the countersteer, with its source.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.ITwoWheel.lean

## @evidence contracts/development/common.md#meaningful-documentation

The greatest lean in degrees; a course that needs more at its speed is refused.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.ITwoWheel.rear

## @evidence contracts/development/common.md#meaningful-documentation

The root's distance ahead of the rear contact.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.ITwoWheel.tyre

## @evidence contracts/development/common.md#meaningful-documentation

The tyre profile the lean corrects for, a knife edge when absent.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.ITwoWheel.type

## @evidence contracts/development/common.md#meaningful-documentation

The literal selects a single-track vehicle.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.ITwoWheel.wheelbase

## @evidence contracts/development/common.md#meaningful-documentation

The distance between the tyre contacts.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.ITwoWheel.wheels

## @evidence contracts/development/common.md#meaningful-documentation

The road wheels.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IHull

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names a displacement hull, its support points and its oars.

## @evidence contracts/development/design.md#principled-representation

The hull's bottom points are what a ground fit floats on the water; the law refuses points no plane carries.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Oars are optional because a towed or poled boat has none.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IHull.oars

## @evidence contracts/development/common.md#meaningful-documentation

The oars, none for an unrowed hull.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IHull.samples

## @evidence contracts/development/common.md#meaningful-documentation

At least three bottom points, not on one line, in the root's rest frame.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IHull.type

## @evidence contracts/development/common.md#meaningful-documentation

The literal selects a hull.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IWheel

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names a road wheel's links, their signs and the radius.

## @evidence contracts/development/design.md#principled-representation

The spin link's rest origin is the wheel's centre, so its place comes from the rig, not a repeated number. A steer link coupled to the column is left to its coupling.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Steer and strut are optional because a rear wheel neither steers nor, on a rigid body, springs.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IWheel.radius

## @evidence contracts/development/common.md#meaningful-documentation

The rolling radius, metres.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IWheel.spin

## @evidence contracts/development/common.md#meaningful-documentation

The link it rolls on, positive forward.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IWheel.steer

## @evidence contracts/development/common.md#meaningful-documentation

The link it steers on, positive left, or none.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IWheel.strut

## @evidence contracts/development/common.md#meaningful-documentation

The prismatic link it springs on, positive toward the body, or none.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.ISuspension

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names the body's pitch, roll and heave modes and their signs.

## @evidence contracts/development/design.md#principled-representation

Each mode is the engine oscillator's own contract, so the sheet holds no second definition of frequency, damping or gradient.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Three modes are what a car body's dive, roll and heave need.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.ISuspension.heave

## @evidence contracts/development/common.md#meaningful-documentation

Heave along the root's +Y.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.ISuspension.pitch

## @evidence contracts/development/common.md#meaningful-documentation

Pitch about the root's +X, positive nose down.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.ISuspension.roll

## @evidence contracts/development/common.md#meaningful-documentation

Roll about the root's +Z, positive to the right.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IResistance

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc gives the road load as SAE J1263's quadratic coast-down model and each coefficient's unit.

## @evidence contracts/development/design.md#principled-representation

Two nonnegative coefficients state the model; the law applies it only while the vehicle moves.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The pedals read it to hold the accelerator at a steady speed and to brake only beyond the coast-down.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IResistance.drag

## @evidence contracts/development/common.md#meaningful-documentation

The aerodynamic drag per unit mass, per metre.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IResistance.rolling

## @evidence contracts/development/common.md#meaningful-documentation

The tyres' rolling resistance coefficient.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IPedal

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc says a pedal answers the tractive or braking acceleration in proportion and holds its value at a standstill.

## @evidence contracts/development/design.md#principled-representation

A link, its full travel and the acceleration a full press gives fix a proportional pedal; the hold states which of the two cited standstill practices applies.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The accelerator and the brake share the shape; the law and a driver's foot read it.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IPedal.acceleration

## @evidence contracts/development/common.md#meaningful-documentation

The acceleration or braking a full press gives.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IPedal.hold

## @evidence contracts/development/common.md#meaningful-documentation

The value held at a standstill, released when absent, with the two practices it chooses between.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IPedal.link

## @evidence contracts/development/common.md#meaningful-documentation

The pedal's link.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IPedal.travel

## @evidence contracts/development/common.md#meaningful-documentation

The link's value fully pressed.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IChain

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names the crank, the driven wheel, the selectable gears and the strike lean.

## @evidence contracts/development/design.md#principled-representation

Gears are listed, not a ratio, because a rider shifts among them; the law refuses no gear or a tooth count that is not a positive integer.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The strike lean is what lets the law freewheel a leaned corner with the outside pedal down; it is optional for a vehicle that never leans that far.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IChain.crank

## @evidence contracts/development/common.md#meaningful-documentation

The crank's link, positive forward, 0 with the left arm up.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IChain.driven

## @evidence contracts/development/common.md#meaningful-documentation

The driven wheel's spin link.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IChain.gears

## @evidence contracts/development/common.md#meaningful-documentation

The gears a rider may select, shifted to the one nearest the preferred cadence.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IChain.strike

## @evidence contracts/development/common.md#meaningful-documentation

The lean at which a bottom pedal touches the ground, past which the rider freewheels.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IGear

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names one gear's teeth.

## @evidence contracts/development/design.md#principled-representation

Two tooth counts fix the gear's development with the driven wheel's radius.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It is what a cassette and chainring offer, nothing more.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IGear.chainring

## @evidence contracts/development/common.md#meaningful-documentation

The chainring's teeth.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IGear.sprocket

## @evidence contracts/development/common.md#meaningful-documentation

The sprocket's teeth.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IOars

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names the oars' links, stroke geometry, slips, rhythm and feathering, with World Rowing's stroke phases.

## @evidence contracts/development/design.md#principled-representation

Sweep, lift and feather are separate links because a rowboat's oarlock turns about one axis and lifts about another; the arc, surface lift and clearance fix the blade's path, and the slips where it is covered.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Feathering is optional because a pinned rowboat's oars do not feather.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IOars.catch

## @evidence contracts/development/common.md#meaningful-documentation

The sweep at the catch, degrees toward the bow.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IOars.clear

## @evidence contracts/development/common.md#meaningful-documentation

The lift that clears the blade on the recovery.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IOars.feather

## @evidence contracts/development/common.md#meaningful-documentation

The links that turn each blade, 0 square, or none.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IOars.feathered

## @evidence contracts/development/common.md#meaningful-documentation

The feather links' value flat, 90 when absent.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IOars.finish

## @evidence contracts/development/common.md#meaningful-documentation

The sweep at the finish, degrees toward the stern.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IOars.lift

## @evidence contracts/development/common.md#meaningful-documentation

The links that lift each blade, degrees up from working depth.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IOars.rhythm

## @evidence contracts/development/common.md#meaningful-documentation

The drive's share of the cycle by stroke rate.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IOars.slip

## @evidence contracts/development/common.md#meaningful-documentation

The sweep the blade travels entering and leaving the water.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IOars.stroke

## @evidence contracts/development/common.md#meaningful-documentation

The distance the boat covers a stroke.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IOars.sweep

## @evidence contracts/development/common.md#meaningful-documentation

The links that sweep each oar, positive toward the catch.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IOars.touch

## @evidence contracts/development/common.md#meaningful-documentation

The lift that puts the blade at the surface.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.ISlip

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names the catch and release slips.

## @evidence contracts/development/design.md#principled-representation

Two positive sweeps measured by gate angle, as rowing biomechanics measures slips.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The law reads both to cover and uncover the blade.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.ISlip.catch

## @evidence contracts/development/common.md#meaningful-documentation

The sweep after the catch while the blade enters.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.ISlip.finish

## @evidence contracts/development/common.md#meaningful-documentation

The sweep before the finish while the blade leaves.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IRhythm

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc gives the drive's share as Kleshnev's linear rhythm in the measured range.

## @evidence contracts/development/design.md#principled-representation

A slope, an intercept and the measured range state the fit and where it holds; the law clamps the rate to the range.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It is the one cited rhythm the oars read.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IRhythm.intercept

## @evidence contracts/development/common.md#meaningful-documentation

The share at zero strokes a minute.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IRhythm.maximum

## @evidence contracts/development/common.md#meaningful-documentation

The greatest measured stroke rate.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IRhythm.minimum

## @evidence contracts/development/common.md#meaningful-documentation

The least measured stroke rate.

# src/entity/IAutoMovieVehicle.ts#IAutoMovieVehicle.IRhythm.slope

## @evidence contracts/development/common.md#meaningful-documentation

The share per stroke a minute.
