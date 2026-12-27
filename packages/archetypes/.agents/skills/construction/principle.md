# Declarations

A declaration holds what the user controls: dimensions, parts, connections, joints, materials, mass inputs, contact sites, seams, spaces, authored frames, placement relations and required clearances. The compiler owns everything calculated from them.

## Recognize a bypass

Judge an expression by what it decides. Declare arithmetic between authored dimensions as a relation, such as half the total width for each of two equal panels. Leave evaluation to the compiler. A formula for mass, center of mass, support or clearance belongs to the compiler even when it uses one operator.

Keep solved placements, verdicts, heuristics, fallbacks and stores out of the entire declaration path, including shared helpers, callbacks and data tables. Delete a bypass whole and declare the relation it computed.

## No motion

Declare what the object or space permits: rest frames, axes, limits, coupling relations and fixed paths such as ride tracks. Keep action names, timing, playback functions and sampled poses out.

## Missing capabilities

Never calculate in a declaration what the compiler cannot do yet, not even for a time, never substitute a provisional value for a missing law or coefficient, and never distort a declaration to work around a geometry or physics defect. Fix engine defects at their owning layer.

Report a missing law to the compiler owner as one general capability that takes the family's data as input and names no family, body part or action. Accept it only when another family, written after it, compiles from its declaration alone.
