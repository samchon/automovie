# Skin appearance

## Optical controls

Control pigment absorption, blood contribution, surface roughness and microstructure independently. Keep artistic tint and finish separate from physiology.

Vary one contribution at a time under fixed light. At zero melanin, changing its mixture must leave the result unchanged.

Prepare skin appearance separately from geometry and binding. On a colour edit, verify that the visible colour changes and count geometry and rig builds to confirm neither repeats.

## Surface features

Locate marks and masks in stable skin coordinates relative to named landmarks. After a shape edit, relocate the landmarks and measure feature position and extent. Compare filtered colour and detail across UV seams.

## Hair roots

Anchor scalp hair, brows and lashes to their respective surfaces. Place lashes on the lid margins. Carry scalp hair as a [rigid attachment](../../../../../.agents/skills/3d-modeling/rigging.md#attachments) of the head. Transport brow and lash growth with the deformed frame.

Test scalp and brow roots on both head charts. The native head lies on `trunk` and the generated head on `head.mass`.

Register scalp hair with the head's inverse bind and the body's bind matrix. Mount it on a turned head and check that the roots stay on the skinned scalp after another turn.

Test head turns, one-sided brow raises, blinks and return to neutral.

## Scalp cuts

Drape long guides over the rest head's own skin, including the ears. Solve each step for its length and its clearance together. Pushing the end out and then restoring the length can draw it back under the skin.

End every guide above the neck's base joint. Refuse a longer cut, because the shoulders move apart from the head that carries the hair.

Reuse the guides when only the dye, the card representation or the camera distance changes. Cut again after an edit to the hairline, style, length or curl. After a rest shape edit, mount the hair again.

Where distance reduces the number of guides, shuffle them once with a fixed seed and draw a leading share. Roots are laid out in order across the scalp, so an unshuffled share leaves a region bare. Check that each smaller share is contained in every larger one and that the widened guides keep their centre lines.
