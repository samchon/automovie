# Apply joint ranges

For every clamp, projection, score and validation, read the range at the current pose with `AutoMovieGeometryRigRoomOperations.roomOf`. Include dependencies on other coordinates.

Use `AutoMovieGeometryRigRoomOperations.swingOf` for the shared boundary of both swing coordinates of a ball joint.

Evaluate the model at the requested value even beyond a stop. Report the exceeded limit with the pose.
