# Regions and seams

[Loft, join and cut](../../../../../.agents/skills/3d-modeling/crafting/lofting.md) anatomical parts into one closed skin manifold with outward winding, no open edges and no self-intersections.

Exclude genitals and nipples from the modeled skin.

Choose the operation by anatomy.

| Connection | Operation |
| --- | --- |
| Limbs or neck to trunk, foot to leg | Share skin across the root band. Extend each part into the other beyond the band. Round the join with a blend width proportional to the smaller part's half breadth |
| Digits to palm or foot | Unite each digit with its base while preserving webs and gaps |
| Continuous relief such as a brow ridge | Shape the underlying profiles |
| Surface features such as lips and lids | Unite separate parts with just enough blend to close the seam |
| Broad roots such as ears | Unite separate parts with a blend proportional to feature size |
| Eye, mouth or nostril opening | Subtract a cutter that follows the rim into the lining |
| Independently moving or rigid pieces such as eyes and teeth | Use separate solids with measured clearance |

## Seams

Compare profiles and slopes on both sides before and after joining. If a profile is already wrong before joining, correct its part's law.

For ripples introduced by the join, check crossing angle, burial depth, blend width and mesh spacing against the lofting rules. Correct the cause in every affected part.

## Check the assembled form

[Check openings and contacts](contacts.md) through movement.
