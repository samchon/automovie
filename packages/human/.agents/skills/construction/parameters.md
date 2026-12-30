# Parameters and laws

Expose traits and measurements that vary between people. Add a parameter when people with the same existing measurements still differ in that trait. Otherwise scale the shared form.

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

When breadth and depth scale freely together, keep absolute relief heights fixed. To find the change in girth, project the relative motion of the endpoints onto each taut tape segment, including those spanning hollows. Check the resulting girth with a fresh tape measurement. Fall back to fitting by measured girth if the hull degenerates or the derivative gives no improvement.

When a landmark such as the bust apex moves during fitting, evaluate the error at its new position.

Within one skin construction, share a spline between the two side profiles only when every lateral offset is zero. Keep the front and back depth curves distinct. Compare all sampled points and winding with independent evaluations.

For one bearing, prepare only the requested side's depth, corner and outline. For a wall, include the front depth to round its corner, even for a rear bearing. For a full tape, prepare both sides. Keep the station's center fixed when another query reads the center elsewhere.

For the trials of one fit, prepare each mark's bearing, reflected bearing if paired, inverse angular width and axial extents once. Size the working arrays by the number of peaks, counting each reflection separately.

Separate each mark's axial height at a station from its angular Gaussian. Prepare the Gaussian over whole degrees only on the first full tape that needs that peak. Keep it within the fit. Record the runs of whole degrees in its support, splitting at zero degrees when it wraps. Include samples exactly four widths from the peak on either side even when their values are zero.

Count overlaps from the start and end of each run. Use one prefix sum to locate each degree's contributions. Visit peaks in reverse and fill each interval backwards with the weighted terms so addition follows drawing order, each reflection immediately after its original.

When a tape supplies the contributions for the same fit, station, marks and heights, use them in order without expanding the axial marks. Include the terms at zero degrees when fitting a wall.

When transporting a limb frame from a tabulated direction, rotate by the remaining angle. For a plane search, evaluate the signed distance first. Complete the axes from the same rotation when contact needs them.

For a shoulder ray, evaluate the gap at the origin. On both section curves, look for the next corner strictly beyond the origin. Advance past all tied corners together. Search the facing side first. Use its first crossing as an upper bound for the opposite side. Stop searching that side only after excluding any earlier crossing. On each linear span through the bound, check that the gap is positive at both ends. Compare with a full search of both sides.

For head surface lookup, keep the initial slopes unchanged across targets. Apply Broyden's rank-one correction to both tangent directions only for improving steps large enough to resolve the displacement. Recheck the local tangent at convergence.

At the jaw, share the measured side anchor across rows and evaluate its displacement for each fit. Share the neck's side width only at the same height. Behind the mandibular ramus, share a neck point only where both blends sample the same section and bearing. Keep both blend weights and the order of rounding.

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
