# f1's rules

Every rule and coefficient f1's construction reads, with its basis. The numbers of its sections and nets are not here: `FamilyConicInventory` lists them by control group, each with its meaning, unit, frame, segment and anatomical role.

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
| Axillary floor between the arm and trunk rails | `AutoMovieHumanF1ArmRoot.interiorGuide` | ESTIMATE, one local rail chord above the lowest traced contact. Fit to the F1 scan's front and back clearance. Both owner surfaces and the blend's boundary jets are preserved. |
| The thumb's ray over the thenar | `AutoMovieHumanF1FingerThumb` | ESTIMATE for the four sections inside the hand, own for the rest |
| The crotch's fork and its arch | `AutoMovieHumanF1.CROTCH` | Source for the arrangement: HM08's strip between the thighs. Depths own |
| The wrist's band | `AutoMovieHumanF1.WRIST` | Own |
| The breast's port, rail and fill | `AutoMovieHumanF1.mammary` | Own; its projection's scale is derived |
| The ear as one loft of rings | `AutoMovieHumanF1Auricle` | Source: HM08's rings; radii and heights own |

## Head and walls

| Rule | Owner | Basis |
| --- | --- | --- |
| The nose as a loft on the face's port, each nostril a `diff` | `AutoMovieHumanF1Nose`, `AutoMovieHumanF1Nostril` | Construction: a loft, a port and a cut. Every section, rail and profile number is own |
| The eyes and the mouth | `trunk.eyes`, `trunk.mouth` | None yet: nets of heights cast from f1. No person's input moves a lid or a lip |
| Every other net of the trunk, limbs, nose and ear | the families' `reliefs` | None yet: heights cast from f1, scaled with the site they lie on |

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
| The trunk's breadth at the shoulder's joint follows the joints, not the chest's tissue | `AutoMovieHumanF1NativeBuild` | Source: MakeHuman's weight targets, 0.3 to 0.8 % there against 4.5 to 6 % at the chest. No coefficient of its own |
| Stations follow the bones | `AutoMovieHumanConicPose`, `AutoMovieHumanF1TrunkLength` | Derived |
| How weight changes each site | `FamilyConicBodyCaseResolve` | Source: MakeHuman's weight targets. The skull, neck, hands and feet do not move; the breast was not read; the forearm's least, 1.017, is held at 1 |
| The length cases' ratios | `FamilyConicBodyCases` | The native round's own, 0.9 and 1.1 |

Calibration on other people and held-out validation belong to #3175 in #3205.
