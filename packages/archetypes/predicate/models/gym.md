# src/models/gym/AutoMovieArchetypeBalanceBeam.ts#AutoMovieArchetypeBalanceBeam.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeBalanceBeam.create` only returns `createBalanceBeamArchetype(params, seed)`; the producer path declares the family's dimensions, parts, connections, joints, sites, physics and own-dimension formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeBalanceBeam.create` reaches only `createBalanceBeamArchetype` and its declaration/data helpers plus genuine model-compiler services; no renamed or moved calculation appears on that path.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeBalanceBeam.create` builds a gymnastics balance beam on its stands. `gymCases.ts` case "gym-balance-beam" checks that the beam spans its `height` upward and its `length` along z, and that its walking surface is at that height and its `width` wide; that the beam's section spans its `sectionWidth` across and its `sectionDepth` deep; and that each of the front and back feet stands on the floor with its stand rising from the foot to the beam's underside.

# src/models/gym/AutoMovieArchetypeBalancePole.ts#AutoMovieArchetypeBalancePole.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeBalancePole.create` forwards directly to `createBalancePole(params, seed)`; that producer declares the family's dimensions, parts, connections, joints, repeats, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeBalancePole.create` has no body work beyond `createBalancePole(params, seed)`; every helper on its producer route is declaration data or a genuine model-compiler service, never a hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeBalancePole.create` builds a balance pole held by two grips. `gymCases.ts` case "gym-balance-pole" checks that the pole spans its `length` along x, that its two grips stand its `grip` dimension apart about the middle, and that the left grip is on the +X half.

# src/models/gym/AutoMovieArchetypeBarbell.ts#AutoMovieArchetypeBarbell.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeBarbell.create` delegates to `createBarbellArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeBarbell.create`, the path through `createBarbellArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeBarbell.create` builds a men's or women's barbell loaded with discs on its sleeves. `gymCases.ts` cases "gym-barbell-loaded" and "gym-barbell-womens-bare" check that a men's bar with 12.5 kg a side weighs 45 kg and a bare women's bar 15 kg. Case "gym-barbell-grip" checks that each hand at a 0.8 m grip closes on a shaft piece centred on it, and case "gym-barbell-heaviest-side" checks that 100 kg of discs a side end on the sleeve, never past it. `AutoMovieArchetypeBarbell.test.ts` checks that each IWF bar is built at its 2.2 or 2.01 m length and weighs its 20 or 15 kg with both loads together, that the discs of 10 kg and of the band's heaviest load a side start at each inner collar's outer face and stay on the sleeves, that an empty bar carries no discs, and that a grip beyond its band is refused naming it.

# src/models/gym/AutoMovieArchetypeBench.ts#AutoMovieArchetypeBench.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeBench.create` evaluates `createBenchArchetype(params, seed)`; its producer supplies the family declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeBench.create`, the `createBenchArchetype(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeBench.create` builds a weight bench whose legs carry its pad. `gymCases.ts` case "gym-bench-flat" checks that a flat bench drawn from seed 7 has a leg standing on the floor and reaching the pad's underside. `AutoMovieArchetypeBench.test.ts` checks for seeds 0, 1 and 7 that the pad's top is at the `height` dimension and that each of the four legs runs from the floor to the pad's underside inside the pad's footprint. It checks that the seat lies on the pad's top with its front edge at the pad's front end, and that the surface spans the whole pad.

# src/models/gym/AutoMovieArchetypeBoxingGlove.ts#AutoMovieArchetypeBoxingGlove.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeBoxingGlove.create` only returns `createBoxingGloveArchetype(params, seed)`; the producer path declares the family's dimensions, parts, connections, joints, sites, physics and own-dimension formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeBoxingGlove.create` reaches only `createBoxingGloveArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeBoxingGlove.create` builds a boxing glove of a named weight. `trainingCases.ts` cases "boxing-glove-8-oz", "boxing-glove-10-oz" and "boxing-glove-12-oz" check that each glove weighs its named ounces. Case "boxing-glove-on-its-palm" checks that the glove lies on the floor with the IBA's 20 cm fist forward of the origin and its striking face there pointing forward. It also checks that the cuff runs 9 cm back and is narrower than the fist, and that the hand goes in from behind at the fist's middle.

