# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc says when to use the table and what to use instead for wheeled, floating and human movers, and names the data owner and the stride kernel that plans from it. It cites Hildebrand's two variables, touchdown phase and duty factor, and derives lead and trunk beats from the phases by his symmetrical and asymmetrical definitions. It gives the units and the Froude scaling across heights (Alexander and Jayes 1983) and marks that scaling provisional.

## @evidence contracts/development/design.md#principled-representation

One record ties a species' planting effectors, its automatic and named gaits, their clocks, transitions and ranges, and its height scaling. Phases are keyed by effector id, so the same table plants any entity's feet. Lead and beats are derived from the footfall table, not keyed on gait names, so a gait's name never changes how it is read.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The table holds only data that species measure or author. Interpolation, gait choice and the hoof clock belong to the legged locomotion law in `motions`, and the values belong to the species producers in `archetypes`. `limbs` is the one field the effector keying adds: it says which effector reads the hind values, which one a mirrored lead swaps it with, and which fore and hind form a diagonal or lateral pair.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.limbs

## @evidence contracts/development/common.md#meaningful-documentation

States that each entry gives an effector's pair and side, one fore and one hind per side, that the first is the reference foot whose phase is 0, and how side and pair give a lead's mirror and a diagonal or lateral pair.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.order

## @evidence contracts/development/common.md#meaningful-documentation

States that the speed chooses among these, ordered by least speed, that ranges may overlap and that later gaits state their change.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.explicit

## @evidence contracts/development/common.md#meaningful-documentation

Names gaits taken only on request, without a change rule, and the default of none.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.backward

## @evidence contracts/development/common.md#meaningful-documentation

Names the explicit gait taken on a backed leg, defines a horse's rein-back by the FEI judging manual, and states that a species without one does not back.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.collected

## @evidence contracts/development/common.md#meaningful-documentation

Maps each collected gait to its parent and states that it holds its fastest row above its own range.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.gaits

## @evidence contracts/development/common.md#meaningful-documentation

Requires one definition for each ordered or explicit gait.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.reference

## @evidence contracts/development/common.md#meaningful-documentation

Names the measurement height, its unit and sign, and its use as the default height of an absolute table.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.scaling

## @evidence contracts/development/common.md#meaningful-documentation

States that `absolute` keeps rows unscaled and that the rows scale when it is absent.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.hysteresis

## @evidence contracts/development/common.md#meaningful-documentation

Defines the speed band held at a change point, its unit at the reference height, its sign and why it exists.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.follow

## @evidence contracts/development/common.md#meaningful-documentation

Defines the share of the foot's travel each pair's top joint follows.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.ILimb

## @evidence contracts/development/common.md#meaningful-documentation

Describes one planting effector of the table.

## @evidence contracts/development/design.md#principled-representation

An effector's pair selects its stance, lift, fold and elevation values. Its side, with its pair, gives the limb a mirrored lead swaps it with and tells a diagonal pair from a lateral one. Both are facts of the limb, independent of any gait.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Three fields; the effector's frame and chain stay on the entity's `IAutoMovieEffector`.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.ILimb.effector

## @evidence contracts/development/common.md#meaningful-documentation

Names the effector id the entry describes.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.ILimb.pair

## @evidence contracts/development/common.md#meaningful-documentation

Names the fore or hind pair.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.ILimb.side

## @evidence contracts/development/common.md#meaningful-documentation

Names the limb's side of the body.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.IGait

## @evidence contracts/development/common.md#meaningful-documentation

Describes one gait.

## @evidence contracts/development/design.md#principled-representation

A gait owns its clock rows, its footfall table, how it is entered and the ranges it moves the trunk, head and limbs through. Readers query these together for one stride.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The pair-valued ranges share `IPair`. `elevation` is optional and replaces `lift` only where a species states swing height by landmark.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.IGait.rows

## @evidence contracts/development/common.md#meaningful-documentation

Requires a nonempty table in strictly increasing speed, and that one row admits one speed.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.IGait.phases

## @evidence contracts/development/common.md#meaningful-documentation

Defines each touchdown as a share of the stride from the reference foot, its range, its keying by effector, and the left-lead convention.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.IGait.change

## @evidence contracts/development/common.md#meaningful-documentation

Relates the rule to the gait below in `order` and names the two cases without one.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.IGait.bob

## @evidence contracts/development/common.md#meaningful-documentation

Defines the trunk's rise and fall as a share of the withers height.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.IGait.nod

## @evidence contracts/development/common.md#meaningful-documentation

Names the head's pitch in a stride.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.IGait.fold

## @evidence contracts/development/common.md#meaningful-documentation

Names the peak carpus and hock fold in each swing, in degrees.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.IGait.lift

## @evidence contracts/development/common.md#meaningful-documentation

Defines each pair's mid-swing clearance as a share of the withers height.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.IGait.elevation

