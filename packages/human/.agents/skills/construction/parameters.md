# Parameters and laws

Add a parameter when people with the same existing measurements still differ in that trait. Otherwise scale the shared form.

For each input, define its interface type, schema, range, inference when missing, law and independent check.

Apply every input to the form, including sex, age and build. Report unused inputs to the author.

## Measurements

Specify landmarks, path, side, posture and breathing or contraction state. Use millimeters. Use ISO 8559-1 or ANSUR II body landmarks and Farkas craniofacial landmarks.

- Keep stature and segment lengths independent. Use one law for both sides with independent measurements.
- Infer missing values from a declared prior and a supported relation. Label inferred values, including preset substitutions.
- Never reject a measured combination on population correlations alone.
- Measure front, back and lateral reaches independently. Measure the depth of hollows bridged by a taut tape from surface profiles or landmarks.
- For a tape in a plane, verify each crossing against the generating surface, even on interpolated sections.
- Verify edits by implementing the protocol independently of the builder.

## Fitting a section

- When scaling breadth and depth together, keep absolute relief heights fixed and verify the resulting girth with a fresh taut-tape measurement. Fall back to fitting by measured girth if the hull degenerates or the derivative fails to improve.
- When a landmark moves during fitting, evaluate its error at the new position.
- Keep front and back depth curves distinct and keep per-fit working tables scoped to one fit.

## Laws

Derive other dimensions from the parameters. Use the same coefficients for everyone and record their [basis](../research/basis.md).

Define the base section and its relief from the measurements. [Solve only for remaining unknowns](../../../../../.agents/skills/optimization/work.md#method). Require the completed section, including relief, to meet the stated girth, breadth and depth.

- Add relief only for a named bone, muscle, fat pad or fold. Match its anatomical sign, position and width.
- Scale bone relief by bone breadth, muscle by the lean limb and fat by layer thickness. Keep bony landmarks fixed through soft tissue changes. Cover narrow marks first as fat increases.

Investigate terms that contradict their names, have no effect or nearly cancel at one point as possible fits to noise. Test removal and refitting only in an isolated, authorized trial. Require a canceling pair to improve sections excluded from the fit. Apply the [replacement rules](../research/basis.md) and [prescribed method rules](../../../../../.agents/skills/development/workflow.md#prescribed-methods) before changing the law.

## Presets and individual cases

Use only public inputs in presets and capture lists. Pass reference presets through the same laws as other inputs.

Never replace a law with coordinates, poses or tables. Never scale section points or landmark offsets copied from one person to define another.

When a person, pose or garment exposes a defect, correct the shared law, join or binding. Never add a correction specific to that case.
