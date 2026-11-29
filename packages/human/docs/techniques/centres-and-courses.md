# Centres and courses

How a person's measures reach the figure's courses, what each course is centred on today, and what is decided and open for the trunk, the neck and the head. The JSDoc of `src/generation/AutoMovieHumanF1Centres`, `AutoMovieHumanF1CourseLaw`, `AutoMovieHumanF1SegmentLengths`, `AutoMovieHumanF1NativeCourse` and `src/generation/AutoMovieHumanMaterialCourse`, `AutoMovieHumanCourseRuns` holds the formulas.

Statements marked *measured 2026-11-17* were measured that day on f1 by the tools and tests named beside them; statements marked *recorded* come from that day's supervision record and were not re-measured for this note.

See [Human verification](../../../../.agents/skills/human/verification.md) for the current skin checks.

## The three centres of a part

| Centre | What it is | Where it lives |
| --- | --- | --- |
| Joint centre | The origin of an articulated segment of the bind skeleton. A segment length moves the joint centre at its far end. | `AutoMovieHumanF1Placing.CHAIN`, edited by `AutoMovieHumanF1SegmentLengths.chain` |
| Loft centre line | The line a family's sections are charted and star-shaped about. Today it is the course through the family's centres; `IFamily.origin` can shift it in the section chart without moving the section planes. | `IFamily.centres`, `IFamily.origin` |
| Scaling centre | The point of a section a tissue ratio holds still, where the skeleton crosses the section plane. | `AutoMovieHumanNativeFamily.ISpec.centre`, not passed by any caller yet |

