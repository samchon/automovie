# Declarations

Declare what the user controls, including dimensions, parts, connections, joints, materials, mass inputs, contact sites, seams, spaces, authored frames, placement relations and required clearances. The compiler derives the rest.

## Recognize a bypass

Judge an expression by what it decides. Declare arithmetic between authored dimensions as a relation, such as half the total width for each of two equal panels. Leave evaluation to the compiler. A formula for mass, center of mass, support or clearance belongs to the compiler even when it uses one operator.

Keep solved placements, overlap depths, verdicts, float tolerances, singularity offsets, heuristics, fallbacks and stores out of the entire declaration path, including shared helpers, callbacks and data tables. Delete a bypass whole and declare the relation it computed.

## No motion

Declare what the object or space permits: rest frames, axes, limits, coupling relations and fixed paths such as ride tracks. Keep action names, timing, playback functions and sampled poses out.

## Missing capabilities

Never calculate a missing compiler result in a declaration, even temporarily. Never substitute a provisional value for a missing law or coefficient or distort a declaration to bypass a geometry or physics defect. Fix engine defects in the owning layer.

Report a missing law to the compiler owner as a general capability. Specify the family's inputs without naming a family, body part or action. Accept it only when another family written afterward compiles from its declaration alone.
