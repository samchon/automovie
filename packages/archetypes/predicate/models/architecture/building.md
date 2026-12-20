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

Returns `door.jointResistance('hinge', { force, at: 'pull' })`; the compiled-model core service refuses a door without a turning `hinge` and computes inertia and resisting moment from the declared hinge, pull site and force.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

`AutoMovieArchetypeDoor.hingeResistance` holds no lookup, inertia or moment formula and reaches only the genuine compiled-model joint-resistance service.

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

The helper `createGateArchetype` returns a plain model declaration of the gate family's bands, authored mass and speed-gate wing limits, passage choices, parts, connections, sites and physics for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeGate.create` path through `createGateArchetype` and `declareGate` assembles AST data and direct authored parameter expressions only, leaving drawing, resolution and compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeGate.create` declares the turnstile and speed-gate kinds with their catalogue lane widths, cabinets, arm or wings, and authored mass and wing thickness; `openingModels.test.ts` checks the published lane widths, cabinet and passage heights, arm and wing heights, `-X` cabinet top placement, and speed-gate/turnstile wing refusals through the model compiler.

# src/models/architecture/building/AutoMovieArchetypeHatch.ts#AutoMovieArchetypeHatch.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createHatchArchetype` returns a plain model declaration of the hatch family's Bilco mass band, curbs, cover, hinge joint, sites and physics for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeHatch.create` path through `createHatchArchetype` and `declareHatch` assembles AST data and direct arithmetic on cited Bilco dimensions only, leaving drawing, resolution and compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeHatch.create` declares the roof hatch's 30 by 36 in clear curbs, cover, 70-degree hinge and contacts; `openingModels.test.ts` checks the cover hinge at the outer curb edge, the four curbs 12 in from the floor, the cover on their tops over their outer faces, the push over the whole clear opening, authored mass, and the opening at the ladder curb through the model compiler.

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

The helper `createSaloonDoorArchetype` returns a plain model declaration of the saloon-door family's catalogue openings, leaf bands, authored floor gap and mass limits, parts, connections, double-acting hinges, sites and physics for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeSaloonDoor.create` path through `createSaloonDoorArchetype` and `declareSaloonDoor` assembles AST data and direct authored parameter expressions only, leaving drawing, resolution and compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeSaloonDoor.create` declares the paired saloon leaves and their 125-degree two-way swing; `openingModels.test.ts` checks the 40 by 3/4 in leaf dimensions, 125-degree two-way travel, every maker's 30, 32 and 36 in opening, authored floor gaps and negative-gap refusal, and each leaf's quarter turn out by its width and back by its width less its thickness through the model compiler.

# src/models/architecture/building/AutoMovieArchetypeStairs.ts#AutoMovieArchetypeStairs.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createStairsArchetype` returns a plain model declaration of the stair family's bands, occupancy choices, authored tread and mass limits, compiler `distance` law for `slant`, repeated steps, rails, sites and physics for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeStairs.create` path through `createStairsArchetype` and `declareStairs` assembles AST data and delegates step slant and geometry resolution to the model compiler without local calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeStairs.create` declares a flight whose risers are bounded by its 2-to-`STEPS` count and whose tread meets IBC 1011.5.2; `AutoMovieArchetypeStairs.test.ts` checks each nosing one riser up and one tread on, the landing as deep as the flight is wide up to IBC 1011.6's 48 in, compiler-resolved `slant`, each rail's gripping top the rail height above every nosing and 1.5 in in from the flight's edge, rails only on the side asked for, and refusals of invalid riser counts, narrow treads and nonpositive mass through the model compiler.

# src/models/architecture/building/AutoMovieArchetypeWall.ts#AutoMovieArchetypeWall.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createWallArchetype` declares the wall family's dimensions, parts, connections, sites, materials and mass properties and delegates drawing, derivation and compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeWall.create` path through `createWallArchetype` reaches only genuine model-compiler services and keeps no hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeWall.create` builds the wall face, bonded courses, optional breach fragments and calibrated breaking threshold; `archetypeFamilies.test.ts` checks its sound default, band extrema and refusals under the shared model laws, and `fixtureModels.test.ts` checks the wall face, half-bond courses, tiling breach blocks, calibrated energy and refusals.

# src/models/architecture/building/AutoMovieArchetypeWindow.ts#AutoMovieArchetypeWindow.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createWindowArchetype` returns a plain model declaration of the window family's handle-height band, authored opening, sill, mass, sash travel or swing and optional fracture limits, parts, connections, joint, fragments, sites and physics for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeWindow.create` path through `createWindowArchetype` and `declareWindow` assembles AST data and direct authored parameter expressions only, leaving drawing, resolution, fracture and compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeWindow.create` declares casement, hung and sliding windows with optional pane fracture calibration; `openingModels.test.ts` checks the 25 ft-lb bag-test reference, the sash filling the stated width and height above the sill with the pane filling the clear space between its stiles and rails at both size ends of every kind, the break of the pane alone keeping every part and kilogram once, the opened sash carrying pane and handle by kind, every kind's uncalibrated pane staying whole, every kind's refusal of a `fractureEnergy` of 0 or -1 with its open range above 0 J, and the posed broken-window remainder through the model compiler.
