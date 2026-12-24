# Layouts

## Lay out models and environments

- Identify each result by occurrence and role, because a part and a contact can share a name.
- Check layout relationships also between fixed objects that no simulation reads.
- Derive the mating features from the connection, so a dimension edit moves both sides together.
- When a cut or a missing part removes what a connection, mass, constraint or site needs, leave that out, name the cause and build the rest.

## Keep results across an edit

- Check both the region an edited part left and the region it now occupies, with the space its moving parts sweep.
- Key a measurement by whether it was supplied or drawn, because equal numbers can carry different limits.
- A changed section can alter the adjacent lofts and the topology of a join. Keep a result only while the constraints across that boundary still hold.

## Order shared calculations

Declare a prerequisite for every ordering a result needs, including effects and checks that must precede it. The `affected` query returns an upper bound, so the caller verifies actual reads.
