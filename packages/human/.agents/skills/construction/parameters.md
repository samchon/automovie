# Parameters and formulas

A body parameter is a trait in which people differ, or a [measurement](#measurements). Every other dimension follows from the parameters by a law whose coefficients are the same for every person and have a recorded [basis](../research/SKILL.md#basis).

- Write a law with few terms, each a named bone, muscle, pad or layer of tissue. A long fit to one body reproduces that body alone.
- Give a part its own input when people still differ in it after the measures the law already reads, such as the ear. Scale one shared form where they hardly do, such as a finger.
- The points of a section or an offset between two landmarks, taken from one body, are [hardcoded](../../../../../.agents/skills/development/implementation.md#design). Multiplying them by a parameter only resizes that body.
- When other parameters break a form, refine the law.
- Pass the reference body through the same parameters as any other person, from a preset. Points recovered from a mesh serve only for comparison.

## Measurements

Define each measure under [dimensions](../../../../archetypes/.agents/skills/construction/family.md#dimensions), with its side, posture and breathing or contraction state. Use millimetres. Match body protocols to ISO 8559-1 or ANSUR II and head protocols to Farkas.

- Keep stature, segment lengths, and left and right independent. Build both sides from one law, each with its own measures.
- Let every input reach the form, or tell the author that it does not.
- Infer a missing value from a declared prior and a supported relation, and label it as inferred. Never let a preset fill it silently.
- Report measures that cannot hold together with their residuals beside the nearest person. A population correlation alone never rejects a measured combination.
- A taut tape bridges valleys, so girth cannot show them. Take them from surface profiles or landmark depths, and measure front, back and lateral reaches independently.
- Vary muscle and fat by site and direction, independently of bone length. A uniform scale moves the bony landmarks with the tissue.
- Verify an edit with an independent implementation of the protocol, never the builder's own inverse.
