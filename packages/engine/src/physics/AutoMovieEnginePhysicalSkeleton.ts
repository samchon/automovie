import type {
  IAutoMovieMark,
  IAutoMovieMarkSkeleton,
  IAutoMoviePhysicalSegmentState,
} from "@automovie/interface";

/** Inspection marks for cached physical skeletons. */
export namespace AutoMovieEnginePhysicalSkeleton {
  /**
   * Prepare inspection marks of articulated bodies from a cached frame.
   *
   * One bone segment per joint, parent to child, and one joint point per
   * segment, for any rig. Kind and label `bone` are ochre `c8a24a` at
   * `<body>/<child>/bone`; `joint` pink `ff7eb6` at `<body>/<bone>/joint`;
   * both unanchored world metres. It throws naming the body and bone when a
   * segment is missing.
   *
   * ```ts
   * const mark = AutoMovieEnginePhysicalSkeleton.prepareMark(bodies);
   * const marks = mark(cache.at(t));
   * ```
   *
   * @param bodies Scene body ids with their profiles.
   * @returns From the cached state, each body's bone marks in joint order,
   *   then its joint marks in segment order.
   */
  export function prepareMark(
    bodies: IAutoMovieMarkSkeleton.IProps["bodies"],
  ): (frame: IAutoMovieMarkSkeleton.IProps["frame"]) => IAutoMovieMark[] {
    const drawn: readonly IDrawn[] = bodies.flatMap((body): IDrawn[] => [
      ...body.profile.joints.map(
        (joint): IDrawn => ({
          path: `${body.id}/${joint.child}/bone`,
          body: body.id,
          bone: joint.child,
          parent: joint.parent,
        }),
      ),
      ...body.profile.segments.map(
        (segment): IDrawn => ({
          path: `${body.id}/${segment.bone}/joint`,
          body: body.id,
          bone: segment.bone,
        }),
      ),
    ]);
    return (
      frame: IAutoMovieMarkSkeleton.IProps["frame"],
    ): IAutoMovieMark[] => {
      function at(body: string, bone: string): number[] {
        const state: IAutoMoviePhysicalSegmentState | undefined =
          frame.bodies[body]?.[bone];
        if (state === undefined)
          throw new Error(
            `markAutoMovieSkeleton: the frame has no segment ${body}/${bone}`,
          );
        return [state.position.x, state.position.y, state.position.z];
      }
      return drawn.map(({ path, body, bone, parent }: IDrawn): IAutoMovieMark =>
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
}

/** One drawn bone, from its parent segment, or one drawn joint. */
interface IDrawn {
  path: string;
  body: string;
  bone: string;
  parent?: string;
}
