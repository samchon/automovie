# src/executable/subjects.ts#subjects

## @evidence contracts/development/common.md#meaningful-documentation

Each key from the Human capture catalog selects an asynchronous scene factory. The person's unqualified name selects its reference. The other keys select a pose sequence. The caller owns the returned scene and calls its disposal hook after the last draw.

## @evidence contracts/development/implementation.md#principled-implementation

The catalog and the resolver read the same ordered person and pose declarations. A factory resolves the key it was registered with. The reference uses the figure builder. Each matrix uses the same realized F1 mesh, construction and skeleton for the whole sequence. The contact baseline keeps the same poses and cameras with contact disabled. Speech goes through both the model's joint bindings and the renderer's expression weights, including the silence channel. Only shapes outside speech and ARKit get a direct weight.

## @evidence contracts/development/implementation.md#efficient-algorithms

Listing the subjects allocates one factory per name. Only creating a scene realizes a person. The matrix loader keys its preparation by the person, geometry, frames and preparation options, so changing the camera or pose leaves it reusable. The body matrix and body closeups request helper redistribution while the new rig is under inspection. A cold run reports one elapsed time per completed stage so a timeout can be located. Each draw scene retains one model instance and template across seeks and releases both on disposal. The specialized contact and speech builders receive the same disposal callback.
