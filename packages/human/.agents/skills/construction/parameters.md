# Parameters and laws

A body parameter is a trait in which people differ, or a [measurement](#measurements). Every other dimension follows from the parameters by a law whose coefficients are the same for every person and have a recorded [basis](../research/SKILL.md#basis).

Include each new input in its interface type, schema, range, missing-value inference, the law that uses it and the measure that checks it.

## Laws

- Draw the plain section, add the marks of the anatomy, and then fit the stated girth, breadth and depth over both.
- Write a mark only for a named bone, muscle, fat pad or fold, with the sign, place and width that anatomy gives it.
- Scale bony marks by bone breadth, muscle by the lean limb and fat by its layer. Fat covers narrow marks first. Uniform scaling moves bony landmarks with soft tissue.
- Add a separate input for a part, such as the ear, if people with the same existing measures still differ in it. Otherwise scale a shared form, as for a finger.
- Suspect a fit to noise when opposite terms nearly cancel at one point, a term contradicts its name or it moves nothing. Remove those terms and refit. Keep a canceling pair only if it improves sections outside the fit.
- Section points or landmark offsets copied from one body are [hardcoded](../../../../../.agents/skills/development/implementation.md#design). Scaling them by a parameter only resizes that body.
- Pass a reference body through the same parameters as any other person, from a preset. When other parameters break a form, refine the law.

## Measurements

Define each measure under [dimensions](../../../../archetypes/.agents/skills/construction/family.md#dimensions), with its side, posture and breathing or contraction state. Use millimeters. Match body protocols to ISO 8559-1 or ANSUR II and head protocols to Farkas.

- Let every input reach the form, sex, age and build included, or tell the author that it does not.
- Keep stature, segment lengths, and left and right independent. Build both sides from one law, each with its own measures.
- Infer a missing value from a declared prior and a supported relation, and label it as inferred. Never fill it from a preset without that label.
- Never reject a measured combination for a population correlation alone.
- A taut tape bridges valleys, so girth cannot show them. Take them from surface profiles or landmark depths, and measure front, back and lateral reaches independently.
- Verify an edit with an independent implementation of the protocol, never the builder's own inverse.
