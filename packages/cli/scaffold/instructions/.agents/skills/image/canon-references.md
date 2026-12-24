# Canon references

Make the views the commission promises or the adopted model requires. Embed each candidate in its [subject record](../story/document-layout.md#canon-records) and keep it pending until the user accepts it. Casting photographs that suit any model can precede model selection.

## Views

<!-- @reference [Runway’s Gen-4 reference guide](https://help.runwayml.com/hc/en-us/articles/40042718905875-Gen-4-Image-References-Guide) recommends even lighting and a neutral expression. -->

Unless the commission or model guide specifies otherwise, show one performer per image in canonical wardrobe or tack, with flat light, a plain background and a clear face or front:

- a front full-body view in the body's neutral stance
- a neutral close-up of the face, or of the part that identifies a subject without one
- a side full-body view for a body longer than it is wide
- three-quarter, profile or back views the shots need

For a prop, use a plain background. For a location plate, show the empty set in the required light. Save each view separately, and budget the references of each shot within the model's limits.

If the model bars references with real human faces or minors, ask the user how to establish identity within those limits and record the answer in [project context](../production/project-context.md).

Match the medium or rendering style of the [shared description](../video/diffusion/prompts.md#shared-description). Add a render to the request only as a [control image](render-control.md#control-images).

## Accepted and derived images

Keep each accepted original with its content credentials under [media records](../production/media-records.md). Derive every story day's wardrobe, makeup or wound state, and every view, shot frame and variant, from the accepted references, and freeze the accepted set for each state.

Compare each still with its record and the canon it depicts: identity, wardrobe, the number and shape of limbs and digits, scale against a door or figure, light direction, lettering, blur and oversharpened edges.

## Turnaround views

Make turnaround views only for commissioned [detail](../development/entities.md#detail) or a standalone 3D asset, apart from canon references and in the views and format that [3D generation](../3d-modeling/diffusion/hints.md#images) needs.

Pose the coarse form in its [rest pose](../3d-modeling/diffusion/hints.md#pose), render the views with matched framing and even light, and restyle them from the same canon references through [render control](render-control.md). Give the accepted front view and the coarse mesh their input roles for the other views.

Lay the views side by side and check that they agree on proportions, parts and colors. Take dimensions from research and entity code, because generated views lack calibration and scale and can disagree at pixel level.