A course centre that is no joint centre is either a landmark origin (the hip centres' midpoint, suprasternale, the bitragion midpoint, tragion, subnasale) or an authored datum stored in a segment's frame. `AutoMovieHumanF1Centres.inventory()` lists every centre of every family with its kind and its rule, and `AutoMovieHumanF1Centres.local` gives a datum's coordinates at a person: spread with its hand or foot, scaled with its digit's last bone, moved with the joint centre it is anchored to.

## Material stations

A family's knots, tips, relief windows, rails, sites and scale profiles are stations of one coordinate, the arclength of the reference's course. A segment length does not move any of those numbers. It stretches the stretch of course they are laid along:

- the person's chain moves the joint centres, and the assembly places each course's centres on it;
- the run between two consecutive centres keeps every station at its place within the run, and the next run translates (`AutoMovieHumanCourseRuns.smooth`): each run has one ratio, and across each interior centre the two neighbouring ratios blend over the turn's own half length, so the map and its first two derivatives are continuous and every run end goes to its run end exactly;
- the family is lofted on the person's course read through that map, `G(s) = F(m(s))`, with the frame's 2-jet by the chain rule (`AutoMovieHumanMaterialCourse.create`).

The course's speed is then the run's ratio and no longer one. The same pattern places the breast's projection (`AutoMovieHumanNativeProjectionCourse`).

Rejected, with the reason read in the code:

| Approach | Why it is not used |
| --- | --- |
| Map every knot, tip and window into the person's arclength (`ISpec.station`) | `AutoMovieHumanNativeFamily.create` falls back to knot-sampled controls for a non-identity map, and each protected junction, rail interval, root range and profile anchor then compares a function of the reference's stations with one of the person's. |
| The pose map (`AutoMovieHumanConicPose.map`) | It keeps slope one on every run, as a rigid bone under a pose needs, and puts a bone's whole change of length into the span of the turn before it; a bone shortened by more than that span is refused. `repose` takes `"material"` for a person and maps no station. |
| Piecewise-linear run map (`AutoMovieHumanCourseRuns.map`) | Its slope jumps at every run end, so a function composed with it loses its first derivative there. |

A consequence of exact run ends: a run beside a changed run takes a ratio slightly off one. With the knee's 40 mm half length and a shank 1.1 times as long, the thigh's ratio is `(L - 1.1 * 5 h / 32) / (L - 5 h / 32)`, 0.9986 on f1's 438 mm thigh, 0.6 mm over the whole run. The joint centres are exact; the stations between them are carried to within that.

### The root a host owns

A limb's first centre is its joint centre, inside its host, while its skin begins at a rail on the host's skin: the leg's first knot stands at station 104, on the trunk's end. The host places that rail, so the stretch up to it is a run of its own with the same end on both courses (`AutoMovieHumanMaterialCourse.IHold`), and the bone's run starts past it. The leg holds up to the middle of its root handoff and keeps the original course on its skin datum as its skin root.

*Measured 2026-11-17*: carried from the hip centre instead, a thigh 0.9 times as long lifted the leg's first ring 10.4 mm into the trunk's end, and the split's band folded along the rail, a level light line across each upper thigh (`family-conic-figure/2026-11-17T10-00-43.666Z/case-length-thigh-0.9/hip.front.clay.png`). `test_human_f1_native_course` holds both readings: 10.4 mm unheld, under 1 mm held with the held end exact. The arm has no hold yet: its root zone lies inside the shoulder turn's window, which is the armscye's redesign ([the armscye as a shared-loop join](armscye-join.md)).

A course whose speed is not one hands its children's bands a station jet that is not an arclength jet. Whether the split's, the continuation's and the port's band readers convert it was not checked; with the root held the leg's speed at its rail is 1.007.

### What is generated

| Length | State |
| --- | --- |
| Upper arm, forearm, thigh, shank, hand length and breadth, foot length and breadth, the fingers' and the thumb's bones | Generated through the arm's, the hand's, the leg's and the digits' courses. The limb's skin root follows the person's own course, carried by the root law (arm) or translated onto the same skin datum (leg), so the handoff from the root to the bone course keeps one set of section planes. |
| The same lengths on the arm's side, at the armscye | Refused by the shared-root law, *measured 2026-11-17* on the case with every limb length at 0.9: `arm: no sign bracket on the original root-facing source ray at column 95`. The armscye's loop is a recorded table (centre, semi-axes and one share per clock in the trunk's chart) that `AutoMovieHumanF1NativeRootLevel` re-levels per clock in the arm's caliper frame at station 42. f1's frame is bit-identical to the recorded basis, so f1 never runs the solve. With the elbow moved along the humerus the shoulder turn's angle changes, the frame at 42 tilts by about 0.07 degrees, and under the arm (trunk address [551.46, 1.642]) the level rises from 0.25538 to 0.25671 while it stands at 0.26078 at the loop's centre: the level is not monotone along the ray there, because the trunk's skin under the arm runs nearly along the arm's axis. Any moved arm is refused on that fold arc. The loop is to be the trunk's skin cut by a plane fixed in the thorax's frame (`test/src/reference-conics/FamilyConicArmscyeRule.ts`), generated for the person, with the shoulder's join; the levelling law is not repaired. |
| `pelvisToThorax`, `thoraxToHead` | Generated through the trunk's material map and the neck's reliefs (`AutoMovieHumanF1TrunkLength`). See the trunk below. |
| The root's height | Generated (`AutoMovieHumanF1SegmentLengths.stand`): the pelvis moves along the vertical so the ankle's centre keeps f1's height over the floor. The foot spreads only along and across its sole, so the sole stays on the floor. The trunk's course moves with the pelvis, the leg's skin root takes the pelvis's move, and a datum placed at the person is read on the person's trunk course. *Measured 2026-11-29* at a 2 mm chord: the lowest skin point stands at -1.53 mm on f1, -1.54 mm with the thigh and the shank 0.9 times as long and -1.58 mm at 1.1 times, every case with no diagnostic; without the law the longer legs' soles stood about 78 mm under the floor. At 1.1 times the legs' meshes take twice the rows along the thigh and the shank (325,218 triangles a leg against 222,946), at the same median edge of 2.2 mm: the cost of a course that runs faster than its material stations, not a change of form. |
| A person's lengths under a pose | Refused: the pose map and the material map are not composed yet. |

Toes have no bone lengths of their own: no source in this package gives them, so they follow the foot's length.

## Where today's courses stand

*Recorded*: every stored course is reproduced bit for bit from its centres; the courses stand off their sections' own centres by up to 41.5 mm on the trunk (20.9 mean), 29.4 on the arm, 31.0 on the leg, 23.8 on the hand and under 1.8 on the fingers; no turn of f1 folds, the least margin of the turn rule `h > (15 / 16) theta r` being 1.11 at the thumb's second joint.

The limbs' courses are bone lines with corners: the arm's leaves the thorax through two thorax datums (`armRoot`, `armTurn`) and reaches the bone line only at the elbow. By arithmetic on the stored chain's offsets (not a tool reading), `armTurn` stands about 22 mm lateral of the line from the glenohumeral centre to the elbow at its own height, so a longer upper arm turns the second run by about 0.4 degrees at +10 % and changes the shoulder turn's angle by as much. The half length follows it by keeping the turn's set-back (`AutoMovieHumanConicPose.halves`).

A section's chart phase is the polar angle about the course point, so the loft centre fixes the star-shape margin, the sampling round the section, every relief window, every port loop and seed. Moving a family onto its centre line is therefore a batch of its own with every dependent laid again: the wall converts exactly (`AutoMovieHumanConicRecentre.shift`), the nets need `AutoMovieHumanConicReliefRecentre`, and the loops, seeds and rails are read again.

## Trunk, neck and head

Today they are one family: 31 knots of a `bilateral(1)` tape hull on a straight two-centre course up the figure's vertical through its origin, level sections from 28 mm above the course's foot to the crown, and 21 height nets for everything inside the hull.

### Decided

- **Torso sections stay level.** ISO 8559-1 takes the bust, under bust, waist and hip girths horizontally, so a girth checks a lofted section only on level planes.
- **The sections are to be centred on the origin line**: the area centroids smoothed along the course at half the mean guide reach (`AutoMovieHumanF1TrunkCentre`; *recorded*: least back to front reach ratio 0.343 to 0.671, least star-shape margin 0.456 to 0.483, origin line slope at most 0.32 mm a millimetre).
- **The forms a level section cannot hold leave the trunk family**: lips, lids, the alae and the ear's folds become families of their own in the head's frame, and the breast one mound.

### The head's height, generated

`headHeight` is the head above the bitragion midpoint to the vertex along the trunk's course: f1's crown datum, 142 mm. ANSUR II reads the stature's same part as tragion to top of head (women 126.5 mm, SD 6.5). The crown follows the field (`AutoMovieHumanF1SegmentLengths.local`), and the trunk's map stretches the cranial vault evenly from 845 mm on f1's course up to the crown (`AutoMovieHumanF1TrunkLength.VAULT`), rounded over the same 20 mm window. The ear reaches 820.7 mm and the nose's band 801.2 mm, so the window under the vault clears both. The face, the eyes, the ears and the nose stand rigid on the head, and the ports there see no change of the wall under them.

*Measured 2026-11-29* at a 2 mm chord on the native path, the head's height at 0.915 and 1.085 times f1's (ANSUR II women's 5th and 95th percentiles of tragion to top of head): both realize with no diagnostic, 1,495,540 triangles and 343 edges folding by 60 degrees or more as f1, the vertex 11.15 mm lower and higher, and the ear's top unmoved. The side and oblique views read as a lower or a higher vault on f1's face.

### Why a trunk length was refused

Three findings by landmark arithmetic on f1's trunk stations (the pelvis's origin at 124.8 mm, suprasternale at 635.5, the bitragion midpoint at 783.0, the course's end at 925.0), *measured 2026-11-17*:

1. The course has no joint station, and the datums stored in the thorax's and the head's frames are stations of it. With the run from the hip centres' midpoint to suprasternale stretched by one ratio, the arm's root datum (station 520) follows its thorax frame rigidly while the wall beneath it follows the run: 11.5 mm apart at +10 %.
2. Rigid blocks do not fit inter-person variation. Taking ANSUR II women's iliocristale and tenth rib heights as shares of trochanterion to suprasternale (0.310 and 0.436, from 995.7, 1056.3, 845.4 and 1329.7 mm in `docs/sources/ansur-ii.md`) puts f1's free waist between stations 283 and 347, 64 mm; a tenth more `pelvisToThorax` (51 mm) taken there alone is a local ratio of 1.8.
3. The neck is oblique. In front it runs from suprasternale (635.5) to the jaw (about 703, the station where the hull's front extreme rises from 58.8 to 97.2 mm between the knots at 696 and 716); behind it runs from cervicale (about 705, by ANSUR II women's cervicale and suprasternale shares of stature, 0.857 and 0.816) to the occiput (about 783). A level-section stretch between 636 and 703 stretches the neck's front and the upper back; one between 705 and 783 stretches the nape and the whole lower face.

Finding 3 was the measured need for the neck's own course; the neck's reliefs answer it within the one family. Finding 1 says what the torso needs within the one family: its segment origins as run ends (`AutoMovieHumanF1NativeSites.runs` already reads them), and the thorax's datums carried along the course by the same map.

### The trunk's length, generated

`pelvisToThorax` moves suprasternale along the trunk's course, keeping the thorax's offset square to the course. A longer trunk is taller, not leaning further forward. The trunk's sections keep f1's material stations, and the course reads them through one C2 map (`AutoMovieHumanF1TrunkLength.map`).

The map's corners are the hip centres' midpoint, iliocristale, the tenth rib, the chest point, the axilla and suprasternale. Each landmark sits at ANSUR II women's mean share of the trochanterion-to-suprasternale length and moves by its regression slope on that length times the change (`docs/sources/ansur-ii-trunk-ratios.md`); between corners the move is linear, rounded over each corner. The slopes are 0.46, 0.57, 0.72 and 0.88 at shares of 0.31, 0.44, 0.67 and 0.81. So the map is neither one ratio nor a rigid thorax over a stretching waist, the two answers findings 1 and 2 ruled out. The pelvis below the hip centres is rigid. The thorax, the neck and the head above suprasternale translate. Each corner is rounded over 20 mm either side, about the landmarks' residual scatter.

Whatever the thorax carries below suprasternale rides the same map. The breast's joint centre and the thorax's own datums move by the map at their own stations. The humerus moves by the map at its own centre, station 573, the middle of the armscye's span on the wall. Carried by the map at `armRoot` (station 520), the arm's root stood lower than the wall at the armscye's top, and the root's level solve refused it there. Datums placed at the person and read on the wall (`armpit`, `breastFan`) find their material station through the map's preimage.

*Measured 2026-11-29*, realized at a 2 mm chord on f1's native path, every case with no diagnostic:

| Case | Triangles | Edges folding 60 degrees or more |
| --- | --- | --- |
| f1 | 1,495,540 | 343 |
| `pelvisToThorax` +10 % | 1,495,464 | 345 |
| `pelvisToThorax` -10 % | 1,491,352 | 343 |
| `thoraxToHead` +15 % | 1,502,740 | 342 |
| `thoraxToHead` -15 % | 1,502,740 | 346 |

ANSUR II women's 5th to 95th percentiles of the two lengths are about plus or minus 9 % and 15 %. The new folds are one edge each at the armscye's front, 63 degrees at a tenth more trunk, beside f1's own armpit faceting, and f1's fold under the chin, 63 to 67 degrees at the shortest neck. With the breast's root carried rigidly by the wall at its anchor, its cap stood 8 mm off the stretched wall at plus or minus 10 %, a crescent rim round its foot, which the root's stretch removed. f1's bound neutral is unchanged, byte for byte.

### The neck's length, generated

`thoraxToHead` moves the head along the trunk's course, like the trunk's length. The neck between suprasternale and the head stretches as one ramp from suprasternale's level up to the head's underside, and the head stands rigid above it. In ANSUR II cervicale moves 0.50 of the neck's change at 0.38 of its length (`docs/sources/ansur-ii-trunk-ratios.md`), so the back of the neck stretches about evenly from suprasternale's level. The bottom of the ramp is level.

The top is oblique, finding 3 above (`AutoMovieHumanF1TrunkLength.NECK`):

- in front, the menton at 703;
- under the ears, 755, 16 mm under the lowest ear point (771.2 at 81 degrees), so the ear and its root ride the head;
- behind, the occiput at the bitragion midpoint's level, 783.

The top is flat between 80 and 100 degrees of phase and turns to the front's and the back's by the quintic smoothstep in the phase. The map ramps the neck to the side's level. Two reliefs along the course, one in front and one behind, add the difference between each phase's ramp and the level one (`AutoMovieHumanF1TrunkLength.reliefs`). The difference vanishes under the ears and outside the neck, where each net's outer rings stand. Each net is the cubic quasi-interpolant of the difference at its controls, 4 mm and 5 degrees apart.

*Measured 2026-11-29* on a neck 10 mm longer: the total move along the course completes at 703 in front, 750 to 755 at the sides and 783 behind, and at cervicale's level behind it is 5.6 mm. The map is a sum of rounded piecewise-linear moves, not a solve over runs, so a change moves nothing outside its own stretch: the trunk below suprasternale's window stays exactly, and the whole head moves 10.10 mm, the along-course part of a 10 mm longer offset. A solved run map (`AutoMovieHumanCourseRuns.smooth`) had lent each neighbouring run a little, -0.22 mm below suprasternale and 10.15 to 10.41 mm over the head, and the arm's root level solve refused that 0.5 mm under the arm.

### Open

- Which way the neck's and the head's sections face. Planes square to the neck's lean (f1's centre line leans up to 0.61 mm a millimetre between 646 and 740) are near parallel to the mandibular plane, which would lay the floor under the jaw along the sections. The choice needs the star-shape margin and the grazing angle of the jaw's floor over the candidate courses (`test/src/reference-conics/FamilyConicStar.ts`) before any refit.
- The pelvis's height below the hip centres has no field yet.

## Sources

| Source | Read | Used for |
| --- | --- | --- |
| ANSUR II, this package's notes `docs/sources/ansur-ii.md`, `ansur-ii-trunk-ratios.md`, `ansur-ii-course-measures.md` | read in part: the rows named above | Landmark heights as shares, segment length variation |
| ISO 8559-1:2017, this package's note | read in part: the girth definitions quoted in `AutoMovieHumanF1NativeSites` | Level girth planes, the neck girth's plane |
| `docs/techniques/joint-logic.md` | read in full | The turn rule, the neck's kind |
