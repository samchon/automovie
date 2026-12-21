# Assembly

## Declare a connection

Declare each connection once. Identify a boundary by its part occurrence, authored edge and oriented span.

## Remove a part

When a variant lacks an optional part, remove or redeclare its mass, constraints and usable sites together.

## Resolve connections

These rules govern the model compiler:

- Derive the mating features from the connection, so a dimension edit moves both sides together.
- Resolve a boundary after the layout is selected. If a cut removes the span, report which connection lost its support.
- Reject a layout that still requires the mass, a constraint or a site of a removed part.
