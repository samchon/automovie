---
name: motion-primitives
description: Guides the engine kernels, authoring commands and grammar operators that hold all motion computation.
---

# Primitives

Primitives are the public engine kernels, authoring commands and grammar operators that templates and production laws compose. They hold all of motion's computation: solvers, searches, fits and optimization.

"Primitive" names only this layer. Name the kernel, command or operator you mean, because robotics calls an elementary movement a motion primitive, and that is a command here. A path is geometry without time; a trajectory is a path with time.

| Read | For |
| --- | --- |
| [Ownership](ownership.md) | Place, source and export a primitive or missing capability |
| [Real-time evaluation](evaluation.md) | Prepare motion in stages and sample it by time |
| [Fitting](fitting.md) | Fit limbs, swivels, supports and grips at keys |
| [Blending](blending.md) | Blend cuts, redirected reaches and layers |
| [Testing](testing.md) | Unit-test a primitive and measure its cost |
