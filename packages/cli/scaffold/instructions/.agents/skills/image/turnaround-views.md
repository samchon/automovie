# Turnaround views

Make turnaround views for commissioned [detail](../development/entities.md#detail) or a standalone 3D asset. A coarse entity alone needs none.

Keep turnarounds separate from canon references. Follow [image hints](../3d-modeling/diffusion/image-hints.md) for the required views and format.

## Making the views

Pose the coarse form under [image hints](../3d-modeling/diffusion/image-hints.md#pose). Render the required views with matched framing and even light, then restyle them from the same canon references through [conditioning](diffusion/conditioning.md#routes).

Generate views together when supported, assigning the accepted front view and mesh their documented roles. Otherwise supply the front view and canon references for each additional angle.

Lay the views side by side and check that they agree on proportions, parts and colors before handing them on.

## Limits

Take dimensions from research and entity code. Generated views lack camera calibration and scale and can disagree at pixel level.
