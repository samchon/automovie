# src/models/architecture/building/AutoMovieArchetypeCellFront.ts#AutoMovieArchetypeCellFront.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary Family declaration over the model compiler services.

`AutoMovieArchetypeCellFront.create` is a family factory; its declaration path declares dimensions, parts, connections, sites, materials and mass properties and delegates drawing, derivation and compilation to `AutoMovieCoreModelCompiler` and `AutoMovieArchetype.compile`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation Only genuine model-compiler services are reached.

No helper on the call path performs a hidden calculation or old solver; every compiler path reached is a genuine model-compiler service.

# src/models/architecture/building/AutoMovieArchetypeDoor.ts#AutoMovieArchetypeDoor.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary Family declaration over the model compiler services.

`AutoMovieArchetypeDoor.create` is a family factory; its declaration path declares dimensions, parts, connections, joints, fragments, sites, materials and mass properties and delegates drawing, derivation and compilation to `AutoMovieCoreModelCompiler` and `AutoMovieArchetype.compile`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation Only genuine model-compiler services are reached.

No helper on the call path performs a hidden calculation or old solver; every compiler path reached is a genuine model-compiler service.

# src/models/architecture/building/AutoMovieArchetypeDoor.ts#AutoMovieArchetypeDoor.hingeResistance

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary Reader over the compiled model compiler service.

`AutoMovieArchetypeDoor.hingeResistance` checks that the door has its `hinge` affordance and delegates to `door.jointResistance('hinge', { force, at: 'pull' })`; the compiled-model core service computes inertia and resisting moment from the declared hinge, pull site and force, and the local code carries no inertia or moment formula.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation Only the genuine compiled-model service computes the result.

The helper `readDoorHingeResistance` only selects the hinge and delegates to the core compiled-model joint-resistance service; no calculation is moved or hidden locally.

# src/models/architecture/building/AutoMovieArchetypeElevator.ts#AutoMovieArchetypeElevator.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary Family declaration over the model compiler services.

`AutoMovieArchetypeElevator.create` is a family factory; its declaration path declares dimensions, parts, connections, joints, fragments, sites, materials and mass properties and delegates drawing, derivation and compilation to `AutoMovieCoreModelCompiler` and `AutoMovieArchetype.compile`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation Only genuine model-compiler services are reached.

No helper on the call path performs a hidden calculation or old solver; every compiler path reached is a genuine model-compiler service.

# src/models/architecture/building/AutoMovieArchetypeEscalator.ts#AutoMovieArchetypeEscalator.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary Family declaration over the model compiler services.

`AutoMovieArchetypeEscalator.create` is a family factory; its declaration path declares dimensions, parts, connections, joints, fragments, sites, materials and mass properties and delegates drawing, derivation and compilation to `AutoMovieCoreModelCompiler` and `AutoMovieArchetype.compile`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation Only genuine model-compiler services are reached.

No helper on the call path performs a hidden calculation or old solver; every compiler path reached is a genuine model-compiler service.

# src/models/architecture/building/AutoMovieArchetypeEscalator.ts#AutoMovieArchetypeEscalator.tread

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary Rigid tread declaration over the model compiler services.

`AutoMovieArchetypeEscalator.tread` builds the separate rigid tread model from the escalator's recorded width and handrail height; `treadEscalatorArchetype` declares the tread part, sites and mass-line physics, derives own-dimension handrail offsets with `AutoMovieCoreModelCompiler.derive`, draws dimensions and compiles through `AutoMovieArchetype.compile`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation Only genuine model-compiler services are reached.

The helper only assembles the declaration and calls `AutoMovieCoreModelCompiler.draw`/`derive` and `AutoMovieArchetype.compile`; no local geometry, placement or old solver remains.

# src/models/architecture/building/AutoMovieArchetypeGate.ts#AutoMovieArchetypeGate.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary Family declaration over the model compiler services.

`AutoMovieArchetypeGate.create` is a family factory; its declaration path declares dimensions, parts, connections, joints, fragments, sites, materials and mass properties and delegates drawing, derivation and compilation to `AutoMovieCoreModelCompiler` and `AutoMovieArchetype.compile`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation Only genuine model-compiler services are reached.

