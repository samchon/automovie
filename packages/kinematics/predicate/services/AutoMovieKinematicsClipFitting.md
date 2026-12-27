# src/services/AutoMovieKinematicsClipFitting.ts#AutoMovieKinematicsClipFitting.fit

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The recording, the declared map, the receiving rig and the compared pose determine the fit. In `fitClip.ts`, each contact names a chain. Its links identify the coordinates affected at each boundary. A coordinate shared by several chains records which sides of the boundary have contacts, independently of their names and order.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

`fitContactPlaces.ts` fits one constant place per span by least squares. `transferAttitudes.ts` uses closed joint formulas and `chooseAngleBranches.ts` chooses a branch over the recording. `measurePoseRate.ts` uses three-point Lagrange differentiation where two neighbours exist and the secant with one. A contact on only one side selects that side when it supplies two neighbours. Contacts on both sides keep the ordinary centered estimate. Jumps separate the samples and repeated recordings share a seam rate.

For omitted tracks, `measureOmittedTrack.ts` uses [glTF 2.0 Appendix C](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#interpolation) with tangents scaled by the span in seconds. It checks the stationary points of scalar values and squared vector distances. For normalized quaternions it checks zeros and stationary points of the cosine of the half-angle to rest. A normalized chord covers the shortest linear rotation arc. The geometry root solver isolates ambiguous roots with a Sturm sequence. Only admitted mappings claim a target.

`sampleClip.ts` tests midpoints against half the declared error until the time tolerance prevents further subdivision. `keyClipPoses.ts` keeps contact edges and jumps. A displacement and angle bound within half the tolerance saves a pose sweep. An unbounded slide requires the sweep. `reduceClipKeys.ts` splits at the largest sampled error above the full declared tolerance. The reported errors cover the samples. `settleClipFit.ts` reports a nonpositive time tolerance and uses the documented default.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`measureOmittedTrack.test.ts` varies component, time scale, interpolation and rotation axis. `AutoMovieKinematicsClipFitting.test.ts` varies link counts, joint axes, mirrored recordings, scale and proportions on an excavator, legged rigs and chains. It checks findings for jumps, missing names and unreached contacts. A single hinge turns with equal and opposite slopes at a contact boundary. Moving the lone starting or ending contact among two contacts on the other side preserves the centered rate and the order of the warnings. Two contacts on the same side retain that side’s slope.

- satisfied: true