# src/models/gym/AutoMovieArchetypeClimbingRope.ts#AutoMovieArchetypeClimbingRope.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeClimbingRope.create` forwards directly to `createClimbingRope(params, seed)`; that producer declares the family's dimensions, parts, connections, joints, repeats, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeClimbingRope.create` has no body work beyond `createClimbingRope(params, seed)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeClimbingRope.create` builds a climbing rope hanging from an overhead anchor. `gymCases.ts` case "gym-climbing-rope" checks that a 4 m rope anchored 5 m up hangs from its anchor with its free end its `length` below. It also checks that the climbing line sits halfway down the rope with its +X pointing up the rope to the anchor.

# src/models/gym/AutoMovieArchetypeDumbbell.ts#AutoMovieArchetypeDumbbell.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeDumbbell.create` delegates to `createDumbbellArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeDumbbell.create`, the path through `createDumbbellArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeDumbbell.create` builds a dumbbell with a head on each end of its handle. `gymCases.ts` case "gym-dumbbell-light" checks that a 1 kg dumbbell with a 14 cm, 34 mm handle keeps each head at least as thick as the handle, that each head carries half the mass the handle leaves, and that the left and right heads start at the handle's +X and -X ends.

# src/models/gym/AutoMovieArchetypeExerciseBike.ts#AutoMovieArchetypeExerciseBike.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeExerciseBike.create` evaluates `createExerciseBikeArchetype(params, seed)`; its producer supplies the family declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeExerciseBike.create`, the `createExerciseBikeArchetype(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeExerciseBike.create` builds a stationary exercise bike. `gymCases.ts` case "gym-exercise-bike" checks that the saddle is at its `saddleHeight` dimension and both handlebar grips at its `handlebarHeight` dimension.

# src/models/gym/AutoMovieArchetypeExerciseMat.ts#AutoMovieArchetypeExerciseMat.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeExerciseMat.create` only returns `createExerciseMat(params, seed)`; the producer path declares the family's dimensions, parts, connections, joints, sites, physics and own-dimension formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeExerciseMat.create` reaches only `createExerciseMat` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeExerciseMat.create` builds a floor mat of a given `kind`. `gymCases.ts` case "gym-exercise-mat-yoga" checks that a yoga mat spans its `width`, `thickness` and `length` along x, y and z, with its surface at that thickness.

# src/models/gym/AutoMovieArchetypeHeavyBag.ts#AutoMovieArchetypeHeavyBag.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeHeavyBag.create` forwards directly to `createHeavyBagArchetype(params, seed)`; that producer declares the family's dimensions, parts, connections, joints, repeats, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeHeavyBag.create` has no body work beyond `createHeavyBagArchetype(params, seed)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeHeavyBag.create` builds a punching bag hanging from its hook. `gymCases.ts` case "gym-heavy-bag" checks that the bag hangs its `height` below its hook at the origin, and that the struck target sits at its middle height facing +Z.

# src/models/gym/AutoMovieArchetypeJumpRope.ts#AutoMovieArchetypeJumpRope.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeJumpRope.create` delegates to `createJumpRopeArchetype(params, seed)`, whose producer path draws the cable and handle choices with the model-compiler constraint law, declares the cord, handles, repeats, joints, sites and own length formula, and compiles them.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeJumpRope.create`, the path through `createJumpRopeArchetype(params, seed)` contains declaration builders, cited cable data and genuine model-compiler services such as `draw`, `derive`, `fits` and `compile`; no moved calculation is hidden.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeJumpRope.create` builds a jump rope laid out straight between its two handles. `gymCases.ts` case "gym-jump-rope" checks that a 10 ft cable with SR-1 handles lies along X from end to end over the cord and two `handleLength`s. It also checks that the left grip lies at least 1 cm on the +X side of the right.

# src/models/gym/AutoMovieArchetypeJumpRopeHandle.ts#AutoMovieArchetypeJumpRopeHandle.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeJumpRopeHandle.create` evaluates `createJumpRopeHandleArchetype(params, seed)`; its producer supplies the handle declaration and shared handle mass, and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeJumpRopeHandle.create`, the `createJumpRopeHandleArchetype(params, seed)` delegation leads only to handle declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeJumpRopeHandle.create` builds one jump-rope handle with a cord socket at its tip. `gymCases.ts` case "gym-jump-rope-handle" checks that the SR-1 handle spans its `handleLength` along z and that its cord socket stands at the +Z tip, facing +Z.

