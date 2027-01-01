# src/templates/vehicles/AutoMovieArchetypeWheelAssembly.ts#AutoMovieArchetypeWheelAssembly.compose

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeWheelAssembly.compose` forwards its arguments to `src/internal/templates/wheel-assembly/declareWheelModulePart.ts#declareWheelModulePart`. The public call in `src/internal/templates/wheel-carriers/runnerAxle.ts#runnerAxle` uses this operation directly. The axle selects each side independently. A supplied part use retains its bindings, otherwise RunningWheel provides missing hub and tyre. A fixed mount connects flange and seat. A null band omits road contact, while default radius and interval reference the mark. Geometry resolves coaxial fit and rolling dimensions.

- satisfied: true
