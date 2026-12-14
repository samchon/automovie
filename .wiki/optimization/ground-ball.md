# At-bat preparation

On revision 546d5aa0c1, run 49350451597, artifact 16789362985, rows 336–339,
the fielder cannot bind the hit event because the batter failed first. Takes
0, 1 and 3 report 827 mm of left-arm reach against 682 mm available at the
0.38 s support-grip key. The body swap reports a sphere tangent miss against
the 1 mm limit. The report does not give that miss distance.

The barrel travels much farther than the hands as the bat turns from upright.
An empty windup derives a straight pullback from effector travel. A horizontal
shaft also brings both grips down to the 1.05 m ball centre. The scene now
loads the sweet spot one follow-through behind contact and rolls the shaft to
keep the grips near their 1.26 m address. Moving the batter and loose bat
together leaves the pickup offset intact and gives the hands room in front.
The pitch, impact time, bat speed, outgoing velocity and catch stay fixed.
The loaded point assumes this authored plate crossing.

MuJoCo da8449a12f4ced1b41fbb8418b863ef437037957,
`src/engine/engine_collision_primitive.c`, `mjraw_PlaneSphere`, computes
contact from the plane normal and sphere radius. Rolling about that normal
keeps the tangent point. AutoMovie checks the displayed barrel as well,
so geometry alone cannot establish a successful hand solve.

Batch verification must replay all four takes, especially the body swap,
and check both flights, the displayed strike and the glove capture. The
authored geometry test cannot verify those dynamic results.
