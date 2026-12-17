# Interpolation tables

Use a precomputed interpolation table only when no other optimization works.

## Build

Keep three parts in the same package:

- the source calculation;
- a program that builds the table from the source calculation;
- a function that interpolates the table.

The source function may stay internal or be exported.

## Check

State the table's range. Refuse an input outside it or pass it to the source calculation. Test the interpolation error against the source calculation between the table's points.

## Measured values

A table of measured values states its citation, its population or conditions, and its range instead of a source calculation. A table with neither a source calculation nor a citation is hardcoding.
