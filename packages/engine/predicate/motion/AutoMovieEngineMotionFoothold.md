# src/motion/AutoMovieEngineMotionFoothold.ts#AutoMovieEngineMotionFoothold.prepareSlide

## @evidence contracts/development/common.md#meaningful-documentation

The declaration states the slip window, the corresponding elapsed-second reader, the held contact branch and the owner of tangential velocity and friction admission.

## @evidence contracts/development/implementation.md#principled-implementation

The foothold supplies the world origin, orientation and support normal. A planted foothold holds the origin, and a slipping foothold uses the physical prop's plane slide at elapsed seconds. The reader returns the start position before slip and the position at lift afterward. A prop rest before lift holds its rest position for the remainder of the window. An empty or reversed interval is refused before either contact branch.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation snapshots the contact origin and, for a slipping foothold, prepares one slide and evaluates its position at lift. Each interior sample uses the prepared slide once and selects its position. Endpoint reads copy the captured positions. Sampling retains no history.
