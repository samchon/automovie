---
name: models
description: Resolves model and environment layouts, places their parts and keeps their results across edits.
---

# Model and environment queries

## Plan a layout

Identify each result by occurrence and role. A part and a contact can share a name.

Share immutable ordering for equal layouts. Resolve draws under [reproducible draws](../numerics/determinism.md). Share forms for equal resolved service inputs. Reject a pose input used as a layout constant.

Check explicit layout relationships even when spatial bounds exclude contact. Two fixed objects can violate a layout constraint without taking part in a simulation.

## Place a part

Evaluate a site from rest through every ancestor joint and every joint coupled to it. Use the complete pose calculation when a held span or a changed anchor can alter the answer beyond that chain.

A local edit can change a relationship beyond the edited part. Check both the region the part left and the region it now occupies, including the space its moving parts sweep.

## Resolve connections

Derive the mating features from the connection, so a dimension edit moves both sides together.

Resolve a boundary after the layout is selected. If a cut removes the span, report which connection lost its support.

Reject a layout that still requires the mass, a constraint or a site of a removed part.

## Keep results across edits

Check that editing and delivery request the same result from the same service.

Key each measurement by whether it was supplied or drawn. Equal numbers can carry different limits.

A change to a section can affect adjacent lofts and the topology of a join. Keep a result only while the constraints across that boundary still hold.

Rebind references after a layout change.
