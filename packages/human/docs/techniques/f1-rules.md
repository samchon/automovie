# f1's rules

This records the basis of F1's construction and identifies the controls that still come from one person. `FamilyConicInventory` reads the retained section and net controls from the code and lists each group with its meaning, unit, frame, segment and anatomical role. Run `FamilyConicCount` before the inventory and supply its output directory with `--count` to include the stored shape constants.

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
| Axillary floor between the arm and trunk rails | `AutoMovieHumanF1ArmRoot.interiorGuide` | ESTIMATE, one local rail chord above the lowest traced contact. Fit to the F1 scan's front and back clearance. Both owner surfaces and the blend's boundary jets are preserved. |
| An arm port around a contact that turns back in the arm's phase | `AutoMovieHumanF1.constructionFrom` | Derived from the live contact and host chart metric when the merge fails. The 4 mm enclosure and the fairing of its rail are ESTIMATES. |
| The thumb's ray over the thenar | `AutoMovieHumanF1FingerThumb` | ESTIMATE for the four sections inside the hand, own for the rest |
| The crotch's fork and its arch | `AutoMovieHumanF1.CROTCH` | Source for the arrangement: HM08's strip between the thighs. Depths own |
| The upper boundary of the outer thigh loft | `AutoMovieHumanF1.constructionFrom` | ESTIMATE, an 18 mm peak rise along the host station. Both forks and their first two phase derivatives stay at the original end ring. |
| Separation of opposing thigh sections in a native figure | `AutoMovieHumanF1ThighSeparation` | Derived from each section's medial support in the median plane. The 0.5 mm clearance per thigh is an ESTIMATE for a narrow, measurable gap. |
| The wrist's band | `AutoMovieHumanF1.WRIST` | Own |
| The breast's port, rail and fill | `AutoMovieHumanF1.mammary`, `AutoMovieHumanF1.constructionFrom` | F1 port and fan location, with the projection scaled by the person's fields |
| The ear as one loft of rings | `AutoMovieHumanF1Auricle` | Source: HM08's rings; radii and heights own |