# src/models/gym/AutoMovieArchetypeKettlebell.ts#AutoMovieArchetypeKettlebell.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeKettlebell.create` only returns `createKettlebellArchetype(params, seed)`; the producer path declares the family's dimensions, parts, connections, joints, sites, physics and own-dimension formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeKettlebell.create` reaches only `createKettlebellArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeKettlebell.create` builds a kettlebell with a handle over its bell. `gymCases.ts` case "gym-kettlebell" checks that the bell drawn from seed 4 rests on the floor and that its handle tops out at its `height` dimension. `AutoMovieArchetypeKettlebell.test.ts` checks for seeds 0 and 4 that the bell rests on the floor, that the handle tops out at the `height` dimension and that the grip lies on the handle's axis with an aperture equal to the handle's thickness. It checks for seeds 1 and 3 that each horn stands just outside the grip's length and reaches down to the bell's middle.

# src/models/gym/AutoMovieArchetypeParallelBars.ts#AutoMovieArchetypeParallelBars.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeParallelBars.create` forwards directly to `createParallelBarsArchetype(params, seed)`; that producer declares the family's dimensions, parts, connections, joints, repeats, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeParallelBars.create` has no body work beyond `createParallelBarsArchetype(params, seed)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeParallelBars.create` builds a pair of parallel bars. `gymCases.ts` case "gym-parallel-bars" checks that the bars span their `length` along z, that their axes stand their `spacing` apart across X, and that the left bar is at the `height` dimension.

# src/models/gym/AutoMovieArchetypePlyoBox.ts#AutoMovieArchetypePlyoBox.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypePlyoBox.create` delegates to `createPlyoBoxArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypePlyoBox.create`, the path through `createPlyoBoxArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypePlyoBox.create` builds a plyometric jump box. `trainingCases.ts` case "plyo-box" checks that a 0.6 by 0.7 by 0.55 m box stands on the floor centred on the origin, with its jumping surface 0.6 m up and as wide and deep as the box. Case "plyo-box-side-over-30-in" checks that a 0.9 m side is refused.

# src/models/gym/AutoMovieArchetypePullUpBar.ts#AutoMovieArchetypePullUpBar.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypePullUpBar.create` evaluates `createPullUpBarArchetype(params, seed)`; its producer supplies the family declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypePullUpBar.create`, the `createPullUpBarArchetype(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypePullUpBar.create` builds a pull-up bar of a given `kind`. `gymCases.ts` case "gym-pull-up-bar" checks that a gym bar spans its `length` along x at its `height` dimension.

# src/models/gym/AutoMovieArchetypeRack.ts#AutoMovieArchetypeRack.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeRack.create` only returns `createRack(params, seed)`; the producer path declares the family's dimensions, parts, connections, joints, sites, physics and own-dimension formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeRack.create` reaches only `createRack` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeRack.create` builds a squat rack whose hooks hold a bar. `gymCases.ts` case "gym-rack-squat" checks that a 1.1 m rack rests the bar's axis at the stated 1.3 m `rest` height with an upright on the floor. It also checks that its hooks reach toward the lifter at -Z, past the uprights' front. `AutoMovieArchetypeRack.test.ts` checks that a 1.1 m rack with a 1.3 m `rest` sets its uprights' middles that width apart and the rest at that height and width, and that each hook sits centred on its upright, below the bar's axis and toward -Z. It checks for seeds 2 and 5 that each upright stands on the floor up to the `height` dimension.

# src/models/gym/AutoMovieArchetypeRhythmicBall.ts#AutoMovieArchetypeRhythmicBall.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeRhythmicBall.create` forwards directly to `createRhythmicBallArchetype(params, seed)`; that producer declares the family's dimensions, parts, connections, joints, repeats, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeRhythmicBall.create` has no body work beyond `createRhythmicBallArchetype(params, seed)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeRhythmicBall.create` builds a rhythmic-gymnastics ball. `gymCases.ts` case "gym-rhythmic-ball" checks that the ball spans its `diameter` across and up, that its grip is half that diameter up, and that its palm site rests at the lower pole.

# src/models/gym/AutoMovieArchetypeRing.ts#AutoMovieArchetypeRing.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeRing.create` delegates to `createRingArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeRing.create`, the path through `createRingArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeRing.create` builds a boxing ring with a raised canvas and ropes. `gymCases.ts` case "gym-ring" checks that the canvas is at the `platform` height and spans the ring's `size` square, and that the top ropes ride their `topRope` height above the canvas.

# src/models/gym/AutoMovieArchetypeRowingMachine.ts#AutoMovieArchetypeRowingMachine.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeRowingMachine.create` evaluates `createRowingMachineArchetype(params, seed)`; its producer supplies the family declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeRowingMachine.create`, the `createRowingMachineArchetype(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeRowingMachine.create` builds an indoor rowing machine. `gymCases.ts` case "gym-rowing-machine" checks that the seat is at its `seatHeight` and the machine spans its `length` along z. It also checks that the left foot plate lies at least 1 cm on the +X side of the right, and that the grips stand half the `handleWidth` about the handle's middle.

