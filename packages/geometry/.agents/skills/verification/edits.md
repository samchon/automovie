# Check model dependencies

Record which queries run after each edit and undo. Compare measurements and ordered findings with a fresh calculation.

- Rename the joints in a hierarchy and require unchanged values.
- Move a parent and check child placements and clearances.
- Change appearance alone and require zero geometry builds.
- Change mass alone and require zero rebuilds of mass-independent shapes.

## Mass demand

- Request shapes or joints alone and require zero mass aggregations.
- Request total mass without a reusable result and check that aggregation runs.
