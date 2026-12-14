# Mixed construction and functional geometry

The [construction guide](../../.agents/skills/3d-modeling/crafting/construction.md#representation) selects methods per part. The [crafting entry](../../.agents/skills/3d-modeling/crafting/SKILL.md) already routes shared connections to modularization. A direct link from construction to modularization would cycle through rigging and back to construction.

## Physical ownership

[MuJoCo at da8449a12f](https://github.com/google-deepmind/mujoco/blob/da8449a12f4ced1b41fbb8418b863ef437037957/doc/XMLreference.rst#L4858-L4866) attaches a display skin to bodies whose geometry handles collision. The same reference [selects geometry for inertial calculations](https://github.com/google-deepmind/mujoco/blob/da8449a12f4ced1b41fbb8418b863ef437037957/doc/XMLreference.rst#L1002-L1009) and [defines joint positions in a body frame](https://github.com/google-deepmind/mujoco/blob/da8449a12f4ced1b41fbb8418b863ef437037957/doc/XMLreference.rst#L2521-L2531).

In [AutoMovieArchetypeBuilder](../../packages/archetypes/src/core/AutoMovieArchetypeBuilder.ts), a convex wall can supply both boundaries. A visual mesh can add detail without another mass contribution. Separate visual geometry allows a finer silhouette but can obscure a grip or intersect neighboring parts during motion. Check the detailed assembly through its travel.

## Scope

The two-pixel sampling rule addresses visible patterns. It cannot establish that a support, grip or clearance is dispensable. The scaffold imports the shared crafting folder through its empty `$crafting` placeholder. Production agents keep the same functional parts when they switch on detail.

These instructions change no runtime geometry. Compare contacts and swept clearances on actual coarse and detailed assemblies during batch verification.
