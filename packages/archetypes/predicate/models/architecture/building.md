# src/models/architecture/building/AutoMovieArchetypeCellFront.ts#AutoMovieArchetypeCellFront.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createCellFrontArchetype` declares the cell-front family's dimensions, parts, connections, sites and mass properties and delegates drawing, derivation and compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeCellFront.create` path through `createCellFrontArchetype` reaches only genuine model-compiler services and keeps no hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeCellFront.create` builds the barred cell front across the stated width with centred upright bars and horizontal braces; `archetypeFamilies.test.ts` checks its sound default, dimension extrema and out-of-band refusals under the shared model laws, and `cellFrontCases.ts` checks the bar count, spacing and width-dependent contact promises.

# src/models/architecture/building/AutoMovieArchetypeDoor.ts#AutoMovieArchetypeDoor.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createDoorArchetype` declares the framed-door family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties over the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeDoor.create` path through `createDoorArchetype` and `declareDoor` reaches only genuine model-compiler services and keeps no hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeDoor.create` builds hinged lever, knob and plate doors and the sliding form with their clear apertures, hardware contacts and articulation; `openingCases.ts` and `openingModels.test.ts` check the clear opening of either hinge on the floor in the wall's plane, the leaf's width less its thickness and off-centre by half of it, the slider and hinge, the hinge resistance and its refusal on a sliding door, `breakageCases.ts` checks the hinged leaf fracture, and `archetypeFamilies.test.ts` currently reports the sliding force band as a declaration/sweep finding.

# src/models/architecture/building/AutoMovieArchetypeDoor.ts#AutoMovieArchetypeDoor.hingeResistance

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `readDoorHingeResistance` checks for the `hinge` affordance and returns `door.jointResistance('hinge', { force, at: 'pull' })`; the compiled-model core service computes inertia and resisting moment from the declared hinge, pull site and force.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeDoor.hingeResistance` path through `readDoorHingeResistance` has no local inertia or moment formula and reaches only the genuine compiled-model joint-resistance service.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeDoor.hingeResistance` returns the hinged leaf's inertia and opening resistance and refuses a sliding door lacking a hinge; `openingModels.test.ts` checks that inertia grows with mass while friction does not and checks the sliding-door refusal.

# src/models/architecture/building/AutoMovieArchetypeElevator.ts#AutoMovieArchetypeElevator.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createElevatorArchetype` declares the elevator family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and delegates drawing, derivation and compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeElevator.create` path through `createElevatorArchetype` reaches only genuine model-compiler services and keeps no hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeElevator.create` builds the elevator car with its entrance, sliding leaves, roof and call button across the drawn dimensions; `archetypeFamilies.test.ts` checks the sound default, band extrema and refusals under the shared model laws, `elevatorCases.ts` checks its public cases, and `conveyanceModels.test.ts` checks the door and call dimensions and half-width leaf slide.

# src/models/architecture/building/AutoMovieArchetypeEscalator.ts#AutoMovieArchetypeEscalator.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createEscalatorArchetype` declares the escalator family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and delegates drawing, derivation and compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeEscalator.create` path through `createEscalatorArchetype` reaches only genuine model-compiler services and keeps no hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeEscalator.create` builds the escalator with its transition radii, landings and handrails from speed and rise; `archetypeFamilies.test.ts` checks its sound default, band extrema and refusals under the shared model laws, and `conveyanceModels.test.ts` checks transition sizing, landing heights and the steep-incline and high-speed refusals.

# src/models/architecture/building/AutoMovieArchetypeEscalator.ts#AutoMovieArchetypeEscalator.tread

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `treadEscalatorArchetype` declares the separate escalator tread model from the parent width and handrail height with a tread part, tread/handrail sites and mass physics, using model-compiler draw, own-dimension derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeEscalator.tread` path through `treadEscalatorArchetype` assembles declaration data only and reaches genuine model-compiler services with no hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeEscalator.tread` compiles the moving tread with its 0.4 m step, tread surface and handrail grips outside both edges; `conveyanceModels.test.ts` checks the tread dimensions and mass, plate extent, surface and both rail positions and apertures.

# src/models/architecture/building/AutoMovieArchetypeGate.ts#AutoMovieArchetypeGate.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createGateArchetype` declares the gate family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and delegates drawing, derivation and compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeGate.create` path through `createGateArchetype` reaches only genuine model-compiler services and keeps no hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeGate.create` builds the turnstile and speed-gate kinds with their lane widths, cabinets and swinging wings; `archetypeFamilies.test.ts` checks its default, band extrema and refusals, `openingCases.ts` checks the cabinet clearance and wing meeting cases, and `openingModels.test.ts` checks the published lane widths, the cabinet and passage heights, the arm's and wings' heights and the top over the middle of the -X cabinet.

# src/models/architecture/building/AutoMovieArchetypeHatch.ts#AutoMovieArchetypeHatch.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createHatchArchetype` declares the hatch family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and delegates drawing, derivation and compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeHatch.create` path through `createHatchArchetype` reaches only genuine model-compiler services and keeps no hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeHatch.create` builds the roof hatch's curbs, cover and hinge; `archetypeFamilies.test.ts` checks its default, band extrema and refusals, `openingCases.ts` checks the 30 by 36 inch clear curbs and resting cover, and `openingModels.test.ts` checks the cover hinge at the outer curb edge, the four curbs 12 in from the floor, the cover on their tops over their outer faces, the push over the whole clear opening and the opening at the ladder curb.

