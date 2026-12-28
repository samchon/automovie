---
name: domains
description: Specifies units, frames, clocks, demand, ordering, missing-value meanings, identity, prepared readers and contract verification.
---

# Domains

- State each field's unit, reference frame, sign convention and clock, such as film seconds, local seconds, a local phase or a sample index. Identify the clocks on both sides of a rate and the source and destination of each rotation.
- Where a value or rate can differ on the two sides of an instant, let the reader name the side.
- Document separately what an absent field, `null` and an empty list mean. Never let one of them stand for both "none" and "not measured".
- Describe an authored operation by its intent, parameters and references, never by solver steps, optimization decisions, callbacks or stores.
- Separate demand options that preserve exact values on read outputs (such as horizon, output selection and report selection) from options that relax accuracy (such as coarser tolerance), and represent uncomputed outputs explicitly so downstream continuations never mistake a rest pose for a computed state.
- When a contract breaks conflicts or ties by list order, state that order rule explicitly; never claim order independence where list position decides the outcome.
- Carry every state required across a staging join (such as engagement state or continuation history) in the join contract, keeping structural rig identity separate from optional drawing measurements.
- Never expose untyped `object` fields or private diagnostic ledgers in a published contract.
- Give any opaque solver resume state in a compiled contract a branded handle with an explicit format version.

## Identity

- Resolve references by declared identifiers unique among siblings. Never use display text or list position. Reordering independent siblings must preserve references and results.
- Carry the authored source location on each authored node, so that a diagnostic can point at it.
- Address each occurrence of a definition by its path and its iteration at every enclosing repeat.

## Prepared readers

- Declare the interval a reader covers, what it returns outside it, its response to an infinite bound, and which snapshot it holds after an edit or a failed preparation.
- Add a member to save work only if a consumer uses it. State its equivalence to the plain read.
- When a reader cannot prove a property over an interval, such as a prop staying at rest, its certification member must supply the required reads. The consumer never guesses a sampling schedule.

## Verification

This package has no runtime tests, and the type check cannot detect a changed unit, frame, clock, demand meaning, missing-value meaning or failure policy. Trace every producer and reader of any changed contract field and verify both semantics and operation counts in the suite of the package that computes it.
