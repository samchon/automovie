# Ear rings

f1's auricle is one loft whose sections are the closed rings of an ear's own topology. They start round the root on the head, go up the back of the auricle, over the helix's rim and in across the scapha, the antihelix and the concha's wall to a pole on the concha's floor. One port joins the first ring to the head. The assembly builds the loft from `HUMAN_F1_AURICLE_PARAMS` and takes the port loops from `HUMAN_F1_ROOT_CONTROLS.ear`. The archive identifies the authored controls because evaluating the superior tilt in different JavaScript engines can change the final bits of the relief heights.

HM08, the base mesh of MakeHuman and MPFB2, draws an ear as the same rings in quads. Built from separate pieces instead, a back plate with a tube for the helix, a tube for the antihelix and a cut for the concha, the ear needed four merges along walls that nearly touch and a mesh fairing about three of them.

## Reading the rings

Choose an axis through the concha's middle, square to the auricle's plane. Cut the reference by half planes through that axis. Each cut is one curve from the concha's middle to the head's skin, overhangs included, so a point of the ear has one angle about the axis and one share of its cut.

Give the same station to the same feature in every cut: the pole, the rim's outermost point, the sulcus behind it and the first ring. In front the auricle has no rim of its own, so the stations there keep fixed shares of the curve and pass into the rim's over some 40 degrees. The rail of a feature that runs along a cut, as the helix's crus does, needs cuts closer than its own width.

Under the lobule's front end the pocket behind it is as deep as the ear and closes within two degrees. A ring cannot follow it, so it is filled toward its mouth over the last 25 degrees.

## Lofting them

A station is a ring, not a depth. The path is a short straight line along the axis, and relief nets carry the rest: one along the radius, one along the axis and a finer one along the axis beside the pole. The rings' own conics need only follow the outline. Keep their shoulders near a circle's. A shoulder fitted to zero is a corner, and the net over it cannot hide it.

A net vanishes at the pole. Keep the path short, 12 mm here, so the axial net has little to lose there, and give the last rings to the last 2 mm of the radius.

Read the first ring's heights on the head's own loft instead of the reference. The band between them is then flush, and it shows no line on the cheek.

## State

The nets stand 0.02 mm from the cut curves on average. No edge of the auricle or its band folds by more than 61 degrees, where the pieces it replaced had 132 edges of 60 degrees or more on one ear. The pole shows as a soft spot a millimetre wide on the concha's floor.