# src/models/gym/AutoMovieArchetypeSled.ts#AutoMovieArchetypeSled.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeSled.create` only returns `createSledArchetype(params, seed)`; the producer path declares the family's dimensions, parts, connections, joints, sites, physics and own-dimension formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeSled.create` reaches only `createSledArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeSled.create` builds a push sled with two pole handles. `gymCases.ts` case "gym-sled" checks that the sled spans its `length`, `width` and `height`, and that its pole handles stand its `spacing` apart.

# src/models/gym/AutoMovieArchetypeSpringboard.ts#AutoMovieArchetypeSpringboard.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeSpringboard.create` forwards directly to `createSpringboardArchetype(params, seed)`; that producer declares the family's dimensions, parts, connections, joints, repeats, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeSpringboard.create` has no body work beyond `createSpringboardArchetype(params, seed)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeSpringboard.create` builds a gymnastics springboard. `gymCases.ts` case "gym-springboard" checks that the board spans its `width` and `length` and that its take-off surface is at its `height` dimension.

# src/models/gym/AutoMovieArchetypeStillRings.ts#AutoMovieArchetypeStillRings.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeStillRings.create` delegates to `createStillRingsArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeStillRings.create`, the path through `createStillRingsArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeStillRings.create` builds a pair of still rings hanging from a beam. `gymCases.ts` case "gym-still-rings" checks that the pivots hang on the beam their `spacing` apart with their hinge axis across X. It also checks that each grip closes round the ring's `diameter`.

# src/models/gym/AutoMovieArchetypeStilt.ts#AutoMovieArchetypeStilt.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeStilt.create` evaluates `createStilt(params, seed)`; its producer supplies the family declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeStilt.create`, the `createStilt(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeStilt.create` builds a stilt with a foot rest above its tip. `gymCases.ts` case "gym-stilt" checks that the stilt spans its `length` along z, that its foot rest is at its `height` dimension, and that its tip meets the floor at the origin.

# src/models/gym/AutoMovieArchetypeTightrope.ts#AutoMovieArchetypeTightrope.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeTightrope.create` only returns `createTightrope(params, seed)`; the producer path declares the family's dimensions, parts, connections, joints, sites, physics and own-dimension formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeTightrope.create` reaches only `createTightrope` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeTightrope.create` builds a tightrope wire strung between its supports. `gymCases.ts` case "gym-tightrope" checks that the wire spans its `span` along x, centred on the origin, and that its `bar` site is at its `height` dimension and walks the whole span; and that each post stands on the floor just outside its end of the wire, touching it, and rises above the wire.

# src/models/gym/AutoMovieArchetypeTrampoline.ts#AutoMovieArchetypeTrampoline.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeTrampoline.create` forwards directly to `createTrampolineArchetype(params, seed)`; that producer declares the family's dimensions, parts, connections, joints, repeats, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeTrampoline.create` has no body work beyond `createTrampolineArchetype(params, seed)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeTrampoline.create` builds a trampoline whose bed is raised on its frame. `gymCases.ts` case "gym-trampoline" checks that the bed spans the trampoline's `width` and `length` and is at its `height` dimension.

# src/models/gym/AutoMovieArchetypeUnevenBars.ts#AutoMovieArchetypeUnevenBars.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeUnevenBars.create` delegates to `createUnevenBarsArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeUnevenBars.create`, the path through `createUnevenBarsArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeUnevenBars.create` builds uneven bars at given low and high heights and diagonal. `unevenBarsCases.ts` cases "uneven-bars-fig-middle", "uneven-bars-fig-lowest" and "uneven-bars-fig-highest" check three FIG settings, from 1.74, 2.54 and 1.3 m to 1.76, 2.56 and 1.81 m. For each they check that both rails top out at their heights, that the gap along the rails' joining line is the diagonal, that the low bar is behind the high bar, and that the origin is on the floor midway between them.

# src/models/gym/AutoMovieArchetypeWoodenDummy.ts#AutoMovieArchetypeWoodenDummy.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeWoodenDummy.create` evaluates `createWoodenDummyArchetype(params, seed)`; its producer supplies the family declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeWoodenDummy.create`, the `createWoodenDummyArchetype(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeWoodenDummy.create` builds a wooden training dummy with arms from its trunk. `gymCases.ts` case "gym-wooden-dummy" checks that the trunk spans its `height` and faces +Z, and that the upper arms sit at or above the `shoulder` height.