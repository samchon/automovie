---
name: domains
description: Gives values their units, frames, clocks, missing-value meanings and identity, and describes operations, edits and prepared readers.
---

# Domains

- State the unit, reference frame, sign convention and clock of every field, such as film seconds, local seconds, a local phase or a sample index. State which clock each side of a rate belongs to, and what a rotation carries into what.
- Where a value or rate can differ on the two sides of an instant, let the reader name the side.
- Document separately what an absent field, `null` and an empty list mean. Never let one of them stand for both "none" and "not measured".

## Identity

A reference resolves by a stable declared identifier that two siblings cannot share, never by display text. Reordering independent siblings leaves references intact.

Carry the authored source location on each authored node, so every diagnostic can point back at the text that produced it. Address each occurrence of a definition by its path and its iteration at every enclosing repeat.

## Operations

Describe each authored operation by its intent, parameters and references. Keep solver steps, optimization decisions, callbacks and stores out of the AST. State when the compiler reads an external observation, and which effects still run when a result is not requested.

## Prepared readers

Declare the interval a reader covers, what it returns outside it, its response to an infinite bound, and which snapshot it holds after an edit or a failed preparation.

Add a member that saves a consumer work only when a consumer uses it, and state its equivalence to the plain read. A member that certifies a property over an interval, such as a prop staying at rest, must supply the reads it requires where it has no proof, so the consumer never guesses a sampling schedule.
