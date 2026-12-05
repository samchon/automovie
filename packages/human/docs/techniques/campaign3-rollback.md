# Campaign 3 rollback and reapplication

## Assembly to preserve

Campaign 2 approved F1 in its reference pose at `c43387567f`. Phase 2.5 retained that form and finalized the compact source at `f5ef5c18e8`. The closing commit `34270b2c26` left the authored geometry intact. Identity-joint neutral had a separate receipt with a visible hip line and unresolved axilla and thumb joins. Compare each pose with the same archived pose when judging the join. [Campaign 2 approval](https://github.com/samchon/automovie/pull/3531) · [Phase 2.5 close](https://github.com/samchon/automovie/pull/3533) · [Neutral findings](https://github.com/samchon/automovie/issues/3171).

PR #4103 began at `af1d232986`. Its exact historical bundle still exported the F1 placed families. The trunk, nose, ear plate and thumb stored section values matched Phase 2.5 in the compared owners. The arm, hand, leg and hallux already differed. Construction refused while resolving the hand divider, with zero closed components and one unresolved eligible trace. The opening PR separately reported an arm construction failure. The early CI receipt records failures in arm phase publication and F1 placement at `32871b3c31`. Use the approved Phase 2.5 assembly for the whole-figure restoration target. [Opening PR](https://github.com/samchon/automovie/pull/4103) · [Early CI](https://github.com/samchon/automovie/actions/runs/45367118312).

The approved reference assembly replays through the current engine at `ff63ce93e4` from its local declaration and placed conic families. This replay produced an indexed body with no emitted diagnostics and confirmed that the old source structure still assembles. The close views show a continuous jaw and neck and a continuous pelvic silhouette that the independently authored Campaign 3 neutral no longer has. The two figures have different original poses. The saved neutral hand camera missed the archived hand and requires its own recorded framing.

The rollback engine also replayed the approved archive with 1,545,080 triangles and no diagnostics. The retargeted hand capture preserves the saved view direction and scale. The older upstream demonstration remains a separate capture subject and reports a folded axilla blend. Its generated mesh does not replace the approved archive for comparisons. The fitted checkout-only modules are excluded from the published package. The archived tool used the local declaration, placement and camera receipt to capture these views. [Archived capture tool](https://github.com/samchon/automovie/blob/7288a717cf92e4125bc1f78421e30a421c7cb13e/test/src/reference-conics/FamilyConicArchivedAssembly.ts).

## Keep, adapt, or pause

| Scope | Finding to retain | Reapplication |
| --- | --- | --- |
| Junction fit | The prepared 2D section bounds let nearby scalar trials reuse the same ranges. Scaled Givens rotations preserve orthogonality in the active set. The same affine replay took stationarity from about `8.39e-4` to `1.70e-14` with the existing KKT thresholds. | Keep these solver and preparation mechanisms where a real connection uses them. Preserve independent admission checks and hold the original material owners through each fit. |
| Loft sampling | Many phases at one station share one prepared read. | Use the engine's station sampler once per station in callers that read several phases. |
| Shared join | The parent supplies the original boundary and its available transverse derivatives. The child starts from the same curve under the declared chart map. | Reuse the rule at a necessary seam on the original body. Treat prepared readers and generic engine fixes as independent of the changed anatomical source. |
| Shoulder and axilla | The accepted reference and identity-joint neutral have different receiving domains. The historical neutral cutter failed seed admission. | Preserve the shoulder wall and arm source and inspect the native ring, its adjacent stock and all refusal routes together. |
| Head, neck and thorax | The accepted model uses one wall across the neck, with local separate features. Two independently authored walls can share jets at the join while remaining inconsistent several centimetres away. The wider replacement experiments made a collar or throat bulge. | Retain the original continuous material. Inspect neighbouring sections and the actual tape path before introducing a new partition. |
| Pelvis and thighs | The accepted lower trunk includes original conic and relief curves and an open split to the native leg rings. In the replacement, distinct lateral and sagittal supports alternately owned the forward silhouette, producing a visible shelf. | Preserve the open trunk split, the native thigh rings and the rear envelope. A different interpolation degree on the same exchanged correspondence did not remove the lateral support competition. |
| Hand and thumb | The original hand and wrist follow one placed subtree with an authored continuation. An inclined replacement finger plane produced fins and crossings. Least-acceleration guides rounded two web entries and exposed a sharper lip at the index–middle web. | Reuse the original palm, hand seams and matched forearm edge as a group. Preserve the path and inspect the visible lip before using the alternative guide. |
| Foot and toes | The continuous leg–ankle–forefoot wall already carries five receiving toe paths. A single changed plane helped the middle webs and folded at the fifth toe. A cut shaped from the person's metatarsal head row removed those crossings, while elongated grooves remained. | Preserve the original wall and toe profiles. Keep the independent head-row observation. Reassess the cut only for a bounded, visibly deficient join. |
| Nails | Local clipping measurements can diagnose interference and say little about the entire figure. | Defer nail shape while visible major joins are open. Keep any needed measurements in visual receipts. |
| Accepted policies | The branch removes realistic-Human automated cases and requires direct visual debugging. Restricted reference data and captures remain local. | Keep the skill and test removal through the rollback. Retain general engine, polygon-man and API compatibility coverage. |

## Digit and nail carryovers

| Part | Reusable work and current disposition |
| --- | --- |
| Finger and toe exterior forks | `9b297ed105` carries the two original fork bearings through the moving parent tangent frame. The little-toe control improved the midpoint angular speed from 1.48 to 6.39 mm/rad and reduced the local bare-control curvature from 6.93 to 0.093 per mm. The prepared frame rule is reusable at a split with this ownership. The former split owner was part of the rolled-back shape, and the long grooves between digits remained visible. [Branching surfaces, sections 4.2–4.3](https://doi.org/10.1016/j.cad.2007.05.004). |
| Toe receiving sections | Preserve the original toe roots and use the metatarsal-head row to locate and check the cut. `167c26850f` derives a roundoff bound so a sampled coplanar section cannot be mistaken for a distal receiving section. The previously measured cut removed crossings and still left long grooves. The protected receiver and the shape of the web need their own checks. [Radiographic measurements of 332 feet](https://pmc.ncbi.nlm.nih.gov/articles/PMC4799308/). |
| Thumb | `b59901851d` identifies the intersection of the native palm and thumb as a source of trim boundaries. Keep that contact rule available. A closed result still showed a visible thenar groove. The separate `db4d620e2c` and `cc1540d456` changes supply clinical MCP and IP flexion axes shared with physics. Reapply those as a pair with the canonical and physics consumers verified. [Registered OpenSim source](https://github.com/nishbo/ms_arm_and_hand/blob/99ac3d066685b4beb77fc381682a700d379d51cc/AAH%20Model/RightArmAndHand_NoMuscles.osim). |
| Ankle and medial arch | `8adba70286` derives the fold reach from the original foot and uses a measured plantar arch. It is independent of the digital web rule. Same-camera regional evidence showed a rounder anterior transition. Re-run it with the restored shank and forefoot before using its shape. [Standing plantar-arch measurements](https://doi.org/10.1186/s13047-021-00461-z). |
| Nail plate and distal skin | `10bff9be80`, `92c7f007d1` and `ecb9d2715e` retain distal phalanx support, fit the crown to the digit's own wall, share the indexed plate outline with the skin, and refine locally near the outline. The archived replacement assembly recorded 20 sites with zero measured clipping. The previous matched two-site nail study took 22.95 s before preparation and 17.09 s after it. The indexed attachment needs the restored destination's original chart and ownership before it can be carried across. |
| Nail station sampling | The restored capture now prepares the original skin station once for each row of 360 phases. The phase addresses and interpolation are identical to the original reader. All ten authored nail-law reports retained their geometry values after timing fields were excluded. The index and hallux relief captures retained all ten PNG hashes and both had zero diagnostics. One matched ten-site run took 20.97 s before preparation and 11.16 s after it. |

### Current fit and nail controls

The archived first elastic solve for the foot fan reported stationarity
`0.00318634` and accepted equality feasibility. Equality polishing lowered
stationarity to `3.32e-16` and violated an inactive inequality by
`3.54e-5`. The row check rejected the polished point. In the matched
preparation replay, scaling the Givens pivots before deriving the rotation
removed the loss of orthogonality without changing admission. The current
fitter is the original damped Gauss–Newton path from master. The elastic
module was removed in the shape rollback. Keep the numerical repair
available for an active-set owner when one is needed.

The nail plate now prepares each cross-section explicitly and shares the
terminal silhouette and crown scan. The ten law outputs match. The
rendered index and hallux controls have the same ten frame hashes before
and after the reader change. Those two controls also repeat their
plate-to-skin fold seed refusals. Their appearance and refusal are distinct
from the earlier successful relief-only controls. Use the archived
indexed shared outline as a comparison when deriving the live attachment.

### Restored ankle and toe-tip inspection

The original continuous shank-to-forefoot wall already supplies the anterior roll and medial arch. Its projected anterior guide peaked at 0.02570 per mm with the original relief and 0.02749 per mm after leaving that relief out for the measurement. The sampled medial arch reached 22.18 mm on this source. Both lateral and medial captures retained the gradual ankle-to-dorsum outline. Keep the restored wall and arch as authored.

The saved front camera had a near plane at world X = 189.127 mm. The first and second toe skins extend to 199.877 mm and 193.068 mm. Matching the front projection while clearing that inherited depth plane revealed both rounded tips. Live indexed incidence found no distal boundary or nonmanifold edge in either 293,688-triangle lower-limb capture. The visible disks were cut faces of the projected image. [Archived source measurement and tip incidence tool](https://github.com/samchon/automovie/blob/7288a717cf92e4125bc1f78421e30a421c7cb13e/test/src/reference-conics/FamilyConicFootWall.ts).

### Pelvic split and receiving rails

The closed trunk's own end is too short for the parent-side join rail.
The physical arc tracer follows both transverse thigh intersections, but
at the medial turn the requested rail passes below the last station of
the trunk. Both thighs are then absent. Admitting the buttock arc by its
exact Bernstein controls still leaves the detached gluteal ends exposed
on the scalloped trunk. Discard that shape and keep the independent range
proof and trace analysis available.

The accepted archive uses an open parent ring divided at a front and a
back fork, a single curved median saddle, and separate native thigh rings.
The split bands carry both arcs and the saddle as shared indexed curves.
The existing overlap-union composer needs two intersections between its
input contours. The calibrated thigh rings were regular but separated by
11.2–14.6 mm in the three candidate section planes. A composer that
requires overlap cannot supply their common saddle. Retain the two
receiving rings and derive the missing curve on the parent.

The optical landmark is the low point of the median pelvic skin. Local
anterior and posterior section shapes determine the nearby tangent
directions. The full and posterior waist-to-crotch tapes are broad arc
lengths. In the inspected case both are population-derived values. After
subtracting the measured existing median trunk arcs, the requested rear
segment is 167.8 mm, longer than the 148.9 mm upper bound for a convex
segment with those end directions. Read the rear fold and anterior groin
as local fields and track the provenance of any estimated arc length.
[Sobhiyeh et al., optical crotch landmark detection](https://doi.org/10.2352/ISSN.2470-1173.2019.16.3DMP-010) · [Takaya et al., infragluteal attachments](https://doi.org/10.1002/ca.70198).

Two rational quadratics carry the stock fork positions, tangents and
sagittal curvature. The measured crotch height fixes their shared low
point's elevation. Its fore-aft position is an ESTIMATE from equality of
the two endpoint curvatures. A separate spatial G1 crossline control
retains the actual thigh tangent planes on the medial arcs. With the
horizontal receiving ring at the low point's height, the central surface
rises 1.75 mm toward the thigh. The original inward phase needs about
4.14 mm more native station before the same cubic departs vertically
without rising. Using a projected chord to select the receiving direction
gives pointwise departures across the medial arc, but the complete rail
reverses its transverse orientation at the centre. The source needs a
regular directed rail and its transverse derivative over the complete
connection. [Gabrielides et al., branching surfaces and cross tangents](https://doi.org/10.1016/j.cad.2007.05.004).

## Reapply by cause

The station sampler is already present on master for conic loft and aperture readers. Keep the following independent changes available by their original commits. Before reapplying, check the receiving owner and its actual dependencies.

The conic declaration subdivides station intervals using their already
evaluated endpoints. Each retained midpoint supplies the next two intervals.
Each cap prepares at most two interior sections for all of its outlines.
The trunk, index finger, hallux, a two-cap index control and an uncapped leg
retain identical serialized declarations, layer receipts and twenty clay
images. In one profiled comparison the trunk declaration took 20.60 ms
before and 14.72 ms after. Times varied across the five cases. The instrument
measured the declaration separately from the sampled skin.
[Archived tip measurement tool](https://github.com/samchon/automovie/blob/7288a717cf92e4125bc1f78421e30a421c7cb13e/test/src/reference-conics/FamilyConicTip.ts).

Fixed layouts prepare their anchor offsets, feature frames, dependent
anchor order and arc limits before reading station values. These layout
relationships are shared by the loft, reflected features, toe caps and
probe readers. All five declaration hashes and twenty renders also match
with layout preparation. The second profiled trunk comparison took
21.71 ms before and 15.95 ms after.

Expanded relief heights carry their original authored count. The count
tool reports the same 34 nets, 37,014 stored heights and 58,437 expanded
heights, with byte-identical text and JSON. Empty-space probes prepare
their original wall from each participating family and share it between
adjacent pairs or reflected sides. All 13 probe records match the previous
capture output exactly. Use `FamilyConicFigure --empty-probes` to inspect
points and derivations without drawing the skin.

The median partition was reapplied at `a8a489792a` as a shared Engine operation. It preserves the complete crossing witnesses in the existing Engine fixture. The fixed Phase 2.5 construction replay kept all 1,545,080 triangles, no diagnostics and identical PNG hashes for six whole-body, pelvis and hand views. Shape source changes return only when they are usable at the original connection, beginning with the [isolated shoulder baseline](armscye-join.md#restart-from-the-original-surfaces).

| Independent change | Commits to inspect |
| --- | --- |
| Active-set orthogonality on the opening PR fitter | `9460f130f2`. Master has the older fitter and does not provide the same active-set owner. |
| Scalar bracket and prepared section and rail reads | `d262859536`, `f514045d88`, `63bb324934`, `45b88fc321`. Keep the Illinois selection and range reader together where the caller needs both. |
| Generic mesh crossing and winding preparation | `21f457960c`, Engine portions of `53c7b2cbfc`, `59d76f0fc9`. Use the fixed geometry and witness order when checking the port. |
| Shared face incidence and structured grid work | `d13b0bea0c`, `52a8363446`, `bc415c80e4`, `eefe0c939a`, `4d3023c531`. Preserve mastered eager trim reads and select only the applicable ownership changes. |
| Shared welded topology and piece reads | Engine portions of `ba39471ade` and `5138e755aa`. These are useful when one capture reads both from the same emitted skin. |

The heading below describes the shape rollback, which runs independently of these engine ports.

### Shape sequence

1. Reproduce the accepted original assembly and preserve the close clay and guide passes for each neighbouring owner. Record the reference and neutral poses separately.
2. Remove the independent replacement shapes as a group and preserve the current engine and unrelated upstream changes. Retain the rejected implementations in Git history and their observations in the supervision record.
3. Apply one connection change at its source, with the other original curves held. Document the rule and open the actual neighbouring and whole-figure frames before adopting it.
4. Derive regional parameterization separately. Where the connection depends on a parameter, document the dependency and verify the parameter and joint changes separately.
