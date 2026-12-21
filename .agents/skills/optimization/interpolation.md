# Interpolation tables

Build a precomputed table once at its owning stage in the form an open-source implementation of the same primitive uses, where one exists. Hold it as a [store](reuse.md#decide) and sample it by index or closed form.

## Build

Keep three parts in the same package:

- the source calculation;
- a program that builds the table from the source calculation;
- a function that interpolates the table.

The source function may stay internal or be exported.

## Check

State the table's range. Refuse an input outside it or pass it to the source calculation. Test the interpolation error against the source calculation between the table's points.

## Measured values

A table of measured values states, instead of a source calculation, its citation or another basis the project's evidence rules accept, its population or conditions, and its range. A table with neither a source calculation nor such a basis is hardcoding.
