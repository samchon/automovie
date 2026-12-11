# src/authoring/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.palmSupport

## @evidence contracts/development/common.md#meaningful-documentation

The target names a prop affordance and the requested unit outward normal in world axes. The result gives the material target and its aiming width in metres. Missing dimensions or a face that cannot support the requested direction give an affordance refusal.

## @evidence contracts/development/implementation.md#principled-implementation

An authored flat pad supplies its face. A round handle supplies the radial tangent plane at the declared radius, using the same support-plane construction as Godot's MIT-licensed `Geometry3D::build_cylinder_planes`. The result retains the named site as the origin of the local material offset.