At 40.3 mm of proximal arm station, circumferential curvature at the affected median changes from about -0.01247 to -0.06052 per mm across the two observed rays. The existing conic rule takes both endpoint curvatures toward their geometric mean, changing the positive rational weights while keeping the endpoints, tangents and control triangles. The full correction covers stations 36 through 42 mm and fades to zero at 24 and 65 mm. The measured neutral tape change stays below 0.21 mm at the tested stations. The thin upper shelf clears in a matched neutral oblique crop. [Historical neutral inspection](https://github.com/samchon/automovie/issues/3171#issuecomment-6876575198).

The upper thigh boundary follows the trunk's actual surface. Its station rise uses the fourth power of the sine from the front fork to the back. The 18 mm peak is close to the original split's 16.56 mm mean cross span and smooths the former level line in matched F1 views. In neutral, the measured outward support changes by at most 0.0043 mm at the receiving rail station and is equal at the tested stations from 116 through 124 mm. The thigh keeps its original receiving rail and its source calipers. [HM08 base](https://github.com/makehumancommunity/mpfb2/blob/650c5c53bd6989a8ac264f31fa1d11d4a0c7bd8a/src/mpfb/data/3dobjs/base.obj).

The mammary band uses a 4 mm thin-plate fill over the original fan of crossing columns. The baseline band's closest point to the F1 fan datum was about 0.23 mm away at 0.287 of the span and phase 1.9574 rad. A native construction evaluates that same address on the realized band as the band moves with the tissue. This location and the radius are provisional F1 controls.

When the chest or breast calipers change, the correction reads both port curves with the realized band's angular correspondence. It projects the change in each paired chord onto the breast's axis. The exposed upper wall follows positive changes within the existing projection window. When the chords reverse or their forward change exceeds twice the longest original chord, the wall and mound share the correction. Advancing the mound centres the extrema of the remaining axial differences while retaining the declared course and section shapes. A rearward correction is limited to half the exposed axial span and tapers cubically over the proximal 72 percent to hold the tip. The wall reads the residual with a broader window and a fade that starts at the measured underbust plane. The host cut retains its material addresses and both actual sources reissue the correspondence for the band and fan fill.

The broader wall window grows from 50 to 90 percent of the port radius as the owners share more of the correction. In that window the wall rises from zero displacement over the first 19 mm above the underbust plane. A positive residual fades toward the retained lower fold. A negative residual keeps up to 80 percent there to open the buried attachment. The sharing threshold, rearward limits and wall fades are F1 estimates checked on the tissue extremes. MPFB2's young-adult breast targets carry cup changes into the superior chest wall and supply the reference for that distribution. [MPFB2 target mixer](https://github.com/makehumancommunity/mpfb2/blob/d9648f3257a0b9712281d466245f30d656250154/src/mpfb/services/targetservice.py#L1124-L1159).

The native shoulder port finds a radial enclosure on the trunk chart and a child rail beyond the furthest arm contact at each phase. The host metric is the median ratio of its two tangent speeds on the actual contact. Eight harmonics fair the child rail and a squared-bending penalty of 0.003 keeps it broad near an abrupt change of reach. These estimates match the shoulder trials. Arclength correspondence joins the two rails through the existing exact port surface.

The native thigh separation reads the source surface up to its knee site. It translates the complete section controls along their breadth axis wherever the medial clearance is below the target. A cubic through the required offsets fades through a twice-differentiable transition. Translation keeps each section's width, depth and perimeter and leaves the placed course fixed. The split still reads the two owners' actual rails.

## Head and walls

| Rule | Owner | Basis |
| --- | --- | --- |
| The nose as a loft on the face's port, each nostril a `diff` | `AutoMovieHumanF1Nose`, `AutoMovieHumanF1Nostril` | Construction: a loft, a port and a cut. Every section, rail and profile number is own |
| Eye surface relief and mouth | `trunk.eyes`, `trunk.mouth` | F1 height nets |
| Eye openings and pockets | `AutoMovieHumanF1EyeConstruction` | F1 canthi and lower lid, HM08 upper lid and declared estimates |
| F1 globe dimensions | `AutoMovieHumanEyeGlobe`, `AutoMovieHumanF1EyeConstruction` | Biometric shape scaled to the local Aera globe measurement |
| Every other net of the trunk, limbs, nose and ear | the families' `reliefs` | None yet: heights cast from f1, scaled with the site they lie on |

One conic cutter per eye joins the fissure and the orbital chamber. F1's canthi give the two lateral reaches. The upper reach is 4.3 mm, between the archived F1 value of 4.1 mm and the HM08 reading of about 4.5 mm. The lower reach is the archived F1 value of 9.2 mm. The combined loft reads the chamber and aperture at each axial section and uses their larger support along each conic quarter's diagonal. A 1.6 mm rounded transition and a small shoulder allowance are F1 construction estimates checked on the realized skin. [MPFB2 HM08 mesh](https://github.com/makehumancommunity/mpfb2/blob/650c5c53bd6989a8ac264f31fa1d11d4a0c7bd8a/src/mpfb/data/3dobjs/base.obj) · [Face measures](face-one-shot.md).

The two local Aera LOD0 globes give transverse extents of 26.716 and 27.406 mm. F1 uses their mean, 27.061 mm, to scale the existing biometric globe shape. The 1 mm orbital chamber allowance and 2.1 mm anterior seat are F1 estimates. The cuts and separate globe lofts use the same seat. Verify the owned seams, the closed skins and both globe clearances in the reference and neutral poses. [Biometric globe dimensions](../sources/bekerman-2014-eyeball.md).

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

Calibration on other people and held-out validation belong to #3175 in #3205.

## Disposition of the original 2D priors

The archived sourcing list describes the original `AutoMovieHumanLegSection`, `AutoMovieHumanReferenceOutlines`, `AutoMovieHumanLegMassPrior` and `AutoMovieHumanLegGirth` laws. The current F1 figure takes its proximal thigh profiles and femoral offset from the placed section controls. `AutoMovieHumanF1NativeCalibration` reads the live leg calipers at the `AutoMovieHumanF1NativeSites` stations and reads the synthetic hip support separation from the placed pelvis and femur. Intermediate thigh profiles and their relation to the femur still need independent measurements. [Archived sourcing list](https://github.com/samchon/automovie/blob/4325313d9863cd62abccd40dd82343a586745317/packages/human/docs/work/prior-sourcing.md) · [Caliper definitions](../testing/consistency.md).

The old arm directions, lengths, hand anchor ratios and foot yaw came from `AutoMovieHumanArmPrior`, `AutoMovieHumanHandPosture` and `AutoMovieHumanFootPlaces`. `AutoMovieHumanF1Frames` and `AutoMovieHumanF1SegmentLengths` now read the segment lengths and neutral posture from the placed joint chain. The thumb's resting angle and the leg's foot placement use the joint and skin rules above. `AutoMovieHumanF1NativeSites` names the wrist, metacarpal heads and ball of the foot in their respective courses. `AutoMovieHumanF1NativeCalibration` reads the skin at those sites. Validate digit proportions, foot orientation and the bind shares independently when additional people are available.

The former `AutoMovieHumanHeadPrior` ratios and `AutoMovieHumanNeckSection` breadth and depth belong to the original 2D head. The current skull, neck, ear and nose use their local F1 frames, section outlines and nets. The eye assembly also reads the canthi and its biometric priors above. The current trunk carries the sampled cleft, inguinal folds and abdominal guides. The native calibration distinguishes the current neck and head proxy sites from survey measures. Independently measure facial, neck and pelvic profiles before replacing their sample-specific curves. [Face fields](face-one-shot.md) · [Body fields](body-one-shot.md).
