# src/animals/AutoMovieArchetypeQuadrupedGait.ts#AutoMovieArchetypeQuadrupedGait.of

## @evidence contracts/development/common.md#meaningful-documentation

Identifies the returned definition and the automatic alternatives in refusal.

## @evidence contracts/development/implementation.md#principled-implementation

Looks up the supplied name in the same table that supplies all gait clocks.

## @evidence contracts/development/implementation.md#efficient-algorithms

Reads one keyed entry for the query.

# src/animals/AutoMovieArchetypeQuadrupedGait.ts#AutoMovieArchetypeQuadrupedGait.phase

## @evidence contracts/development/common.md#meaningful-documentation

Defines the touchdown fraction, default origin and mirrored lead rule.

## @evidence contracts/development/implementation.md#principled-implementation

The foot's opposite-side offset is rebased against original right-fore touchdown and wrapped to one cycle.

## @evidence contracts/development/implementation.md#efficient-algorithms

Reads one pose table and uses a fixed limb permutation on right lead.

# src/animals/AutoMovieArchetypeQuadrupedGait.ts#AutoMovieArchetypeQuadrupedGait.range

## @evidence contracts/development/common.md#meaningful-documentation

States inclusive endpoints and the equal endpoints of a point clock.

## @evidence contracts/development/implementation.md#principled-implementation

The first and last ordered clock rows determine the two speeds at the query height.

## @evidence contracts/development/implementation.md#efficient-algorithms

Reads just two endpoints and applies one height factor.

# src/animals/AutoMovieArchetypeQuadrupedGait.ts#AutoMovieArchetypeQuadrupedGait.scale

## @evidence contracts/development/common.md#meaningful-documentation

States absolute scaling and the provisional square-root height ratio.

## @evidence contracts/development/implementation.md#principled-implementation

Speed and time use the same factor, while an absolute table keeps its own scale.

## @evidence contracts/development/implementation.md#efficient-algorithms

One scaling choice and a square root produce the factor.

# src/animals/AutoMovieArchetypeQuadrupedGait.ts#AutoMovieArchetypeQuadrupedGait.timing

## @evidence contracts/development/common.md#meaningful-documentation

Defines the interpolation speed and distinguishes tempo-adjusted period from duty.

## @evidence contracts/development/implementation.md#principled-implementation

The requested finite speed and height select a closed bracket. The final period and spread must be representable. Duty uses the pre-tempo period and row-level hind fallback.

## @evidence contracts/development/implementation.md#efficient-algorithms

Traverses the ordered rows to one bracket, then interpolates its fields directly.

# src/animals/AutoMovieArchetypeQuadrupedGait.ts#AutoMovieArchetypeQuadrupedGait.BEATS

## @evidence contracts/development/common.md#meaningful-documentation

Gives the one- and two-cycle carriage values and their gait names.

# src/animals/AutoMovieArchetypeQuadrupedGait.ts#AutoMovieArchetypeQuadrupedGait.LIMBS

## @evidence contracts/development/common.md#meaningful-documentation

States that every quadruped table declares these four limbs, left fore first as the reference foot, each with its pair and side.

# src/animals/AutoMovieArchetypeQuadrupedGait.ts#AutoMovieArchetypeQuadrupedGait.IStride.gait

## @evidence contracts/development/common.md#meaningful-documentation

Identifies which catalogue clock is read.

# src/animals/AutoMovieArchetypeQuadrupedGait.ts#AutoMovieArchetypeQuadrupedGait.IStride.lead

## @evidence contracts/development/common.md#meaningful-documentation

Identifies the lead used by the phase permutation.

# src/animals/AutoMovieArchetypeQuadrupedGait.ts#AutoMovieArchetypeQuadrupedGait.ITiming.deviation

## @evidence contracts/development/common.md#meaningful-documentation

Defines the returned scaled period spread.

# src/animals/AutoMovieArchetypeQuadrupedGait.ts#AutoMovieArchetypeQuadrupedGait.ITiming.duty

## @evidence contracts/development/common.md#meaningful-documentation

Names the fore ratio and the period before tempo modulation.