## @evidence contracts/development/common.md#meaningful-documentation

Locates the swing height on the supporting cannon from fetlock to carpus or hock, and states that it replaces `lift`.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.IRow

## @evidence contracts/development/common.md#meaningful-documentation

Describes the clock at one speed.

## @evidence contracts/development/design.md#principled-representation

Period, spread and both contact times share the row's speed coordinate, so one bracket interpolates them together.

## @evidence contracts/development/design.md#minimal-and-owned-surface

`hindStance` is optional, so a species measured with equal contact keeps compact rows.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.IRow.speed

## @evidence contracts/development/common.md#meaningful-documentation

Names the unit and sign.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.IRow.stride

## @evidence contracts/development/common.md#meaningful-documentation

Defines one stride's duration, its unit and sign.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.IRow.deviation

## @evidence contracts/development/common.md#meaningful-documentation

Defines the stride time's spread, its bounds, the zero case and its use by tempo.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.IRow.stance

## @evidence contracts/development/common.md#meaningful-documentation

Defines a fore foot's contact time and its bounds.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.IRow.hindStance

## @evidence contracts/development/common.md#meaningful-documentation

Defines a hind foot's contact time, its bounds and the fallback to the fore value.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.IPair

## @evidence contracts/development/common.md#meaningful-documentation

Describes a value for each pair of limbs.

## @evidence contracts/development/design.md#principled-representation

Fold, lift, elevation and follow are each one quantity read per pair, so one record carries all of them with the field's own unit.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two fields replace four structurally identical records.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.IPair.fore

## @evidence contracts/development/common.md#meaningful-documentation

The fore pair's value, in the containing field's unit.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.IPair.hind

## @evidence contracts/development/common.md#meaningful-documentation

The hind pair's value, in the containing field's unit.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.INod

## @evidence contracts/development/common.md#meaningful-documentation

Describes the head's nod in a stride.

## @evidence contracts/development/design.md#principled-representation

A range and a closed timing choice fix both the amplitude and the footfall the nod peaks on.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two fields; the nod's curve belongs to the law.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.INod.range

## @evidence contracts/development/common.md#meaningful-documentation

Names the pitch range, its unit and sign.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.INod.timing

## @evidence contracts/development/common.md#meaningful-documentation

Defines when each of the three timings peaks.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.Change

## @evidence contracts/development/common.md#meaningful-documentation

Names the closed set of change rules.

## @evidence contracts/development/design.md#principled-representation

Each variant is one way a species states its change point: a Froude number, a mass-scaled speed, a stated speed or an overlap middle. The literal `type` discriminates them.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Each variant carries only its own parameters, and working out the point belongs to the law.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.IFroude

## @evidence contracts/development/common.md#meaningful-documentation

Gives the change speed `sqrt(Fr g h)` on the hip height and the cross-mammal values (Alexander and Jayes 1983).

## @evidence contracts/development/design.md#principled-representation

A dimensionless number scales the change point to any body by its leg length.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One number.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.IFroude.type

## @evidence contracts/development/common.md#meaningful-documentation

The literal discriminant of the Froude rule.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.IFroude.froude

## @evidence contracts/development/common.md#meaningful-documentation

Names the Froude number and its sign.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.IMass

## @evidence contracts/development/common.md#meaningful-documentation

Describes a reference animal's change speed scaled by mass to a power.

## @evidence contracts/development/design.md#principled-representation

An allometric law scales a measured change point to another body mass.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The reference speed, mass and exponent are the law's three parameters.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.IMass.type

## @evidence contracts/development/common.md#meaningful-documentation

The literal discriminant of the mass rule.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.IMass.speed

## @evidence contracts/development/common.md#meaningful-documentation

Names the reference change speed, its unit and sign.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.IMass.mass

## @evidence contracts/development/common.md#meaningful-documentation

Names the reference mass, its unit and sign.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.IMass.exponent

## @evidence contracts/development/common.md#meaningful-documentation

Names the exponent on the mass ratio.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.ISpeed

## @evidence contracts/development/common.md#meaningful-documentation

Describes a stated change speed at the reference height, inclusive, with the owner recording its provenance.

## @evidence contracts/development/design.md#principled-representation

A stated point scales with the table like every other speed.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One number.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.ISpeed.type

## @evidence contracts/development/common.md#meaningful-documentation

The literal discriminant of the stated-speed rule.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.ISpeed.speed

## @evidence contracts/development/common.md#meaningful-documentation

Names the change speed, its height, unit and sign.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.IOverlap

## @evidence contracts/development/common.md#meaningful-documentation

Describes a change at the middle of the two gaits' common range.

## @evidence contracts/development/design.md#principled-representation

The point comes from the two gaits' own rows, so it needs no parameter.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Only the discriminant.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.IOverlap.type

## @evidence contracts/development/common.md#meaningful-documentation

The literal discriminant of the overlap rule.
