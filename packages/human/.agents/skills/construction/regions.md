# Regions

Apply [3D modeling](../../../../../.agents/skills/3d-modeling/SKILL.md), and split the figure into anatomical [parts](../../../../../.agents/skills/3d-modeling/crafting/lofting.md#parts) that are lofted, joined and cut into one closed skin. Keep modelled skin free of genitals and nipples.

## Connections

Choose each [join or cut](../../../../../.agents/skills/3d-modeling/crafting/lofting.md#joins-and-cuts) by anatomy:

| Connection | Operation |
| --- | --- |
| A limb or the neck leaves the trunk, or a foot leaves the leg | One shared skin over a band at the root. Past the band, each part continues inside the other and a blend rounds the edge between them. State the width of the blend as a share of the half breadth of the smaller part |
| Digits leave the palm or the foot | Union with the carrier, keeping the web and the gap between digits |
| A feature stands out from the face or head, such as the nose, a lip, a lid or an ear | Union of its own part with a narrow blend |
| The surface opens at the eye, mouth or nostril | Difference with a cutter shaped to the rim, continued into the lining |
| A piece moves or stays rigid on its own, such as an eyeball or a tooth | Separate solid with a measured clearance |

Correct a gap, dent or fold in the profiles of the part that owns it, or in the blend, and hold unrelated neighbouring surfaces fixed.

Check that the carrier encloses the end of the joined part all the way round, that each web and fold follows its landmarks, and that each opening has one closed rim that its lining continues without a step. Refine the mesh where an edge cuts across a narrow fold, and measure the clearance of facing surfaces, such as lids and lips, along the whole rim.

## Head

Place the skull and mandible in separate frames, with the upper teeth and gums on one and the lower on the other.

- **Eyes:** fit each lid to its globe, cornea and eye corners, and measure the gap along the margins and the inner surfaces through gaze, partial blinks and closure. The lids never enter the globe, cross each other or stay ajar in a full blink.
- **Nose:** keep both passages open when the face moves. Inspect the joins of each ala with the tip and the cheek from below and in profile.
- **Mouth:** keep the bite when fitting the arches. Measure the vestibule against the sublabial groove as well as the lip margins. Check both mouth corners against the assembled lining, and the tongue against the teeth, gums, palate and lips through speech.
- **Jaw:** resolve rotation about the condyles apart from translation, with independent left and right limits. Measure the gap between both incisal landmarks, since a lower incisor's travel alone does not give it. Check tooth clearance, lip closure and lining through combined opening, forward and lateral travel.

## Hands and feet

Keep the surface smooth through the wrist and the ankle in flexion and twist. Control thumb opposition apart from finger curl, and palm size and digit roots apart from finger lengths. Shape the heel pad, arch and forefoot separately, and keep the bone landmarks apart from the contact points.

Through spread, curl and opposition, keep every web and root join whole and no digit inside another. Through flexion, keep each nail plate on its bed and clear of the folds around it.

Test a posed hand against the actual grip through approach, closure and release, with the thickness of its pads. Test a foot at heel strike, flat support and toe roll with its loaded sole, and a shod foot for toe clearance inside the shoe through insertion and flexion.
