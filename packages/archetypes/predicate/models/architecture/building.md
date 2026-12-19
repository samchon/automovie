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

The source function `AutoMovieArchetypeDoor.create` builds hinged lever, knob and plate doors and the sliding form with their clear apertures, hardware contacts and articulation; `openingCases.ts` and `openingModels.test.ts` check the clear opening, leaf sweep and hinge resistance refusal, `breakageCases.ts` checks the hinged leaf fracture, and `archetypeFamilies.test.ts` currently reports the sliding force band as a declaration/sweep finding.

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

The source function `AutoMovieArchetypeGate.create` builds the turnstile and speed-gate kinds with their lane widths, cabinets and swinging wings; `archetypeFamilies.test.ts` checks its sound default, band extrema and refusals under the shared model laws, `openingCases.ts` checks the cabinet clearance and wing meeting cases, and `openingModels.test.ts` checks the published lane widths.

# src/models/architecture/building/AutoMovieArchetypeHatch.ts#AutoMovieArchetypeHatch.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createHatchArchetype` declares the hatch family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and delegates drawing, derivation and compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeHatch.create` path through `createHatchArchetype` reaches only genuine model-compiler services and keeps no hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeHatch.create` builds the roof hatch's curbs, cover and hinge; `archetypeFamilies.test.ts` checks its sound default, band extrema and refusals under the shared model laws, `openingCases.ts` checks the 30 by 36 inch clear curbs and resting cover, and `openingModels.test.ts` checks the cover hinge at the outer curb edge.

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

The source function `AutoMovieArchetypeSaloonDoor.create` builds the paired saloon leaves and their two-way swing; `archetypeFamilies.test.ts` checks its sound default, band extrema and refusals under the shared model laws, `openingCases.ts` checks the quarter-turn leaf extent in the lane, and `openingModels.test.ts` checks the leaf dimensions and 125-degree two-way travel.

# src/models/architecture/building/AutoMovieArchetypeStairs.ts#AutoMovieArchetypeStairs.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createStairsArchetype` declares the stair family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and delegates drawing, derivation and compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeStairs.create` path through `createStairsArchetype` reaches only genuine model-compiler services and keeps no hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeStairs.create` builds a flight whose risers and run are bounded by its 2-to-`STEPS` count; `archetypeFamilies.test.ts` checks its sound default, band extrema and refusals under the shared model laws, `buildingAccessCases.ts` checks its public cases, and `AutoMovieArchetypeEnvironment.passage.test.ts` checks the admitted and refused flight counts through the public environment contract.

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

The source function `AutoMovieArchetypeWindow.create` builds the casement, sash and other window kinds with their calibrable pane fracture; `archetypeFamilies.test.ts` checks its sound default, band extrema and refusals under the shared model laws, `openingCases.ts` checks the calibrated and uncalibrated pane breaks, and `openingModels.test.ts` checks the pane-calibration refusal, bag-test energy and broken-window motion.
