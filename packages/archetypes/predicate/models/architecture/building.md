# src/models/architecture/building/AutoMovieArchetypeCellFront.ts#AutoMovieArchetypeCellFront.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createCellFrontArchetype` declares the cell-front family's dimensions, parts, connections, sites and mass properties and delegates drawing, derivation and compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeCellFront.create` path through `createCellFrontArchetype` reaches only genuine model-compiler services and keeps no hidden calculation.

# src/models/architecture/building/AutoMovieArchetypeDoor.ts#AutoMovieArchetypeDoor.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createDoorArchetype` declares the framed-door family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties over the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeDoor.create` path through `createDoorArchetype` and `declareDoor` reaches only genuine model-compiler services and keeps no hidden calculation.

# src/models/architecture/building/AutoMovieArchetypeDoor.ts#AutoMovieArchetypeDoor.hingeResistance

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `readDoorHingeResistance` checks for the `hinge` affordance and returns `door.jointResistance('hinge', { force, at: 'pull' })`; the compiled-model core service computes inertia and resisting moment from the declared hinge, pull site and force.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeDoor.hingeResistance` path through `readDoorHingeResistance` has no local inertia or moment formula and reaches only the genuine compiled-model joint-resistance service.

# src/models/architecture/building/AutoMovieArchetypeElevator.ts#AutoMovieArchetypeElevator.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createElevatorArchetype` declares the elevator family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and delegates drawing, derivation and compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeElevator.create` path through `createElevatorArchetype` reaches only genuine model-compiler services and keeps no hidden calculation.

# src/models/architecture/building/AutoMovieArchetypeEscalator.ts#AutoMovieArchetypeEscalator.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createEscalatorArchetype` declares the escalator family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and delegates drawing, derivation and compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeEscalator.create` path through `createEscalatorArchetype` reaches only genuine model-compiler services and keeps no hidden calculation.

# src/models/architecture/building/AutoMovieArchetypeEscalator.ts#AutoMovieArchetypeEscalator.tread

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `treadEscalatorArchetype` declares the separate escalator tread model from the parent width and handrail height with a tread part, tread/handrail sites and mass physics, using model-compiler draw, own-dimension derive and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeEscalator.tread` path through `treadEscalatorArchetype` assembles declaration data only and reaches genuine model-compiler services with no hidden calculation.

# src/models/architecture/building/AutoMovieArchetypeGate.ts#AutoMovieArchetypeGate.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createGateArchetype` declares the gate family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and delegates drawing, derivation and compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeGate.create` path through `createGateArchetype` reaches only genuine model-compiler services and keeps no hidden calculation.

# src/models/architecture/building/AutoMovieArchetypeHatch.ts#AutoMovieArchetypeHatch.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createHatchArchetype` declares the hatch family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and delegates drawing, derivation and compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeHatch.create` path through `createHatchArchetype` reaches only genuine model-compiler services and keeps no hidden calculation.

# src/models/architecture/building/AutoMovieArchetypeMovingWalkway.ts#AutoMovieArchetypeMovingWalkway.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createMovingWalkwayArchetype` declares the moving-walkway family's dimensions, parts, connections, sites, materials and mass properties and delegates drawing, derivation and compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeMovingWalkway.create` path through `createMovingWalkwayArchetype` reaches only genuine model-compiler services and keeps no hidden calculation.

# src/models/architecture/building/AutoMovieArchetypeMovingWalkway.ts#AutoMovieArchetypeMovingWalkway.belt

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `beltMovingWalkwayArchetype` declares the separate pallet-belt model from the parent length and width with a box part, band site and mass-per-metre physics through model-compiler draw and compile services.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeMovingWalkway.belt` path through `beltMovingWalkwayArchetype` assembles declaration data only and reaches genuine model-compiler services with no hidden calculation.

# src/models/architecture/building/AutoMovieArchetypeSaloonDoor.ts#AutoMovieArchetypeSaloonDoor.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createSaloonDoorArchetype` declares the saloon-door family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and delegates drawing, derivation and compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeSaloonDoor.create` path through `createSaloonDoorArchetype` reaches only genuine model-compiler services and keeps no hidden calculation.

# src/models/architecture/building/AutoMovieArchetypeStairs.ts#AutoMovieArchetypeStairs.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createStairsArchetype` declares the stair family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and delegates drawing, derivation and compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeStairs.create` path through `createStairsArchetype` reaches only genuine model-compiler services and keeps no hidden calculation.

# src/models/architecture/building/AutoMovieArchetypeWall.ts#AutoMovieArchetypeWall.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createWallArchetype` declares the wall family's dimensions, parts, connections, sites, materials and mass properties and delegates drawing, derivation and compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeWall.create` path through `createWallArchetype` reaches only genuine model-compiler services and keeps no hidden calculation.

# src/models/architecture/building/AutoMovieArchetypeWindow.ts#AutoMovieArchetypeWindow.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary `createWindowArchetype` declares the window family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and delegates drawing, derivation and compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation The `AutoMovieArchetypeWindow.create` path through `createWindowArchetype` reaches only genuine model-compiler services and keeps no hidden calculation.
