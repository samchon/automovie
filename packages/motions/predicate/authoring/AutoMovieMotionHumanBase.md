# src/authoring/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.seatPoint

## @evidence contracts/development/common.md#meaningful-documentation

The input seat locates the midpoint of its front edge in world metres. Its orientation and depth place the sitter's socket behind and above the edge. The returned point is expressed in world metres.

## @evidence contracts/development/implementation.md#principled-implementation

The geometry uses the stock seat formulation. It leaves clearance in front of the knee and behind the socket, includes any additional rise for the thigh underside, and rotates the offset with the seat frame.

## @evidence contracts/development/implementation.md#efficient-algorithms

The owner reads the socket and hip rest data and places one point in the seat frame. The operation keeps no data between calls.

# src/authoring/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.support

## @evidence contracts/development/common.md#meaningful-documentation

The keyed support command records the anatomical contacts, their timing and the unsupported flight windows. A fixed sole or palm stays on its material point between posture keys.

## @evidence contracts/development/implementation.md#principled-implementation

The supported poses fit the material point and normal at each shared key. For a fixed palm the first admitted wrist attitude defines a stationary wrist target from the canonical hand-local palm point. The arm fit keeps that target and the body's authored elbow line across the support window. The phase law uses a ballistic arc only between the declared release and landing.

## @evidence contracts/development/implementation.md#efficient-algorithms

The command bounds its fits by the authored postures, support boundaries, swing clearances and ballistic keys. Fixed contact frames and the palm's wrist target are bound during preparation. Playback reads the prepared root, joint and planted-limb curves.

# src/authoring/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.sit

## @evidence contracts/development/implementation.md#principled-implementation

The mounted seating law checks the two tread bearings independently before fitting them to the common pelvis. Each failure names its tread and carries the world point of the material observation. The performance reports both failures in left-to-right order.

## @evidence contracts/development/implementation.md#efficient-algorithms

The coupled body fit runs only once both tread bearings are available. The fitted seated key and stirrup travels come from the same material observation and supply the mount track.
