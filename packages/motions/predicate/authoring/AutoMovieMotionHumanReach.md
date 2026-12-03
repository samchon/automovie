# src/authoring/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.measureThreadOpening

## @evidence contracts/development/common.md#meaningful-documentation

The caller supplies a cyclic material boundary at one posed film instant. The result gives its projected centre, winding normal and radial clearance. A typed refusal reports an unusable opening.

## @evidence contracts/development/implementation.md#principled-implementation

Newell's method reads the ordered boundary's plane. The planar polygon checks establish the projected cycle and an interior centroid. The closest projected edge gives the radius of the disk about that centroid.

## @evidence contracts/development/implementation.md#efficient-algorithms

The plane, centroid and edge margin each read the vertices once after projection. The crossing-edge check takes quadratic time in the vertex count. This operation is called while preparing material keys.

# src/authoring/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.thread

## @evidence contracts/development/common.md#meaningful-documentation

Rigid sleeves use their staged opening and socket. Indexed sleeves use the named material boundary on a preceding holder solve. Indexed trousers use the waistband, selected cuff and the cloth between them. An indexed glove uses its sole cuff and the palm chamber in the fabric held by another performer. To fit the five digits into separate stalls, supply the oriented entrances and keep the wearer's body still while its arm fits the glove. A separately held indexed sock takes the seated foot toe-first across its cuff into the closed chamber. The cues resolve on the action clock and sample material at the corresponding film seconds. The sock passage ends with the cuff held. A subsequent indexed-cloth `cuffHandoff` can transfer its named hand pins to the settled ankle frame at that terminal pose, using the same native material integration.

## @evidence contracts/development/implementation.md#principled-implementation

For indexed sleeves, the minimum-jerk axial share places the hand on the measured rim centre exactly at the crossing cue and allows clearance at both ends. Each interval bounds radial loss from the farthest relative vertex travel. The seated trouser route projects the cloth triangles onto the section perpendicular to the cuff line. At the material intervals' endpoints and midpoints it checks the placed leg against the certified corridor, then the posed cloth triangles where the swept bounds may overlap. Its foot centre uses the fitted limb's contact re-aim at the authored openings. The glove reads the cuff at the palm crossing cue and uses its shorter transverse axis to order the wrist rolls. It checks the laid hand against the approach and terminal planes and compares each forearm, palm and digit solid at the material endpoints and midpoints with the faces swept by that cloth interval.

For named glove stalls, oriented mesh selection and entrance triangulation close each finger's patch. The fitted joints are baked to the same stop curves shown on film. Conservative advancement admits a span only when the joint range proof and the combined cloth and bone travel fit the available separation. The distal solids are inside their respective capped stalls at `clear`, and the cap and fabric separation keeps them there. The sock reads the cuff at the toe crossing cue and derives travel from the posed foot and toe solid bounds. At the crossing it measures the displayed toe and heel separately. It checks the posed shin, foot and toe against the convex sweep of each nearby cloth face at the material endpoints and midpoints. From `clear`, the foot bounds lie past the cuff. An axial ray from an interior point of each foot solid can leave through the cuff in one direction and reaches actual enclosing fabric in the other.

## @evidence contracts/development/implementation.md#efficient-algorithms

The sleeve projects its rim at material and authored keys and retains the interpolated centres. The trouser course visits the indexed faces once per material or authored observation to bound the passage. It prepares a sampled face for convex contact only when its swept bounds may overlap, and shares that face among the leg shapes for the same sample. The glove rejects a cuff whose bounding diagonal cannot admit the measured palm. It projects indexed particles once per material or authored key, then reuses each interval's face bounds across candidate rolls. Playback reads the first admitted arm track and the prepared digit tracks.

With named stalls the patch topology is prepared once, material vertices are shared by the wall and cap queries, and the bone bounds are reused by the shapes attached to that bone. A span is split only where the prepared bounds cannot certify it. Playback reads the prepared joint curves. The sock projects the material once at each authored or material key and reuses each face's interval bounds for all three body segments. An overlapping broad phase prepares at most one convex sweep per face for that interval. After heel clearance, a prepared ray index serves the enclosure reads for that material pose. Playback reads the single fitted leg track.

# src/authoring/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.measureThread

## @evidence contracts/development/common.md#meaningful-documentation

The measured opening, clear and end are recommended action seconds for the caller's rigid stage setup. A material sleeve supplies its authored cues on the existing holder trajectory.

## @evidence contracts/development/implementation.md#principled-implementation

Each limb selects its wardrobe geometry and the duration owners for its approach and passage. Direction selects the correct entry and exit.

## @evidence contracts/development/implementation.md#efficient-algorithms

The operation measures the staged entry targets and clock before building any playback track.

# src/authoring/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.openPalmReturn

## @evidence contracts/development/common.md#meaningful-documentation

The selected arm opens and reaches for the caller's palm frame, dwells there on the action clock and returns to its entry joint angles. Preparation reports an unreachable palm or an infeasible clock.

## @evidence contracts/development/implementation.md#principled-implementation

The preparation fits the flat hand against the palm frame and measures its placed palm against the film site tolerance. The return reverses the admitted arm and finger transport.

## @evidence contracts/development/implementation.md#efficient-algorithms

The arm fit and clearance keys are prepared once. The two directions share the fitted transit poses and playback reads prepared joint curves.
