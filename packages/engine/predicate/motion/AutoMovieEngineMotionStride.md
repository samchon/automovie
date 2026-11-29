# src/motion/AutoMovieEngineMotionStride.ts#AutoMovieEngineMotionStride.plan

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc defines each stance from the cycle's turns and its Hildebrand touchdown share and duty factor. It defines the plant as Raibert's neutral point, with the straight-line closed form and the omitted feedback term, and the swing as a minimum-jerk quintic plus a sine lift. It states how a stopped cycle and the time before the first touchdown are handled, and lists every refusal.

## @evidence contracts/development/implementation.md#principled-implementation

Stance windows come from the cycle's inverse, `when`, at the touchdown and lift-off turns. Each plant is the mount's world point at the window's middle second, on the ground, so it stays exact on curves and under acceleration. Planting and swinging are shared with `place`.

## @evidence contracts/development/implementation.md#efficient-algorithms

The stances are found once, two inverse reads each, over only the strides the window covers. A read binary-searches them and evaluates one closed-form swing.

# src/motion/AutoMovieEngineMotionStride.ts#AutoMovieEngineMotionStride.place

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc says when to use the given-windows form: a limb whose touchdown and duty change from stride to stride. It defines the plant, the swing, the stand before the first window and after the last, and each refusal.

## @evidence contracts/development/implementation.md#principled-implementation

The given windows are validated as an ordered, non-overlapping sequence. Each is then planted and swung by the same code as `plan`, so a steady cycle's windows place the same feet bit for bit.

## @evidence contracts/development/implementation.md#efficient-algorithms

One pass validates the windows and one plants them, a carrier read each. A read binary-searches the stances.
