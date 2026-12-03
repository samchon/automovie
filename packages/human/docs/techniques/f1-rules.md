# f1's rules

This records the basis of F1's construction and identifies the controls that still come from one person. `FamilyConicInventory` lists each group of retained controls with its generating owner, meaning, unit, frame, segment and anatomical role. Run `FamilyConicCount` before the inventory and supply its output directory with `--count` to include the stored shape constants and the source locations of their declarations.

| Basis | Meaning |
| --- | --- |
| Source | A publication, or an open model whose own file was read |
| Own | Read on f1 by a stated definition. One person's reading: provisional until other people's are read (#3175) |
| Derived | Follows from other fields by geometry, with no coefficient of its own |
| ESTIMATE | Set on views beside the reference; no source was found |

## Skeleton and pose

| Rule | Owner | Basis |
| --- | --- | --- |
| Segment frames and joint axes | `AutoMovieHumanF1Frames` | Source: ISB (Wu et al. 2002, 2005); landmarks own |
| Segment lengths and the hip breadth | `AutoMovieHumanF1SegmentLengths` | Own |
| Toes carried by the foot's length and breadth | `AutoMovieHumanF1SegmentLengths.stretch` | Source: MakeHuman's foot targets scale the foot with its toes |
| Neutral rotations | `AutoMovieHumanF1Placement` | Source: the Neutral-0 position |
| The resting arm's abduction | `AutoMovieHumanF1NeutralShoulder` | Derived: the least that clears the hip. Its 2 mm gap is an ESTIMATE |
| The thumb's rest at the carpometacarpal joint | `AutoMovieHumanF1NeutralThumb` | Derived from its own skins |
| Bind shares at the shoulder, hip, ankle and thumb | `AutoMovieHumanF1Bind` | Source: least-squares fits to MPFB2's default weights on HM08 |

## Connections

| Rule | Owner | Basis |
| --- | --- | --- |
| A digit and an arm run into their parent and merge where they cross | `AutoMovieHumanRootMerge` | Source: HM08's arrangement of a limb's lines and a web's |
| The crossing marched by arclength where a child lies along its parent | `AutoMovieEngineSolidIntersectionWalk` | Source: OpenCascade's walking intersection |
| Chords that give way where they do not fit | `AutoMovieEngineSolidJoinClamp` | Source: Blender's clamped bevel overlap. The shrink, spread and lean shares are ESTIMATES, checked on 23 changed persons |
| Each child's chords, reaches and places | `AutoMovieHumanF1DigitRoots`, `AutoMovieHumanF1ArmRoot` | ESTIMATE, within what the surfaces' curvatures admit |
| Proximal arm curvature at the shoulder's split quarter | `AutoMovieHumanF1Arm`, `AutoMovieHumanConicSection.matchShoulders` | Derived from the two actual conics. The station window is an ESTIMATE based on the observed shoulder rail. |
| Axillary floor between the arm and trunk rails | `AutoMovieHumanRootMerge` | Derived from the retained trunk and arm surfaces and their receiving rails. |
| An arm port around a contact that turns back in the arm's phase | `AutoMovieHumanF1.constructionFrom` | Derived from the live contact and host chart metric when the merge fails. The 4 mm enclosure and the fairing of its rail are ESTIMATES. |
| The thumb's ray over the thenar | `AutoMovieHumanF1FingerThumb` | ESTIMATE for the four sections inside the hand, own for the rest |
| The crotch's fork and its arch | `AutoMovieHumanF1.CROTCH` | Source for the arrangement: HM08's strip between the thighs. Depths own |
| The upper boundary of the outer thigh loft | `AutoMovieHumanF1.constructionFrom` | ESTIMATE, an 18 mm peak rise along the host station. Both forks and their first two phase derivatives stay at the original end ring. |
| Separation of opposing thigh sections in a native figure | `AutoMovieHumanF1ThighSeparation` | Derived from each section's medial support in the median plane. The 0.5 mm clearance per thigh is an ESTIMATE for a narrow, measurable gap. |
| The wrist's band | `AutoMovieHumanF1.WRIST` | Own |
| The breast's port, rail and fill | `AutoMovieHumanF1.mammary`, `AutoMovieHumanF1.constructionFrom` | F1 port and fan location, with the projection scaled by the person's fields |
| The ear as one loft of rings | `AutoMovieHumanF1Auricle` | Source: HM08's rings; radii and heights own |

At 40.3 mm of proximal arm station, circumferential curvature at the affected median changes from about -0.01247 to -0.06052 per mm across the two observed rays. The existing conic rule takes both endpoint curvatures toward their geometric mean, changing the positive rational weights while keeping the endpoints, tangents and control triangles. The full correction covers stations 36 through 42 mm and fades to zero at 24 and 65 mm. The measured neutral tape change stays below 0.21 mm at the tested stations. The thin upper shelf clears in a matched neutral oblique crop. [Historical neutral inspection](https://github.com/samchon/automovie/issues/3171#issuecomment-6876575198).

The upper thigh boundary follows the trunk's actual surface. Its station rise uses the fourth power of the sine from the front fork to the back. The 18 mm peak is close to the original split's 16.56 mm mean cross span and smooths the former level line in matched F1 views. In neutral, the measured outward support changes by at most 0.0043 mm at the receiving rail station and is equal at the tested stations from 116 through 124 mm. The thigh keeps its original receiving rail and its source calipers. Along the host arc, each turned ribbon reads the trunk's curvature in its new direction. At each fork, the band rounds the clock derivative jumps where the host arc and median seam enter from different directions. The seam matches the trunk's normal curvature at each fork. A continuation of the trunk carries both bands through the junction, using the same seam height as a function of trunk station. The continuation fades through second order inside the band. [HM08 base](https://github.com/makehumancommunity/mpfb2/blob/650c5c53bd6989a8ac264f31fa1d11d4a0c7bd8a/src/mpfb/data/3dobjs/base.obj).

The trunk continuation uses the edge and two kept-side samples at one and two station offsets. Their weights of 3, −3 and 1 reproduce the value, slope and curvature of any quadratic through the edge. The junction window is a numerical ESTIMATE. It reaches one thirty-second of the shared seam's arclength in the fork plane, with a constant core of 30 percent of that radius. Along the band, the window ends by 1.65 times the radius or the receiving rail, whichever comes first. These proportions localize the continuation to the measured F1 junction. Check the two joined surface jets and clearances in the realized split, including the variation in thigh length.

The mammary band uses a 4 mm thin-plate fill over the original fan of crossing columns. The baseline band's closest point to the F1 fan datum was about 0.23 mm away at 0.287 of the span and phase 1.9574 rad. A native construction evaluates that same address on the realized band as the band moves with the tissue. This location and the radius are provisional F1 controls.

When the chest or breast calipers change, the correction reads both port curves with the realized band's angular correspondence. It projects the change in each paired chord onto the breast's axis. The exposed upper wall follows positive changes within the existing projection window. When the chords reverse or their forward change exceeds twice the longest original chord, the wall and mound share the correction. Advancing the mound centres the extrema of the remaining axial differences while retaining the declared course and section shapes. A rearward correction is limited to half the exposed axial span and tapers cubically over the proximal 72 percent to hold the tip. The wall reads the residual with a broader window and a fade that starts at the measured underbust plane. The host cut retains its material addresses and both actual sources reissue the correspondence for the band and fan fill.

The broader wall window grows from 50 to 90 percent of the port radius as the owners share more of the correction. In that window the wall rises from zero displacement over the first 19 mm above the underbust plane. A positive residual fades toward the retained lower fold. A negative residual keeps up to 80 percent there to open the buried attachment. The sharing threshold, rearward limits and wall fades are F1 estimates checked on the tissue extremes. MPFB2's young-adult breast targets carry cup changes into the superior chest wall and supply the reference for that distribution. [MPFB2 target mixer](https://github.com/makehumancommunity/mpfb2/blob/d9648f3257a0b9712281d466245f30d656250154/src/mpfb/services/targetservice.py#L1124-L1159).

The native shoulder port finds a radial enclosure on the trunk chart and a child rail beyond the furthest arm contact at each phase. The host metric is the median ratio of its two tangent speeds on the actual contact. Eight harmonics fair the child rail and a squared-bending penalty of 0.003 keeps it broad near an abrupt change of reach. These estimates match the shoulder trials. Arclength correspondence joins the two rails through the existing exact port surface.

The anterior axillary fold follows the pectoralis major margin and the posterior fold follows the latissimus dorsi margin. Dissection and ultrasound show the superficial fascia passing between those margins and into the upper arm. The front and back fold landmarks locate different parts of the floor. The anterior low point has a surface landmark definition in the 3D torso survey. The F1 rail chords are provisional estimates. Raising the centre to a single height introduced a sharp step at the edge of the raised span. The blend now reads both shaped rails across the recess. [Pirri et al., Axillary Fascia and Figure 2](https://doi.org/10.1002/jum.70292) · [3D torso surface landmarks, Table 2](https://doi.org/10.1515/aut-2025-0104).

The native thigh separation reads the source surface up to its knee site. It translates the complete section controls along their breadth axis wherever the medial clearance is below the target. A cubic through the required offsets fades through a twice-differentiable transition. Translation keeps each section's width, depth and perimeter and leaves the placed course fixed. The split still reads the two owners' actual rails.

## Head and walls

| Rule | Owner | Basis |
| --- | --- | --- |
| The nose as a loft on the face's port, each nostril a `diff` | `AutoMovieHumanF1Nose`, `AutoMovieHumanF1Nostril` | Construction: a loft, a port and a cut. Every section, rail and profile number is own |
| Eye surface relief and mouth | `trunk.eyes`, `trunk.mouth` | F1 height nets |
| Eye openings and pockets | `AutoMovieHumanF1EyeConstruction` | F1 canthi and lower lid, HM08 upper lid and declared estimates |
| F1 globe dimensions | `AutoMovieHumanEyeGlobe`, `AutoMovieHumanF1EyeConstruction` | Biometric shape scaled to the local Aera globe measurement |
| Every other net of the trunk, limbs, nose and ear | the families' `reliefs` | None yet: heights cast from f1, scaled with the site they lie on |

With the original cutter course and 20 percent growth in both nasal calipers, the nostril cutters intersect the alar bands behind the intended openings. The native cutter advances along the head frame by 3 mm times the positive increase in the larger caliper ratio. It adds the same gain for depth growth that exceeds breadth growth. These F1 ESTIMATES give 0.6 mm at coupled 20 percent growth and 1.2 mm at depth-only 20 percent growth. At the latter input the original outward sill relief also folds across the retained nasal wall. Its amplitude fades linearly to zero as the depth ratio exceeds the breadth ratio by 0.2. The alar-groove profiles keep their original amplitudes. Independent nose and opening measurements are needed to qualify these controls across people. [Nasal projection, alar breadth and opening measurements](https://pmc.ncbi.nlm.nih.gov/articles/PMC5354252/).

When depth grows 20 percent and breadth shrinks 10 percent, the port also folds against the retained nose wall before the nostrils are cut. Moving the receiving rail 0.5 mm toward the face clears the folds and preserves both cuts. This provisional retreat rises smoothly as the difference between the depth and breadth scale ratios grows from 0.2 to 0.3. The retreat is capped at the tested 0.5 mm and applies when the entire rail remains inside the nose source.

One conic cutter per eye joins the fissure and the orbital chamber. The two lateral reaches are the distances from F1's eye-frame origin to the canthi projected onto the frame's lateral axis. The 4.3 mm upper and 9.2 mm lower reaches apply in that same orbital frame and are provisional construction estimates. The upper estimate comes from the F1 and HM08 readings of roughly 4.1 and 4.5 mm. The lower estimate borrows the 9.2 mm reading relative to the line between the canthi. Direct readings in a level plane through F1's pupil give 3.76 mm up and 8.23 mm down. Conversion into the cutter frame requires both the origin and axes of the measurement. The combined loft reads the chamber and aperture at each axial section and uses their larger support along each conic quarter's diagonal. The bore's axial stations, 1.6 mm rounded transition and shoulder allowance are F1 construction estimates for the transition between the chamber and fissure. [MPFB2 HM08 mesh](https://github.com/makehumancommunity/mpfb2/blob/650c5c53bd6989a8ac264f31fa1d11d4a0c7bd8a/src/mpfb/data/3dobjs/base.obj) · [Face measures](face-one-shot.md#the-three-laws-written-together-beside-f1).

The two local Aera LOD0 globes give transverse extents of 26.716 and 27.406 mm. F1 uses their mean, 27.061 mm, to scale the existing biometric globe shape. The 1 mm orbital chamber allowance and 2.1 mm anterior seat are F1 estimates. Both the cut and globe use that seat. The cut follows the orbital frame. Neutral gaze follows the head's forward axis, consistent with the archived F1 apex about 15.2 mm in front of the globe centre and within 0.6 mm in each orthogonal direction. Verify the owned seams, the closed skins and both globe clearances in the reference and neutral poses. [Biometric globe dimensions](../sources/bekerman-2014-eyeball.md).

The cornea and sclera use their original shapes outside a provisional 1.5 mm limbal span in the biometric model. Inside that span a quintic matches their depth, slope and curvature at the two ends. This models the observed transitional band and preserves the apex, equator and posterior pole. [External limbus measured with optical coherence tomography](https://pmc.ncbi.nlm.nih.gov/articles/PMC10842492/).

The archived lid readings give the perpendicular distance from the canthal axis, which combines forward depth and vertical height. A section through F1's pupil in the orbital frame gives an outer upper margin at 16.47 mm forward and 3.92 mm above the origin. The lower margin is 13.09 mm forward and 9.32 mm below the origin. Keep the two coordinates distinct when checking the orbital wall against the rim. [Face measures](face-one-shot.md#the-eyes-law-against-f1).

A net is f1's own surface stored as numbers. It scales with its site, so a changed person keeps f1's form there, and no input describes the form itself. A rule that replaces one takes measurable inputs and builds the form by lofts, merges and cuts.

`AutoMovieHumanF1EyeLaw`, `AutoMovieHumanF1LipsLaw`, `AutoMovieHumanF1NoseLaw` and `AutoMovieHumanF1FacePriors` are read by nothing in the figure. [The face's note](face-one-shot.md) records their sources.

## Hands and feet

| Rule | Owner | Basis |
| --- | --- | --- |
| A fingertip's and a toe's dome over its reach | `AutoMovieHumanTipDome` | Own: fingers 1.36 to 1.78, thumb 1.09, toes 0.73 to 1.08 |
| A fingernail's width, radius, length and thickness | `AutoMovieHumanF1Nails` | Source: Jung 2015, Bellinato 2023, as means over their samples |
| A plate's wrap round the digit | `AutoMovieHumanF1Nails` | Source: Ha 2024 |
| A toenail's width and length | `AutoMovieHumanF1Nails` | Source: MakeHuman's `toenails` group |
| The hallux plate thickness | `AutoMovieHumanF1Nails` | Source: longitudinal ultrasound of healthy left halluces in 38 women, mean 0.60 mm. [López Ripado et al. 2024, Table 3](https://doi.org/10.1002/ca.24145) |
| The lesser toes' plate thickness, the fold's depth and the lunula | `AutoMovieHumanF1Nails` | ESTIMATE |
| A nail's roll against its segment's frame | `AutoMovieHumanNail` | Own spread, ESTIMATE as a prior |

## Persons

| Rule | Owner | Basis |
| --- | --- | --- |
| A site's depth and breadth scale its sections about the skeleton | `AutoMovieHumanF1NativeLaw` | Derived |
| In tissue-only changes the arm and breast retain their placed courses and the leg starts on the pelvis | `AutoMovieHumanF1NativeRoots` | Derived from the placed skeleton and held leg material stations |
| The trunk's breadth at the shoulder's joint follows the joints, not the chest's tissue | `AutoMovieHumanF1NativeBuild` | Source: MakeHuman's weight targets, 0.3 to 0.8 % there against 4.5 to 6 % at the chest. No coefficient of its own |
| Stations follow the bones | `AutoMovieHumanConicPose`, `AutoMovieHumanF1TrunkLength` | Derived |
| How weight changes each site | `FamilyConicBodyCaseResolve` | Source: MakeHuman's weight targets. The skull, neck, hands and feet do not move; the breast was not read; the forearm's least, 1.017, is held at 1 |
| The length cases' ratios | `FamilyConicBodyCases` | The native round's own, 0.9 and 1.1 |

### Calibration cases for #3205

Collect the following paired measurements and same-pose surface captures in measured neutral. Include the subject's measurement definitions, registration landmarks and capture uncertainty. Fit with one group of people and reserve separate people for validation, including single-field bounds and combinations of bounds.

| Case | Primary observations | Validation |
| --- | --- | --- |
| Shoulder breadth and axillary fold depth | Humeral joint centres, anterior and posterior fold landmarks, and upper-arm breadth and depth in planes normal to the humerus | A second matched arm posture supplies fold movement and clearance. |
| Hip support breadth and thigh volume | Femoral head centres from registered imaging where available, pelvis landmarks and thigh breadth and depth in planes normal to the femur | Separate within-sample variation in pelvic support from variation in proximal thigh tissue. Inspect both medial folds and outer contours. |
| Chest wall and mound | Bare underbust and bust tapes, sternum and rib-side landmarks, and the surface sections through both levels | Individuals with similar tapes and different profiles test whether the directional fields resolve wall and mound. |
| Eye and face | Inner and outer canthi, lid margins in plane, globe position and gaze from independent anatomical measurements | Frontal and side comparisons check that lid shape, globe seat and orbital depth can vary independently. |
| Digits and nails | Distal phalanx frames, digit pad calipers, plate width and length, and thickness at the published measurement site | Compare individual fingers and toes in dorsal and oblique views. |

One surface supplies a total reach from the segment course. Bone breadth, muscle and fat contributions need separate measurements to be identifiable. A tape supplies one perimeter and leaves its directional calipers and the chest wall and mound split underdetermined. Skin landmarks supply only a proxy for hip joint centres. Carry these qualifications into coefficient fitting under #3175. [Caliper definitions](../testing/consistency.md).

## Disposition of the original 2D priors

The original 2D audit records the historical constants and their source quality. The current F1 construction reads the generating inputs below. Readings from F1 describe one person and remain provisional for use across people. The same measurement definitions apply to the independent calibration cases in #3205. [Archived sourcing list](https://github.com/samchon/automovie/blob/4325313d9863cd62abccd40dd82343a586745317/packages/human/docs/work/prior-sourcing.md) · [Caliper definitions](../testing/consistency.md).

| Original control | Current F1 authority and measurement | Independent validation |
| --- | --- | --- |
| `AutoMovieHumanLegSection.box` | Placed section reaches give transverse breadth and sagittal depth. The native calibration reads both at the assigned thigh, knee, calf and ankle sites. | Section profiles between sites. |
| `THIGH_SPLIT` and `SHANK_SPLIT` | The placed femur and tibia give the section frames. Medial and lateral reaches give the transverse offsets. The pelvis and femur give the hip support separation. | Bone registration within the soft-tissue section. |
| `AutoMovieHumanLegMassPrior` front share | The front and back reaches give the sagittal offset within each section of the placed leg. | Femoral position in intermediate thigh sections. |
| `AutoMovieHumanLegGirth.THIGH` | The section curves and relief define the intermediate surface. Native calibration reads the generating reaches at the thigh site. | Intermediate and mid-thigh tape measurements. |
| `AutoMovieHumanArmPrior` directions | The placed upper-arm and forearm axes give the reference directions. The neutral arm uses the clearance law above. | Upper-limb posture and bind shares. |
| `AutoMovieHumanArmPrior` lengths and `bias` | The placed chain gives joint-to-joint length. Course stations and the root use the placed arm frame. | Segment ratios and proximal course registration. |
| `AutoMovieHumanArmPrior` palm, hand and digits | The wrist and metacarpal datums locate the hand fields. The placed finger courses and section reaches define the digits. | Digit ratios and palm depths in the hand frame. |
| `AutoMovieHumanHandPosture` thumb and fingers | The placed digit axes give the reference posture. The thumb's rest rotation follows the joint and skin law above. | Resting digit angles and thumbnail roll. |
| `AutoMovieHumanHeadPrior` neck and forward ratios | The placed skull and cervical frames locate the neck attachment. Native calibration names the F1 proxy sites and the survey definitions. | Skull-to-neck placement in the measured pose. |
| `AutoMovieHumanHeadPrior` glabella and nasion | F1's facial landmarks, sagittal outline and relief give positions and profile. | Sagittal head and forehead profiles. |
| `AutoMovieHumanHeadPrior` face-plan exponent | Section guides, fullness and relief define the transverse cheek and temple contours in the skull frame. | Transverse nasal and zygomatic arcs. |
| `AutoMovieHumanHeadPrior` ear drop and forward offset | The local ear frame and auricle rings give the position and form relative to the skull. | Tragion-relative ear placement and inclination. |
| `AutoMovieHumanHeadPrior` nasal dorsum widths | The nose's placed outlines give the bilateral reach over its course. | Root and bridge breadth at the soft-tissue landmarks. |
| `AutoMovieHumanNeckSection` breadth and depth | The trunk's upper section reaches and neck relief supply the native spans. | Neck breadth and depth at defined survey heights. |
| Trunk cleft, groin width and guides | The lower trunk and inguinal height fields give the local contours. The thigh bands share one median seam. | Cleft depth, inguinal contours and folded sections. |
| `AutoMovieHumanFootPlaces` yaw and ankle offset | The ankle and foot frames determine pose. The heel and ball datums stand on the placed foot course. | Foot orientation and ankle-to-foot shape. |

The archived face defaults, vault defaults, ear means and lateral-film ratios belong to the legacy component paths. F1 uses local placement, outlines and relief for these regions. The head rules above give the separate authorities for its globe, nostril trim and nose loft. [Face fields](face-one-shot.md) · [Body fields](body-one-shot.md).
