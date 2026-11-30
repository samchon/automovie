# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.Key

## @evidence contracts/development/common.md#meaningful-documentation

The comment groups the keys by the mechanism that reads them and says what each group's values mean: contact tolerances, the reach recourse and margin, clearance margins, partner and hand-over timing, give dynamics, grip timing and widths, placing, lifting and carrying, part driving, stepping and footwork, balance, the trunk's inclination and twist shares, the crouch, gaze shares and timing, a traced surface's rate limits, a key's hold, repeated strokes, riding, strike contact and impact, and secondary motion.

## @evidence contracts/development/design.md#principled-representation

A closed union lets the entry table be total over the keys and makes a misspelt key a compile error. A mechanism adds its key as an additive member.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The union names only defaults a mechanism of the authoring owners reads. Their values live in the runtime owner `AutoMovieMotionHumanDefaults`.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.Unit

## @evidence contracts/development/common.md#meaningful-documentation

The comment names each unit, with empty for a share, a ratio or a ladder.

## @evidence contracts/development/design.md#principled-representation

A closed unit union keeps to the authoring units of the shared conventions (metres, metres per second, metres per second squared, seconds, seconds per degree, degrees, hertz and kilograms) and rejects any other spelling.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The union lists only the units today's keys are stated in.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.Recourse

## @evidence contracts/development/common.md#meaningful-documentation

The comment says that the rungs are tried in order until the goal is within reach, and what each rung does.

## @evidence contracts/development/design.md#principled-representation

The rungs are a closed union, so the default ladder `reach.recourse` and an act's override name the same four recourses the reach owner implements.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The rung is declared here because the ladder is a default's value; the reach owner implements each rung.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.Value

## @evidence contracts/development/common.md#meaningful-documentation

The comment says that a value is a number in its entry's unit, or the recourse ladder for `reach.recourse`.

## @evidence contracts/development/design.md#principled-representation

The one non-numeric default, the ladder, is typed as its own list of rungs rather than encoded in a number or a string.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The union holds exactly the two value forms today's keys need.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.IEntry

## @evidence contracts/development/common.md#meaningful-documentation

The comment says that an entry carries a value, its unit, its source and how it scales.

## @evidence contracts/development/design.md#principled-representation

The value, its unit and its provenance travel together, so no entry can be stated without saying where it comes from.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The entry holds only what a reader needs to use and audit the value. The table of entries belongs to the runtime owner.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.IEntry.key

## @evidence contracts/development/common.md#meaningful-documentation

The field names the key the entry states.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.IEntry.value

## @evidence contracts/development/common.md#meaningful-documentation

The field states the value in the entry's unit, at the scaling's reference where a scaling is declared.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.IEntry.unit

## @evidence contracts/development/common.md#meaningful-documentation

The field names the unit of the value.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.IEntry.source

## @evidence contracts/development/common.md#meaningful-documentation

The field says where the value comes from.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.IEntry.scaling

## @evidence contracts/development/common.md#meaningful-documentation

The field says how the value scales with the occurrence, and that the value is used as stated when absent.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.Source

## @evidence contracts/development/common.md#meaningful-documentation

The comment says that a basis is a derivation from the body or a measurement, a study, or a pending measurement.

## @evidence contracts/development/design.md#principled-representation

A tagged union separates the three bases, so a ratchet can count provisional entries and a report can state each value's basis without parsing text.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The three variants are the bases the supervisor's report requires: derived, cited and provisional.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.IDerived

## @evidence contracts/development/common.md#meaningful-documentation

The comment says that the value is derived from the body or a measurement, and the field's examples show how a formula is named.

## @evidence contracts/development/design.md#principled-representation

A derivation is its own variant, so a body-scaled or computed value is not passed off as a study's figure.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The variant carries only the formula's name; the computation belongs to the runtime owner.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.IDerived.type

## @evidence contracts/development/common.md#meaningful-documentation

The literal tags the derived variant.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.IDerived.formula

## @evidence contracts/development/common.md#meaningful-documentation

The field names the formula and what it reads, with two examples.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.IDerived.from

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the list names the defaults the derivation read, in the formula's order, and when it is empty.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.ICited

## @evidence contracts/development/common.md#meaningful-documentation

The comment says that the value is taken from a study.

## @evidence contracts/development/design.md#principled-representation

A cited value carries its citation in a field of its own, which the review and the generated defaults page read directly.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The variant holds only the citation.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.ICited.type

## @evidence contracts/development/common.md#meaningful-documentation

The literal tags the cited variant.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.ICited.citation

## @evidence contracts/development/common.md#meaningful-documentation

The field names the author, the year and the table or figure the value is read from.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.IProvisional

## @evidence contracts/development/common.md#meaningful-documentation

The comment says that the value is pending a measurement.

## @evidence contracts/development/design.md#principled-representation

A provisional value must name what would settle it, so an unsourced number stays visible instead of hiding in a law.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The variant holds only the missing measurement.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.IProvisional.type

## @evidence contracts/development/common.md#meaningful-documentation

The literal tags the provisional variant.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.IProvisional.missing

## @evidence contracts/development/common.md#meaningful-documentation

The field names the measurement that would settle the value.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.Scaling

## @evidence contracts/development/common.md#meaningful-documentation

The comment says that a scaling relates the value to the occurrence.

## @evidence contracts/development/design.md#principled-representation

A tagged union lets a further scaling join as an additive variant.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The two variants are the scalings today's entries use: with the body, and with a load's mass.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.IBody

## @evidence contracts/development/common.md#meaningful-documentation

The comment says that the value scales with the body it is read for, as a length scales with stature relative to the reference body it was measured on.

## @evidence contracts/development/design.md#principled-representation

