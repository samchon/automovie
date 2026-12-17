# Domains

## Quantities

When related contracts use different units for one quantity, such as millimetre stations on a section chart and metre positions on a model, name or document each field so the two cannot be confused. A conversion then happens at one visible boundary.

State the reference frame of every position, direction and rotation, and the sign convention of every signed quantity. Name what a rotation carries into what, such as a child's anchor frame into its parent's.

## Time

Name the clock of every time field: film seconds, a local phase or a sample index. A time without its clock is converted twice or not at all.

## Identity

Separate identity from display text. A diagnostic can print a name, but a reference resolves by an identifier that two siblings cannot share.

Carry the authored source location on each authored node, so every diagnostic can point back at the text that produced it.