# src/models/architecture/building/AutoMovieArchetypeMovingWalkway.ts#AutoMovieArchetypeMovingWalkway.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createMovingWalkwayArchetype` declares the moving-walkway family's dimensions, parts, connections, sites, materials and mass properties and delegates drawing, derivation and compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeMovingWalkway.create` path through `createMovingWalkwayArchetype` reaches only genuine model-compiler services and keeps no hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeMovingWalkway.create` builds the walkway's entry and exit landings, band, handrails and fixed structure from its length, width and handrail height; `archetypeFamilies.test.ts` checks its sound default, band extrema and refusals under the shared model laws, `conveyanceModels.test.ts` checks mirrored landings and the short-length refusal, and `movingWalkwayCases.ts` checks its public cases.

# src/models/architecture/building/AutoMovieArchetypeMovingWalkway.ts#AutoMovieArchetypeMovingWalkway.belt

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `beltMovingWalkwayArchetype` declares the separate pallet-belt model from the parent length and width with a box part, band site and mass-per-metre physics through model-compiler draw and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeMovingWalkway.belt` path through `beltMovingWalkwayArchetype` assembles declaration data only and reaches genuine model-compiler services with no hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeMovingWalkway.belt` builds the moving pallet band with the parent walkway's width, length and coincident band surface; `AutoMovieArchetypeMovingWalkway.test.ts` checks the belt dimensions and mass, the matching band frame and its width and depth.

# src/models/architecture/building/AutoMovieArchetypeSaloonDoor.ts#AutoMovieArchetypeSaloonDoor.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createSaloonDoorArchetype` declares the saloon-door family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and delegates drawing, derivation and compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeSaloonDoor.create` path through `createSaloonDoorArchetype` reaches only genuine model-compiler services and keeps no hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeSaloonDoor.create` builds the paired saloon leaves and their two-way swing; `archetypeFamilies.test.ts` checks its default, band extrema and refusals, `openingCases.ts` checks the quarter-turn leaf extent in the lane, and `openingModels.test.ts` checks the leaf dimensions, the 125-degree two-way travel, every maker's 30, 32 and 36 in opening, the 18 to 24 in floor gap, and each leaf's quarter turn out by its width and back by its width less its thickness.

# src/models/architecture/building/AutoMovieArchetypeStairs.ts#AutoMovieArchetypeStairs.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createStairsArchetype` declares the stair family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and delegates drawing, derivation and compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeStairs.create` path through `createStairsArchetype` reaches only genuine model-compiler services and keeps no hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeStairs.create` builds a flight whose risers and run are bounded by its 2-to-`STEPS` count. `AutoMovieArchetypeStairs.test.ts` checks each nosing one riser up and one tread on, the landing as deep as the flight is wide up to IBC 1011.6's 48 in, each rail's gripping top the rail height above every nosing and 1.5 in in from the flight's edge, rails only on the side asked for, and the refusal of 1, 21 and 2.5 risers against the whole 2-to-20 band. `buildingAccessCases.ts`'s "stairs-flight" and "stairs-stated-flight" check the nosing rise and run, the mass and the rail's 12 in level extension, and "stairs-of-one-riser" and "stairs-of-21-risers" refuse the band's outsides. `archetypeFamilies.test.ts` checks its default, band extrema and refusals, and `AutoMovieArchetypeEnvironment.passage.test.ts` checks the admitted and refused flight counts through the public environment contract.

# src/models/architecture/building/AutoMovieArchetypeWall.ts#AutoMovieArchetypeWall.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createWallArchetype` declares the wall family's dimensions, parts, connections, sites, materials and mass properties and delegates drawing, derivation and compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeWall.create` path through `createWallArchetype` reaches only genuine model-compiler services and keeps no hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeWall.create` builds the wall face, bonded courses, optional breach fragments and calibrated breaking threshold; `archetypeFamilies.test.ts` checks its sound default, band extrema and refusals under the shared model laws, and `fixtureModels.test.ts` checks the wall face, half-bond courses, tiling breach blocks, calibrated energy and refusals.

# src/models/architecture/building/AutoMovieArchetypeWindow.ts#AutoMovieArchetypeWindow.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createWindowArchetype` declares the window family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and delegates drawing, derivation and compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeWindow.create` path through `createWindowArchetype` reaches only genuine model-compiler services and keeps no hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeWindow.create` builds the casement, sash and other window kinds with their calibrable pane fracture; `archetypeFamilies.test.ts` checks its default, band extrema and refusals, `openingCases.ts` checks the calibrated and uncalibrated pane breaks, and `openingModels.test.ts` checks the bag-test energy, the sash filling the stated width and height above the sill with the pane filling the clear space between its stiles and rails at both size ends of every kind, the break of the pane alone keeping every part and kilogram once, the opened sash carrying pane and handle by kind, every kind's uncalibrated pane staying whole, every kind's refusal of a `fractureEnergy` of 0 or -1 under that author axis with its open range above 0 J, and the broken-window motion.
