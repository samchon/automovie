# Turnaround views

Make turnaround views for commissioned [detail](../development/entities.md#detail) or a standalone 3D asset. A coarse entity alone needs none.

Keep turnarounds separate from canon references. Follow [image requests](../3d-modeling/diffusion/request.md#images) for the required views and format.

## Making the views

Pose the coarse form under [pose requests](../3d-modeling/diffusion/request.md#pose). Render the required views with matched framing and even light, then restyle them from the same canon references through [render control](diffusion/conditioning.md#routes).

Give the accepted front view and the coarse mesh their documented input roles for the other views.

Lay the views side by side and check that they agree on proportions, parts and colors before handing them on.

## Limits

Take dimensions from research and entity code. Generated views lack camera calibration and scale and can disagree at pixel level.
