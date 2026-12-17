# Encode time

## Keep key times exact

A float32 time keeps 24 significant bits, so resolution falls with magnitude. At 3600 s a microsecond rounds away. At 2^20 s the spacing is 0.125 s, coarser than one 24000/1001 frame.

Rebase each segment to its own start before conversion. Check that encoded times strictly increase. Split the segment or refuse a remaining collision. Never perturb a time to force order.

## Own each discontinuity

Evaluate before, at and after each declared boundary with the exact supplied second. Give a jump's value to the right side. Encode a jump only at a time float32 represents exactly. Otherwise rebase a segment to the boundary or refuse.

## Keep the rotation arc

Two arcs are equally short at a half-turn. Compare the sign of consecutive quaternion dot products before and after rounding the components. Refuse a zero or a sign change. Ask for an intermediate key on the intended arc.

## Check the recipient clock

A recipient can place imported keys with a different seconds-to-frames mapping than its playback. Verify key times and poses in each recipient before relying on synchronization.
