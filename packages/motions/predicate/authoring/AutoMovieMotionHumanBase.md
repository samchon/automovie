# src/authoring/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.seatPoint

## @evidence contracts/development/common.md#meaningful-documentation

The input seat locates the midpoint of its front edge in world metres. Its orientation and depth place the sitter's socket behind and above the edge. The returned point is expressed in world metres.

## @evidence contracts/development/implementation.md#principled-implementation

The geometry uses the stock seat formulation. It leaves clearance in front of the knee and behind the socket, includes any additional rise for the thigh underside, and rotates the offset with the seat frame.

## @evidence contracts/development/implementation.md#efficient-algorithms

The owner reads the socket and hip rest data and places one point in the seat frame. The operation keeps no data between calls.
