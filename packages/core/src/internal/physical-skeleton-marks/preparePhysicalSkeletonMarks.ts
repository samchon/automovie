import type {
  IAutoMovieMark,
  IAutoMovieMarkSkeleton,
  IAutoMoviePhysicalSegmentState,
} from "@automovie/interface";

import type { IPhysicalSkeletonMarkDrawn } from "./IPhysicalSkeletonMarkDrawn";

/** Prepare inspection marks of articulated bodies from a cached frame. */
export function preparePhysicalSkeletonMarks(
  bodies: IAutoMovieMarkSkeleton.IProps["bodies"],
): (frame: IAutoMovieMarkSkeleton.IProps["frame"]) => IAutoMovieMark[] {
  const drawn: readonly IPhysicalSkeletonMarkDrawn[] = bodies.flatMap(
    (body): IPhysicalSkeletonMarkDrawn[] => [
      ...body.profile.joints.map(
        (joint): IPhysicalSkeletonMarkDrawn => ({
          path: `${body.id}/${joint.child}/bone`,
          body: body.id,
          bone: joint.child,
          parent: joint.parent,
        }),
      ),
      ...body.profile.segments.map(
        (segment): IPhysicalSkeletonMarkDrawn => ({
          path: `${body.id}/${segment.bone}/joint`,
          body: body.id,
          bone: segment.bone,
        }),
      ),
    ],
  );
  return (frame: IAutoMovieMarkSkeleton.IProps["frame"]): IAutoMovieMark[] => {
    function at(body: string, bone: string): number[] {
      const state: IAutoMoviePhysicalSegmentState | undefined =
        frame.bodies[body]?.[bone];
      if (state === undefined)
        throw new Error(
          `markAutoMovieSkeleton: the frame has no segment ${body}/${bone}`,
        );
      return [state.position.x, state.position.y, state.position.z];
    }
    return drawn.map(
      (
        { path, body, bone, parent }: IPhysicalSkeletonMarkDrawn,
      ): IAutoMovieMark =>
        parent === undefined
          ? {
              path,
              kind: "joint",
              label: "joint",
              color: 0xff7eb6,
              shape: { type: "points", points: at(body, bone) },
              flagged: false,
              anchor: null,
            }
          : {
              path,
              kind: "bone",
              label: "bone",
              color: 0xc8a24a,
              shape: {
                type: "segments",
                points: [...at(body, parent), ...at(body, bone)],
              },
              flagged: false,
              anchor: null,
            },
    );
  };
}