No helper on the call path performs a hidden calculation or old solver; every compiler path reached is a genuine model-compiler service.

# src/models/architecture/building/AutoMovieArchetypeHatch.ts#AutoMovieArchetypeHatch.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary Family declaration over the model compiler services.

`AutoMovieArchetypeHatch.create` is a family factory; its declaration path declares dimensions, parts, connections, joints, fragments, sites, materials and mass properties and delegates drawing, derivation and compilation to `AutoMovieCoreModelCompiler` and `AutoMovieArchetype.compile`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation Only genuine model-compiler services are reached.

No helper on the call path performs a hidden calculation or old solver; every compiler path reached is a genuine model-compiler service.

# src/models/architecture/building/AutoMovieArchetypeMovingWalkway.ts#AutoMovieArchetypeMovingWalkway.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary Family declaration over the model compiler services.

`AutoMovieArchetypeMovingWalkway.create` is a family factory; its declaration path declares dimensions, parts, connections, sites, materials and mass properties and delegates drawing, derivation and compilation to `AutoMovieCoreModelCompiler` and `AutoMovieArchetype.compile`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation Only genuine model-compiler services are reached.

No helper on the call path performs a hidden calculation or old solver; every compiler path reached is a genuine model-compiler service.

# src/models/architecture/building/AutoMovieArchetypeMovingWalkway.ts#AutoMovieArchetypeMovingWalkway.belt

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary Rigid belt declaration over the model compiler services.

`AutoMovieArchetypeMovingWalkway.belt` builds the separate rigid pallet band from the walkway's recorded length and width; `beltMovingWalkwayArchetype` declares its box part, band site and mass-per-metre physics and draws/compiles through `AutoMovieCoreModelCompiler.draw` and `AutoMovieArchetype.compile`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation Only genuine model-compiler services are reached.

The helper only assembles the declaration and calls genuine model-compiler draw and compile services; no local geometry, placement or old solver remains.

# src/models/architecture/building/AutoMovieArchetypeSaloonDoor.ts#AutoMovieArchetypeSaloonDoor.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary Family declaration over the model compiler services.

`AutoMovieArchetypeSaloonDoor.create` is a family factory; its declaration path declares dimensions, parts, connections, joints, fragments, sites, materials and mass properties and delegates drawing, derivation and compilation to `AutoMovieCoreModelCompiler` and `AutoMovieArchetype.compile`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation Only genuine model-compiler services are reached.

No helper on the call path performs a hidden calculation or old solver; every compiler path reached is a genuine model-compiler service.

# src/models/architecture/building/AutoMovieArchetypeStairs.ts#AutoMovieArchetypeStairs.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary Family declaration over the model compiler services.

`AutoMovieArchetypeStairs.create` is a family factory; its declaration path declares dimensions, parts, connections, joints, fragments, sites, materials and mass properties and delegates drawing, derivation and compilation to `AutoMovieCoreModelCompiler` and `AutoMovieArchetype.compile`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation Only genuine model-compiler services are reached.

No helper on the call path performs a hidden calculation or old solver; every compiler path reached is a genuine model-compiler service.

# src/models/architecture/building/AutoMovieArchetypeWall.ts#AutoMovieArchetypeWall.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary Family declaration over the model compiler services.

`AutoMovieArchetypeWall.create` is a family factory; its declaration path declares dimensions, parts, connections, sites, materials and mass properties and delegates drawing, derivation and compilation to `AutoMovieCoreModelCompiler` and `AutoMovieArchetype.compile`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation Only genuine model-compiler services are reached.

No helper on the call path performs a hidden calculation or old solver; every compiler path reached is a genuine model-compiler service.

# src/models/architecture/building/AutoMovieArchetypeWindow.ts#AutoMovieArchetypeWindow.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary Family declaration over the model compiler services.

`AutoMovieArchetypeWindow.create` is a family factory; its declaration path declares dimensions, parts, connections, joints, fragments, sites, materials and mass properties and delegates drawing, derivation and compilation to `AutoMovieCoreModelCompiler` and `AutoMovieArchetype.compile`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation Only genuine model-compiler services are reached.

No helper on the call path performs a hidden calculation or old solver; every compiler path reached is a genuine model-compiler service.
