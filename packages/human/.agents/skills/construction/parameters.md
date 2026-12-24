# Parameters and laws

A body parameter is a trait in which people differ, or a [measurement](#measurements). Every other dimension follows from the parameters by a law whose coefficients are the same for every person and have a recorded [basis](../research/SKILL.md#basis).

A new input reaches its interface type, its schema, its range, the inference of a missing value, the law that reads it and the measure that checks it.

## Laws

- Draw the plain section, add the marks of the anatomy, and then fit the stated girth, breadth and depth over both.
- Write a mark only for a named bone, muscle, fat pad or fold, with the sign, place and width that anatomy gives it.
- Let each tissue follow its own size: a bony mark the breadth of that bone, a muscle the lean limb, and fat its layer, which covers the narrow marks first. A uniform scale moves the bony landmarks with the tissue.
- Give a part its own input when people still differ in it after the measures the law already reads, such as the ear. Otherwise scale one shared form, such as a finger.
- Recognize a fit to noise: two opposite terms nearly cancel at one place, a term contradicts its name, or a term moves nothing. Leave out the terms concerned and fit again. Keep both of a canceling pair only if sections outside the fit come out better.
- The points of a section or an offset between two landmarks, taken from one body, are [hardcoded](../../../../../.agents/skills/development/implementation.md#design). Multiplying them by a parameter only resizes that body.
- Pass a reference body through the same parameters as any other person, from a preset. When other parameters break a form, refine the law.

## Measurements

Define each measure under [dimensions](../../../../archetypes/.agents/skills/construction/family.md#dimensions), with its side, posture and breathing or contraction state. Use millimeters. Match body protocols to ISO 8559-1 or ANSUR II and head protocols to Farkas.

- Let every input reach the form, sex, age and build included, or tell the author that it does not.
- Keep stature, segment lengths, and left and right independent. Build both sides from one law, each with its own measures.
- Infer a missing value from a declared prior and a supported relation, and label it as inferred. Never fill it from a preset without that label.
- Never reject a measured combination for a population correlation alone.
- A taut tape bridges valleys, so girth cannot show them. Take them from surface profiles or landmark depths, and measure front, back and lateral reaches independently.
- Verify an edit with an independent implementation of the protocol, never the builder's own inverse.
