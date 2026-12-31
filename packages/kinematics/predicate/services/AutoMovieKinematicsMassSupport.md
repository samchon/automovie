# src/services/AutoMovieKinematicsMassSupport.ts#AutoMovieKinematicsMassSupport.measure

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[measureMassSupport](../../src/internal/mass-movement/measureMassSupport.ts) compares the force and the moment that a motion asks for at one moment with what all contacts together can bear. The mass passes ask it through `passes.measureSupport`, which the [compiler](../../../compiler/src/internal/staging-compilation/registerPasses.ts) binds to this operation. [prepareBearingMeasure](../../src/internal/motion-measuring/prepareBearingMeasure.ts) runs the same function where a motion is measured. The question holds contacts, a mass and accelerations, and no rig, action or sequence.

Geometry owns the vector arithmetic and the quadratic program. Physics gives the region of round cones without a limit. Kinematics states the rows of the contacts and chooses the path. No pose is solved.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. No contact and an unknown friction are refused before the force is added up. The force of each contact is sought only with `loads` and a reserve that is not negative. An unloaded body whose contacts need no force solves nothing.
- Direct calculation: reviewed and applied. [measureFlatSupport](../../src/internal/mass-movement/measureFlatSupport.ts) takes the hull of the contacts where parallel forces decide the region. [shareMassLoad](../../src/internal/mass-movement/shareMassLoad.ts) shares such a load by the lever.
- Solving: reviewed and applied. The unknowns are the boundary of the support region and, on request, the corner forces. The bounded solver handles coupled reactions and limits. Its input is the force and moment at one instant. It does not integrate the movement.
- Decomposition: reviewed and applied. One force and one moment couple all contacts, so they are solved together. The rows of each contact are written apart.
- Bounds: reviewed and applied. [readContactWrench](../../src/internal/mass-movement/readContactWrench.ts) takes a sum as zero within 64 machine epsilons of its terms. [measureBoundedSupport](../../src/internal/mass-movement/measureBoundedSupport.ts) refines a border to the tolerance of the question and answers `undecided` when its rounds end. [braceMassLoad](../../src/internal/mass-movement/braceMassLoad.ts) adds the planes that an answer passes, in at most 128 rounds, and answers `undecided` after them.
- Simplification: reviewed and applied. The corners of a contact lie side by side, so the rows are written in one pass over them. The flat answer of the region is handed on to the forces. No timing exists for the present source.
- Approximation: reviewed and applied.
  - Contacts with a limit use a pyramid of 16 edges inside each friction cone. In a normal section of a single cone the smallest radial ratio is `cos(pi/16)`, a loss of less than 1.93%. In exact arithmetic the inner constraints restrict the feasible region. That ratio gives no relative error bound on the reserve of the coupled problem. The distance to the round region is not calculated.
  - Where that pyramid finds no support, [excludesRoundSupport](../../src/internal/mass-movement/excludesRoundSupport.ts) asks a pyramid around the cone. Support is denied only if this one fails too, and otherwise the answer is `undecided`.
  - The corner forces may pass a cone by a share of the whole force. This share is the tolerance over the length of the contacts and the number of corners, between `1e-9` and `1e-3`. All corners together therefore move the line of the force by no more than the tolerance, unless the numerical floor of `1e-9` is the greater one.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[prepareBoundedSupportSolver](../../src/internal/mass-movement/prepareBoundedSupportSolver.ts) retains the last question about feasibility within its reader. Equality requires the same contact data in the same order, line, height, force vector, twist, rounding allowance and requested tolerance. A different question needs its own witness or search. Before a program, contacts without a limit of force size are asked for the least corner forces that the six equations of equilibrium admit, first from the forces of the preceding witness and then from none, and either is a witness only where every corner keeps its cone. The previous answer only applies to the inscribed pyramid. Its failure cannot rule out the round friction cones.

[preparePyramidSeparation](../../src/internal/mass-movement/preparePyramidSeparation.ts) seeks a wrench that separates the demand from the inscribed pyramid. It proves it on the scaled rows with their rounding and the residual that the solver allows. A proof that fails leaves the original solve and the starting forces of the next load as they were.

When directional refinement cannot add a corner or reaches its round limit, [measureBoundedSupport](../../src/internal/mass-movement/measureBoundedSupport.ts) reports the largest measured excess over the individual side allowances in the last round. A stalled directional probe can leave that distance unknown. The direct and prepared readers keep these outcomes undecided. The reported excess describes the sampled directions and cannot certify the remaining region.

[prepareReserveReader](../../src/internal/mass-movement/prepareReserveReader.ts) shares one piece index between movement cuts, vessel coordinates and link placements. It sums the masses in their given order for one unchanged part list. A different list after release or filling gets its own sum. Each step decides once whether short intervals need an interior rate.

[foldRigidMasses](../../src/internal/mass-movement/foldRigidMasses.ts) weighs links that stay fixed to each other throughout the phase as one part in the frame of the one nearest to the root, so the walk along the links ends there. A joint folds only where every second of the phase reads the same value, and zero rate at one second does not suffice. Curves that only touch the phase from outside are not read in it, so a joint that stops where the phase begins or starts where it ends still folds. A link that comes off keeps its own mass, and a body with a vessel or a root that is fixed is not folded.

The operation answers one question and keeps nothing. Callers with many questions about one set of contacts prepare what does not change. [prepareBearingReader](../../src/internal/mass-movement/prepareBearingReader.ts) keeps the region of the last force and turns to this operation where it has no own path. [prepareBearingMeasure](../../src/internal/motion-measuring/prepareBearingMeasure.ts) builds the bounded solver for the first load that needs it, and [prepareReserveReader](../../src/internal/mass-movement/prepareReserveReader.ts) keeps the readings of the two latest steps.

A single question is not recorded by itself. The compiler records the movement of a mass, the poses and the steps that ask it, so a changed enclosing pass can also repeat an unchanged support query. Supports are measured while a motion is compiled or checked, and playback measures none. There is no global cache.

- satisfied: true
