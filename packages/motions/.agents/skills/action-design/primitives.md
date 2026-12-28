# Write a primitive

Declare one outcome shared by multiple actions through goals and contacts. Name no action. Reuse an existing primitive if only the target, side or instant differs.

- Accept the body, the moving side or surface, the target, the instants and every choice the outcome leaves to the author. Take a target as a reference, never as a copied position.
- Type every quantity a performer may vary, such as a duration, offset, stride or strike height, as `AutoMovieMotionWhen` or `IAutoMovieStagingNumber`, never `number`.
- For each contact, declare which surface meets which target, its support, instants, allowed turns and slides, and tolerance. State what to stay clear of, which body parts may help and each change of prop holder.
- Leave open every choice the outcome does not fix. A part held at zero is a constraint, and can exclude the only feasible motion.
- Write for a body you do not know. Take every place on it from its sites, joints and measures, and let a prop keep its real size.
- Before turning anything against a site, check its frame. Identify the outward and surface axes and whether the site lies on the surface or centerline.
- Share one grip. State once how a part of the body holds a thing, never as an angle in each action.

In this package, group primitives by moved subject under `src/primitives/` and templates by activity under `src/templates/`. Put each public function and its builder-specific parameter types in a namespace. In a production, keep them in the production's source.