# src/animals/AutoMovieArchetypeQuadrupedGait.ts#AutoMovieArchetypeQuadrupedGait.ITiming.hindDuty

## @evidence contracts/development/common.md#meaningful-documentation

Identifies when the separate hind ratio is emitted and the fallback.

# src/animals/AutoMovieArchetypeQuadrupedGait.ts#AutoMovieArchetypeQuadrupedGait.ITiming.stride

## @evidence contracts/development/common.md#meaningful-documentation

Names the returned period and both adjustments.

# src/animals/AutoMovieArchetypeQuadrupedGait.ts#AutoMovieArchetypeQuadrupedGait.LEADED

## @evidence contracts/development/common.md#meaningful-documentation

Identifies exactly the two gaits for which right lead mirrors phase.

# src/animals/AutoMovieArchetypeQuadrupedGait.ts#AutoMovieArchetypeQuadrupedGait.ClockSource

## @evidence contracts/development/common.md#meaningful-documentation

States which source records the low-level queries consume.

## @evidence contracts/development/design.md#principled-representation

A species name identifies refusals, and its admitted table supplies timing and phases.

## @evidence contracts/development/design.md#minimal-and-owned-surface

No model or ride-planning fields are needed for the clock lookups.

# src/animals/AutoMovieArchetypeQuadrupedGait.ts#AutoMovieArchetypeQuadrupedGait.Gait

## @evidence contracts/development/common.md#meaningful-documentation

Describes the closed clock vocabulary and species-specific support.

## @evidence contracts/development/design.md#principled-representation

The same gait labels index rows, phase offsets and selection rules.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Shares one vocabulary with table, clock and ride selection.

# src/animals/AutoMovieArchetypeQuadrupedGait.ts#AutoMovieArchetypeQuadrupedGait.IGait

## @evidence contracts/development/common.md#meaningful-documentation

Names a quadruped gait as the shared legged contract over this vocabulary and the four limbs.

## @evidence contracts/development/design.md#principled-representation

The instantiation binds the interface's generic gait (`IAutoMovieGaitTable.IGait`) to the four hooves or paws, so species data keeps its limb keys while the legged law reads one contract.

## @evidence contracts/development/design.md#minimal-and-owned-surface

An alias adds no field; every member is documented on the interface contract.

# src/animals/AutoMovieArchetypeQuadrupedGait.ts#AutoMovieArchetypeQuadrupedGait.IStride

## @evidence contracts/development/common.md#meaningful-documentation

Identifies the gait and lead used to read a single stride.

## @evidence contracts/development/design.md#principled-representation

The gait identifies stored phases, and lead selects the mirror when the gait has two leads.

## @evidence contracts/development/design.md#minimal-and-owned-surface

A pair of names is enough to distinguish the relevant clock and geometry order.

# src/animals/AutoMovieArchetypeQuadrupedGait.ts#AutoMovieArchetypeQuadrupedGait.ITable

## @evidence contracts/development/common.md#meaningful-documentation

Names a quadruped species' gait table as the shared legged contract and states that species producers own its values.

## @evidence contracts/development/design.md#principled-representation

The instantiation binds `IAutoMovieGaitTable` to this closed gait vocabulary and the four limbs, so species tables are checked against both closed unions.

## @evidence contracts/development/design.md#minimal-and-owned-surface

An alias adds no field; every member is documented on the interface contract.

# src/animals/AutoMovieArchetypeQuadrupedGait.ts#AutoMovieArchetypeQuadrupedGait.ITiming

## @evidence contracts/development/common.md#meaningful-documentation

Names period, spread and planted fractions at a sampled speed.

## @evidence contracts/development/design.md#principled-representation

The period and spread retain seconds while fore and optional hind duty remain dimensionless.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One optional field carries independent hind support when the bracket provides it.

# src/animals/AutoMovieArchetypeQuadrupedGait.ts#AutoMovieArchetypeQuadrupedGait.Lead

## @evidence contracts/development/common.md#meaningful-documentation

Names the two supported sides.

## @evidence contracts/development/design.md#principled-representation

A side determines whether the original leaded offsets are read or swapped.

## @evidence contracts/development/design.md#minimal-and-owned-surface

A closed pair covers the two mirrored arrangements.