The body scaling is a variant without data, because the body comes from the occurrence's context.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The variant holds only its tag.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.IBody.type

## @evidence contracts/development/common.md#meaningful-documentation

The literal tags the body variant.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.ILoad

## @evidence contracts/development/common.md#meaningful-documentation

The comment says that the value is linear in a load's mass between two measured points and clamped at both ends with each end's value.

## @evidence contracts/development/design.md#principled-representation

Two measured points state the scaling as the source reports it, for example a shared hold measured from 0.09 kg to 1.8 kg, with no fitted formula.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The variant holds only the two points.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.ILoad.type

## @evidence contracts/development/common.md#meaningful-documentation

The literal tags the load variant.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.ILoad.from

## @evidence contracts/development/common.md#meaningful-documentation

The field gives the lighter measured point.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.ILoad.to

## @evidence contracts/development/common.md#meaningful-documentation

The field gives the heavier measured point.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.IPoint

## @evidence contracts/development/common.md#meaningful-documentation

The comment says that the point is one measured point of a load scaling.

## @evidence contracts/development/design.md#principled-representation

The mass and the value are named fields in their own units, not a positional pair.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The point holds only the mass and the value measured at it.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.IPoint.mass

## @evidence contracts/development/common.md#meaningful-documentation

The field gives the load's mass in kilograms.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.IPoint.value

## @evidence contracts/development/common.md#meaningful-documentation

The field gives the value at that mass in the entry's unit.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.IValue

## @evidence contracts/development/common.md#meaningful-documentation

The comment says that this is what a mechanism asks for when it reads a default.

## @evidence contracts/development/design.md#principled-representation

The load is an optional input that only load-scaled entries read, so a reader of any other key passes the key alone.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The request carries the key and the one occurrence input a scaling needs. The body comes from the context the reader already has.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.IValue.key

## @evidence contracts/development/common.md#meaningful-documentation

The field names the key asked for.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.IValue.load

## @evidence contracts/development/common.md#meaningful-documentation

The field gives the load's mass in kilograms for an entry scaled by load, and says that other entries ignore it.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.IValued

## @evidence contracts/development/common.md#meaningful-documentation

The comment says that the result is the value for this occurrence plus the use the reading command adds to its part.

## @evidence contracts/development/design.md#principled-representation

Returning the use with the value makes reporting a consumption part of reading it, so no command can use a default without reporting it.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The result holds only the value and its use.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.IValued.value

## @evidence contracts/development/common.md#meaningful-documentation

The field gives the value used, in the entry's unit, after its scaling and any override.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.IValued.use

## @evidence contracts/development/common.md#meaningful-documentation

The field gives the consumption the command reports.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.INumbered

## @evidence contracts/development/common.md#meaningful-documentation

The comment says that the result is a numeric default as the number reader returns it, and that every key but the recourse ladder reads this way.

## @evidence contracts/development/design.md#principled-representation

A reader that refuses the one list-valued key gives every numeric consumer a number by type, with no cast at the call site, while keeping the use beside the value as `IValued` does.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The result holds only the number and its use.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.INumbered.value

## @evidence contracts/development/common.md#meaningful-documentation

The field gives the number used, in the entry's unit, after its scaling and any override.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.INumbered.use

## @evidence contracts/development/common.md#meaningful-documentation

The field gives the consumption the command reports.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.IUse

## @evidence contracts/development/common.md#meaningful-documentation

The comment says that a use is one consumption as a plan reports it, one entry per fact, and that it reads alone without the entry table.

## @evidence contracts/development/design.md#principled-representation

The use carries its value's unit and basis, so the defaults report states each fact with its basis and the generated defaults page reads the same records.

## @evidence contracts/development/design.md#minimal-and-owned-surface

A use records the key, the value with its unit, its basis and whether an override replaced the entry: what a reviewer needs to audit a plan's numbers.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.IUse.key

## @evidence contracts/development/common.md#meaningful-documentation

The field names the key consumed.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.IUse.value

## @evidence contracts/development/common.md#meaningful-documentation

The field gives the value used, in the use's unit.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.IUse.unit

## @evidence contracts/development/common.md#meaningful-documentation

The field gives the entry's unit.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.IUse.source

## @evidence contracts/development/common.md#meaningful-documentation

The field gives this value's basis: the entry's source, the override's citation, or the derivation that scaled it.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.IUse.overridden

## @evidence contracts/development/common.md#meaningful-documentation

The field says whether the act's override replaced the entry.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.IOverride

## @evidence contracts/development/common.md#meaningful-documentation

The comment says that an override is a law's replacement of one default, justified by a citation.

## @evidence contracts/development/design.md#principled-representation

The citation is part of the override's shape, so a law cannot change a default without saying why.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The override holds only the key, the replacement value and its citation.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.IOverride.key

## @evidence contracts/development/common.md#meaningful-documentation

The field names the key overridden.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.IOverride.value

## @evidence contracts/development/common.md#meaningful-documentation

The field gives the value the act uses instead, in the entry's unit.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.IOverride.citation

## @evidence contracts/development/common.md#meaningful-documentation

The field gives the citation that justifies the override, and says that it is never empty.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.IOverrides

## @evidence contracts/development/common.md#meaningful-documentation

The comment says that this is an act's set of overrides.

## @evidence contracts/development/design.md#principled-representation

The overrides are one list in the act's command props, each key at most once, so an act states every replacement in one place.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The props hold only the list.

# src/motion/IAutoMovieMotionHumanDefault.ts#IAutoMovieMotionHumanDefault.IOverrides.overrides

## @evidence contracts/development/common.md#meaningful-documentation

The field lists the overrides, each key at most once.
