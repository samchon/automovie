# src/animals/AutoMovieArchetypeQuadrupedEntity.ts#AutoMovieArchetypeQuadrupedEntity.of

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc says what the entity carries and who reads it, and that the model is left unchanged. For each field it states:

- **rig:** its links and root;
- **pose root:** what it places;
- **effectors:** ids, kind, link, contact frame and axes, and chain;
- **sites:** how they are lowered and which link carries each;
- **bodies:** that none are produced.

It also names both refusals.

## @evidence contracts/development/implementation.md#principled-implementation

The rig is the skeleton reader's, so one rig serves the archetype's own posing and every entity reader.

- **Contacts:** each sole and site frame is re-expressed in its link's rest frame. The rest frames come from the engine's own forward kinematics of that rig, so posing the entity at rest returns every sole and contact exactly where the model has it.
- **Lowering:** sites and slots come from the engine's model lowering, so a contact offers the same slot on an animal as on any model.
- **Admission:** the result is admitted by `AutoMovieEngineEntity.prepare` before it is returned.

## @evidence contracts/development/implementation.md#efficient-algorithms

One skeleton read, one rest pose, one joint read and one model lowering per call. Each sole and site is one rigid change of frame.
