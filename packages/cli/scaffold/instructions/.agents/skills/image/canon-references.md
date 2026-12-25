# Canon references

Generate the views the commission promises or the adopted model requires, embed candidates in their [subject records](../story/settings.md#canon-records) and keep them pending until user acceptance. Model-neutral casting photographs may precede model selection.

## Views

<!-- @reference [Runway’s Gen-4 reference guide](https://help.runwayml.com/hc/en-us/articles/40042718905875-Gen-4-Image-References-Guide) recommends even lighting and a neutral expression. -->

Unless commissioned or specified otherwise, show one performer per image in canonical wardrobe or tack with flat light and a plain background:

- neutral front full-body view
- neutral face close-up (or defining feature for non-face subjects)
- side full-body view for bodies longer than wide
- any three-quarter, profile or back views shots require

Show empty sets in target light for location plates, save views separately and stay within per-shot model reference limits. If the model bars real human faces or minors, ask the user how to establish identity and record the answer in [project context](../production/project-context.md). Match the [shared description](../video/diffusion/prompts.md#shared-description)'s medium or style, adding renders only as [control images](render-control.md#control-images).

## Accepted and derived images

Store accepted originals with content credentials under [media records](../production/media-records.md). Derive every story-day wardrobe, makeup, wound, view, shot frame and variant from accepted references and freeze each accepted state. Check every still against its record for identity, wardrobe, limb and digit counts, scale against known objects, light direction and lettering.

## Turnaround views

Generate turnaround views only for commissioned [detail](../development/entities.md#detail) or standalone 3D assets, matching [3D generation inputs](../3d-modeling/diffusion/hints.md#images). Render the coarse form in [rest pose](../3d-modeling/diffusion/hints.md#pose) with matched framing and even light, restyle via [render control](render-control.md) from canon references (passing the accepted front view and coarse mesh for other angles), verify side-by-side agreement on proportions, parts and colors, and keep dimensions sourced from research and entity code.
