# Dimensions

Define each measure by its landmarks, path, units and reference pose. Distinguish a surface distance from a straight span and a joint centre from the skin above it. Derive any offset from independent evidence.

## Classify inputs

Separate measured ranges and design choices. Declare a dependent physical dimension by reference to its inputs and a relation that evidence supports for every member of the family.

Until independent evidence supports a specimen's ratio across the family, expose the ratio as a parameter and keep the specimen's value in a preset. A named constant or lookup table in place of the parameter leaves the ratio hard-coded.

Report missing physical laws or coefficients to the compiler owner. Never substitute a provisional value.

## Declare coupled dimensions

Declare the constraint that couples dimensions. Use [ordinary arithmetic](principle.md#recognize-a-bypass) for authored proportions.

Check the compiler's handling of coupled inputs.

- Intersect the ranges with the assembly constraints before drawing values.
- Seed independent choices separately.
- Draw coupled dimensions from their joint feasible region, so fixing one preserves unrelated draws.
- Solve only the unknowns that remain after direct evaluation.
- When bounds prove a conflict, report the inputs and feasible alternatives.
