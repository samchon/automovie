# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain

## @evidence contracts/development/common.md#meaningful-documentation

States what the namespace carries (the aim's and the reach's inputs and results), how a link's world frame is composed and why a link's own articulation does not move its origin, and when to aim and when to reach.

## @evidence contracts/development/design.md#principled-representation

A chain is links root to tip, each with a rest placement, optional axes and a rotation limit, posed by local articulations; the same link record serves both solves, so a rig states its chain once.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It reuses the entity package's rotation limit, the rigid transform and the joint axes rather than restating them, and names no species, vehicle or person.

# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain.ILink

## @evidence contracts/development/common.md#meaningful-documentation

Describes one link shared by the aim and the reach.

## @evidence contracts/development/design.md#principled-representation

An id for refusals, a rest placement in the parent's frame, the axes a limit is read on and the limit itself fix how the link turns and how far.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The limit is the entity contract's rotation limit; a one-value range is excluded in its JSDoc because it names no axis.

# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain.ILink.link

## @evidence contracts/development/common.md#meaningful-documentation

Names the link's id and that it is for the caller's refusals.

# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain.ILink.rest

## @evidence contracts/development/common.md#meaningful-documentation

Names the rest placement, its frame and its unit.

# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain.ILink.axes

## @evidence contracts/development/common.md#meaningful-documentation

Names what the axes are read for (a clinical limit's angles, a cone or swing-twist limit's twist axis) and the default when absent.

# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain.ILink.limit

## @evidence contracts/development/common.md#meaningful-documentation

Names the rotations the articulation may take, why a one-value range is refused and how a hinge is stated instead.

# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain.IAim

## @evidence contracts/development/common.md#meaningful-documentation

Describes what a chain aim reads.

## @evidence contracts/development/design.md#principled-representation

The chain, its cold-start articulations, the parent frame, the aimed axis and its optional carrying frame, the target, the antiparallel turn's declared side and the budget fix the solve completely, so equal inputs give equal rotations.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The budget is the shared `ISolver`, and the default budget is named by the engine owner's constants rather than duplicated here.

# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain.IAim.chain

## @evidence contracts/development/common.md#meaningful-documentation

Names the links' order and that at least one is required.

# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain.IAim.base

## @evidence contracts/development/common.md#meaningful-documentation

Names the articulations as the posture so far holds them, one per link root to tip, as the cold start that makes the result deterministic.

# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain.IAim.parent

## @evidence contracts/development/common.md#meaningful-documentation

Names the root's parent world frame and its unit.

# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain.IAim.axis

## @evidence contracts/development/common.md#meaningful-documentation

Names the aimed unit axis and the frame it is read in, the tip's or `offset`'s.

# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain.IAim.offset

## @evidence contracts/development/common.md#meaningful-documentation

Names a frame fixed in the tip, such as a held prop or a muzzle, read instead of the tip's own, and the default when absent.

# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain.IAim.target

## @evidence contracts/development/common.md#meaningful-documentation

Names the aimed point, its frame and unit, and that it must lie away from the aimed axis's origin.

# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain.IAim.up

## @evidence contracts/development/common.md#meaningful-documentation

Names the world axis an antiparallel turn is made about, why the side is declared rather than arbitrary, and that it must not lie along the aimed axis.

# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain.IAim.solver

## @evidence contracts/development/common.md#meaningful-documentation

Names the pass budget and the residual unit for an aim, and the engine constants used when absent.

# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain.ISolver

## @evidence contracts/development/common.md#meaningful-documentation

Describes a fixed pass budget, never a wall-clock one.

## @evidence contracts/development/design.md#principled-representation

A pass count and a residual tolerance are the two numbers that bound an iterative solve deterministically.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Shared by the aim and both iterative reach solvers, so the budget has one shape.

# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain.ISolver.iterations

## @evidence contracts/development/common.md#meaningful-documentation

Names the most passes and its lower bound.

# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain.ISolver.tolerance

## @evidence contracts/development/common.md#meaningful-documentation

Names the stopping residual and its unit for each solve.

# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain.IAimResult

## @evidence contracts/development/common.md#meaningful-documentation

Describes what a chain aim gives.

## @evidence contracts/development/design.md#principled-representation

The articulations within their limits and the angle left over are what a caller needs to pose the chain and accept or refuse the aim.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It returns local rotations only; world frames are the caller's to compose.

# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain.IAimResult.rotations

## @evidence contracts/development/common.md#meaningful-documentation

Names the articulations' order and that each lies within its limit.

# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain.IAimResult.residual

## @evidence contracts/development/common.md#meaningful-documentation

Names the leftover angle, its unit and what 0 and more mean.

# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain.IReach

## @evidence contracts/development/common.md#meaningful-documentation

