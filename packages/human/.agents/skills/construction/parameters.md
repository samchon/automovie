# Parameters and formulas

Resolve every body dimension from body parameters. A body parameter is a trait in which people differ, or a [measurement](measurements.md#define-the-observation). Every other dimension follows from the parameters by a relation whose coefficients are the same for every person and have a recorded [basis](../research/SKILL.md#basis).

A number that holds only for the body it was taken from is [hardcoded](../../../../../.agents/skills/development/implementation.md#design-and-implementation), such as the points of a section or an offset between two landmarks. Multiplying a stored section by a parameter only resizes that body. When other parameters break a form, refine the relation.

Keep the reference body's values in a preset, passed through the same parameters as any other person's. Points recovered from a mesh serve only for comparison.

Build both sides from one law with independent measurements.
