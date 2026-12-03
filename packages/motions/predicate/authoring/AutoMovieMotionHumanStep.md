# src/authoring/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.locomote

## @evidence contracts/development/common.md#meaningful-documentation

The terrain contract identifies the path-facing walk and the fixed-yaw walk to one destination ahead of both headings. It describes the required entry plants and the fitted rocker frame.

## @evidence contracts/development/implementation.md#principled-implementation

The stepped dispatcher admits a fixed-yaw terrain walk from rest to rest when travel lies in the forward half-plane of both the entry and authored yaw. The native planner fits each footprint to the terrain at the authored yaw, then composes heel and toe rockers about that fitted frame. Ground checks and reach limits are the ordinary native walk's checks.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation reads the route and fits each footprint before placing the walk. Playback reads prepared tracks without querying the terrain.

# src/authoring/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.shuffle

## @evidence contracts/development/common.md#meaningful-documentation

The command names how the direction, repetition, turn, and lead change place the feet. The phases own lift, landing, and follow timing. It records the bearing windows between swings, the step closing events, and parameter refusals.

## @evidence contracts/development/implementation.md#principled-implementation

The IBA footwork order keeps the feet from crossing. Each straight swing uses minimum-jerk travel above the shared bearing band, with the authored landings and the required apex as keys. The free ankle's range is read against its prepared hip. The pitch correction turns the foot about its metatarsophalangeal joint and extends its toes in opposition. The final pelvis fits the corrected ankle height under the legs' reach ceiling and keeps the nominal ankles' horizontal travel.

## @evidence contracts/development/implementation.md#efficient-algorithms

One foot schedule supplies the nominal paths, swing range, and plants. Preparation refines the prescribed paths at the shared film bounds. A changed swing supplies the final pelvis and knee-swivel fit before playback. Sampling reads the returned curves and closes each leg analytically.

# src/authoring/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.slip

## @evidence contracts/development/common.md#meaningful-documentation

The documentation gives the standing plants required at onset and the adjacent placement, matching bearing plane and shared tangential motion required at a sliding entry. It states the clock and friction bounds, the full-span bearing windows, the straight zero-rate turn event and the exit velocity handed to subsequent authoring. A continuation must meet the film's position and rate refinement.

## @evidence contracts/development/implementation.md#principled-implementation

The command checks the displayed sole sockets and uses the Engine foothold admission and Coulomb slide. A continuation also checks the preceding two ground bearings, fixed plane, body and ankle rates, and the clock range required to read them. A negligible departure from the grade can use the straight branch. The Engine supplies the exact straight turn time and displacement when the incoming uphill rate reaches zero. The constant-acceleration position coefficients follow from each parabola's opening rate and secant. A transverse Coulomb continuation transfers the actual Hermite position in the two tangent coordinates. The Bernstein controls bound the dropped normal position and the difference between the derivative of the fitted position and the Engine's velocity curve. Both errors must account for at most one millimetre of movement over the clock. The joints hold their entry angles.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation checks the fixed entry state, resolves its bones once and admits one reference sole. A straight or frictionless continuation reads only the endpoint plus any turn from the Engine. With transverse friction, it traverses the original integrated intervals once and bounds each cubic from its retained knot data. Playback selects a prepared interval by time and evaluates its coefficients and the held joints. It needs no integration, foot fitting or ground query.