Describes what a chain reach reads.

## @evidence contracts/development/design.md#principled-representation

The chain, its cold-start articulations, the parent frame, the point and its target, an optional attitude, an optional pole and the solver fix the solve completely.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It shares the link record and the parent frame with the aim and adds only what a reach reads.

# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain.IReach.chain

## @evidence contracts/development/common.md#meaningful-documentation

Names the links' order, at least one, and exactly two for the closed form.

# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain.IReach.base

## @evidence contracts/development/common.md#meaningful-documentation

Names the articulations as the posture so far holds them, one per link, as the cold start.

# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain.IReach.parent

## @evidence contracts/development/common.md#meaningful-documentation

Names the root's parent world frame and its unit.

# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain.IReach.point

## @evidence contracts/development/common.md#meaningful-documentation

Names the point brought to the target, its frame and unit, with examples.

# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain.IReach.target

## @evidence contracts/development/common.md#meaningful-documentation

Names the point reached for, its frame and unit.

# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain.IReach.rotation

## @evidence contracts/development/common.md#meaningful-documentation

Names the tip's asked world attitude, that the point comes first, what the result reports, where the attitude can hold on a two-link chain, and how a limb whose end segment carries the attitude is stated instead.

# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain.IReach.pole

## @evidence contracts/development/common.md#meaningful-documentation

Names the bend side's world point, what each solver reads it for, the default without one, and each refusal of the closed form with its fix.

# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain.IReach.solver

## @evidence contracts/development/common.md#meaningful-documentation

Names how the chain is solved.

# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain.Solver

## @evidence contracts/development/common.md#meaningful-documentation

Describes the reach's solver union: the two-link closed form or a fixed-budget iterative method.

## @evidence contracts/development/design.md#principled-representation

A closed union on a literal `type`, one variant per method, so each method carries only the fields it reads.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The iterative variants extend the shared `ISolver` rather than restating its budget.

# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain.ITwoBone

## @evidence contracts/development/common.md#meaningful-documentation

Describes the two-link closed form and the limbs it suits.

## @evidence contracts/development/design.md#principled-representation

A closed form needs no budget, so the variant carries its tag alone.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It adds no field beyond its tag.

# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain.ITwoBone.type

## @evidence contracts/development/common.md#meaningful-documentation

Names the variant.

# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain.IFabrik

## @evidence contracts/development/common.md#meaningful-documentation

Describes FABRIK with its source, the chains it suits and how it spreads motion.

## @evidence contracts/development/design.md#principled-representation

An iterative method is its tag plus a fixed budget.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It extends `ISolver` and adds only its tag.

# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain.IFabrik.type

## @evidence contracts/development/common.md#meaningful-documentation

Names the variant.

# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain.ICcd

## @evidence contracts/development/common.md#meaningful-documentation

Describes cyclic coordinate descent, the chains it suits and which links it turns most.

## @evidence contracts/development/design.md#principled-representation

An iterative method is its tag plus a fixed budget.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It extends `ISolver` and adds only its tag.

# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain.ICcd.type

## @evidence contracts/development/common.md#meaningful-documentation

Names the variant.

# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain.IReachResult

## @evidence contracts/development/common.md#meaningful-documentation

Describes what a chain reach gives.

## @evidence contracts/development/design.md#principled-representation

The articulations, the distance left, the attitude's miss when asked and the closed form's reachable span are what a caller needs to pose the chain and accept or refuse with the feasible range.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Optional fields appear only when their solve produces them.

# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain.IReachResult.rotations

## @evidence contracts/development/common.md#meaningful-documentation

Names the articulations' order and that each lies within its limit.

# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain.IReachResult.residual

## @evidence contracts/development/common.md#meaningful-documentation

Names the distance left, its unit, what 0 and more mean, and that the caller judges it against its own tolerance.

# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain.IReachResult.turn

## @evidence contracts/development/common.md#meaningful-documentation

Names the attitude's miss, its unit and when it is present.

# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain.IReachResult.span

## @evidence contracts/development/common.md#meaningful-documentation

Names the closed form's reachable distances, their unit, that no limit is applied, and that a refusal reports them.

# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain.ISpan

## @evidence contracts/development/common.md#meaningful-documentation

Describes a range of distances from the root joint.

## @evidence contracts/development/design.md#principled-representation

Two distances, folded and straight, bound every distance a two-link chain's point can take.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It carries the two bounds only.

# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain.ISpan.near

## @evidence contracts/development/common.md#meaningful-documentation

Names the nearest distance, its unit and that it is the folded chain's.

# src/motion/IAutoMovieMotionChain.ts#IAutoMovieMotionChain.ISpan.far

## @evidence contracts/development/common.md#meaningful-documentation

Names the farthest distance, its unit and that it is the straight chain's.
