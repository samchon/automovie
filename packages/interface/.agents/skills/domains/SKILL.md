---
name: domains
description: Gives values their units, frames, clocks, missing-value meanings and identity.
---

# Domains

## Quantities

When related contracts use different units for one quantity, such as millimetre stations on a section chart and metre positions on a model, name or document each field so the two cannot be confused. A conversion then happens at one visible boundary.

State the reference frame of every position, direction and rotation, and the sign convention of every signed quantity. Name what a rotation carries into what, such as a child's anchor frame into its parent's.

## Time

Name the clock of every time field: film seconds, local seconds, a local phase or a sample index. A time without its clock is converted twice or not at all. State which clock each side of a scale or rate belongs to, such as local seconds per film second.

Where a value or rate can differ on the two sides of an instant, let the reader name the side it approaches from. State what a two-sided read returns there, such as an undefined rate at a kink.

## Missing values

Document separately what an absent field, `null` and an empty list mean wherever a contract admits more than one of them. An absent output selection can request every output, a `null` bound can leave a range open and an empty list can state that no choice exists. Never let one of them stand for both "none" and "not measured".

## Identity

Separate identity from display text. A diagnostic can print a name, but a reference resolves by an identifier that two siblings cannot share.

Carry the authored source location on each authored node, so every diagnostic can point back at the text that produced it. A definition used several times has one source location and many occurrences. Address each occurrence by its path and its iteration at every enclosing repeat, so a shared calculation keeps separate events and findings.

Use stable declared identifiers for references across families. Keep positional paths internal to the compiler. A source-line edit updates the reported location without changing a physical value. Reordering two independent siblings must leave the references to both intact.
