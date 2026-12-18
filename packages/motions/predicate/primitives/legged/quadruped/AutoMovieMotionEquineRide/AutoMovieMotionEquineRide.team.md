# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.team

## @evidence ../../../../../src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.team

The team primitive maps the ordered pairs in `src/internal/equine-posture/EQUINE_HITCHES.ts#EQUINE_HITCHES` to IAutoMovieMotionMovementLegged declarations. Each horse keeps its gait inputs. Its hitched trajectory carries the pole movement, the two place counts, the shared spacing and rank length, and that horse's own advance. The map never multiplies a count by a distance or samples the pole.

The motion compiler enters `src/internal/motion-compiler/movement/prepareLeggedMovement.ts#prepareLeggedMovement` and resolves these counts through `src/internal/motion-compiler/movement/planLeggedFormation.ts#planLeggedFormation`. For a straight level pole route this service rotates the offsets into the starting frame and asks `@automovie/core#AutoMovieCoreMotionTrajectoryPlanner.plan` for the horse's route before footfall planning. It refuses a local offset on a bend or grade where a translated start would give the wrong parallel route.
