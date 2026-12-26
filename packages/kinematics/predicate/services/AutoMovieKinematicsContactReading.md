# src/services/AutoMovieKinematicsContactReading.ts#AutoMovieKinematicsContactReading.read

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the relations of a phase, the site surfaces of the rigs and the movement. `holdFrame.ts` reads the original site in its link by number. `placeRelationSites.ts` first places the requested frame from the relation, then applies the transform from that frame to the site. A shift or turn of the request therefore leaves the surface in its declared place on the link. A frame without a site supplies its own place.

The earlier scan of the call path for action, body-part and object names found mechanism and geometry terms such as joint kinds, lever arm and wheel axle. The site lookup uses only body and site indices and the kind of site owner.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Places contact outlines, normals, and moving-bearer Hermite curves (`packages/kinematics/src/internal/mass-movement/fitContactWay.ts`, citing Burden & Faires (2011) Ch. 3.4 via `@reference`) by adaptive bisection derived strictly from the motion knots and declared staging tolerances (`tolerance.distance`, `tolerance.angle`, `tolerance.time`), with no output-frame-rate sampling and no undocumented numerical literals.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Code inspection (`packages/kinematics/src/internal/mass-movement/{readMassContacts,preparePhaseContacts,fitContactWay}.ts`): stateless per-phase contact reading with per-call sweep caching, adaptive Hermite subdivision derived from declared tolerances (no `FRAME_STEP`), and explicit findings for missing bearer movement, open directions, non-overlapping sides, or missing friction. Covered by `AutoMovieKinematicsContactReading.test.ts` and `preparePhaseContacts.test.ts` (including time-scale invariance across `0.01 s`, `1 s`, and `10 s`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`packages/kinematics/src/services/AutoMovieKinematicsContactReading.test.ts` checks the tracks of an excavator, the tread of a rolling wheel and contacts between slabs. For one point against a bare frame it checks the push on level and inclined supports with the site on either body and the frames in either order. For overlapping patches it checks both clipping edges after a translation folded into the first frame and a further offset from it.

`packages/kinematics/src/internal/mass-movement/preparePhaseContacts.test.ts` checks open directions, sliding contacts, a rotating footprint, moving holders and missing movement. The public cases alone do not verify the full call path. Check the engine run for this revision, including `prepareReserveReader.test.ts`, before judging the promise again.

- satisfied: false
