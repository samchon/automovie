# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.doorway

## @evidence ../../../../../../src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.doorway

The primitive passes the obstacle and aperture selection to `src/internal/motion-compiler/compileHumanFrameQuery.ts#compileHumanFrameQuery`. The doorway service `src/internal/reference-frames/readHumanFrameDoorway.ts#readHumanFrameDoorway` selects the travel opening, places moving corners and intersects the footprint with the passage axis. It owns the IDoorwayResult including clearance findings.
