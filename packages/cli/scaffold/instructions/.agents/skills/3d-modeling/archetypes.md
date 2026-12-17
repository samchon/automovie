# Archetypes

<!-- @reference AutoMovieArchetypeBox.create and AutoMovieArchetypeHorse.create in @automovie/archetypes. -->

Search the [installed declarations](../development/sdk.md) of `@automovie/archetypes` by family. Match the variant's affordances (named interaction sites) to the reach, support and travel the action in `@automovie/motions` requires.

On `AutoMovieArchetypeBox`, `left` names a wall by default. Choose `sideHandles: true` for a bar grip. A horse carrying a rider and pulling a cart needs `tack: "both"` for the seat and hitch.

## Configure the subject

<!-- @reference AutoMovieArchetypeTable.create, AutoMovieArchetypeTable.prepare and AutoMovieArchetype.articulate in @automovie/archetypes. -->

Fix known dimensions, load and options. Seed only permitted variation. Preserve these choices across shots.

Use `create` for a complete model. For measurements or repeated edits, prefer a selective reader when available. For example, call `AutoMovieArchetypeTable.prepare()` once per table and read each required site from one `edit` with the full settings and seed.

Check success even when a pose comes back. A refused articulation can return the original. Compare reported limits with the subject record before changing inputs.

## Stage and verify

<!-- @reference AutoMovieMotionHumanObject.prop in @automovie/motions, AutoMovieRenderSceneLayout.buildModel in @automovie/render and AutoMovieArchetype.articulate in @automovie/archetypes. -->

Give `AutoMovieMotionHumanObject.prop` the subject ID, model and initial placement. Build the same model once with `AutoMovieRenderSceneLayout.buildModel` from `@automovie/render`. Mount its `object` and apply the sampled prop placement.

Articulate the original model. Serialized poses lose their controls. Drive each moving part and its contact together so the hand follows a sliding drawer's pull.

[Measure](inspection.md#measures) clearance and contact through the full travel. Seek into the hold and back to the start. Compare the visible contacts with continuous playback.

## When no variant fits

<!-- @reference AGENTS.md in @automovie/archetypes. -->

For missing geometry or controls, read `node_modules/@automovie/archetypes/AGENTS.md` in the resolved installation. Build a [coarse form](coarse-forms.md) in the production with the sites, mass and moving parts the installed action needs. Choose the model's calculations under the root `optimization` skill. For a missing action, use the motion skill.
