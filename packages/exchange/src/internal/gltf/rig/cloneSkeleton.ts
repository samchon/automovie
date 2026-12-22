import type { IAutoMovieBone, IAutoMovieSkeleton } from "@automovie/interface";

/** Detach rest transforms, joint limits, helper bindings and driver examples. */
export function cloneSkeleton(
  skeleton: IAutoMovieSkeleton,
): IAutoMovieSkeleton {
  return {
    id: skeleton.id,
    ...(skeleton.helpers === undefined ? {} : { helpers: structuredClone(skeleton.helpers) }),
    ...(skeleton.drivers === undefined ? {} : { drivers: structuredClone(skeleton.drivers) }),
    ...(skeleton.floors === undefined ? {} : { floors: structuredClone(skeleton.floors) }),
    bones: skeleton.bones.map(
      (bone: IAutoMovieBone): IAutoMovieBone => ({
        ...bone,
        ...(bone.axes === undefined
          ? {}
          : {
              axes: {
                ...bone.axes,
                flexion: { ...bone.axes.flexion },
                abduction: { ...bone.axes.abduction },
                twist: { ...bone.axes.twist },
              },
            }),
        rest: {
          translation: { ...bone.rest.translation },
          rotation: { ...bone.rest.rotation },
          scale: { ...bone.rest.scale },
        },
        constraint:
          bone.constraint === null
            ? null
            : {
                ...bone.constraint,
                ...(bone.constraint.abductionFlexed
                  ? { abductionFlexed: { ...bone.constraint.abductionFlexed } }
                  : {}),
                ...(bone.constraint.twistFlexed
                  ? { twistFlexed: { ...bone.constraint.twistFlexed } }
                  : {}),
                ...(bone.constraint.swingTwist === undefined ||
                bone.constraint.swingTwist === null
                  ? {}
                  : {
                      swingTwist: {
                        ...bone.constraint.swingTwist,
                        twist: { ...bone.constraint.swingTwist.twist },
                      },
                    }),
                flexion:
                  bone.constraint.flexion === null
                    ? null
                    : { ...bone.constraint.flexion },
                abduction:
                  bone.constraint.abduction === null
                    ? null
                    : { ...bone.constraint.abduction },
                twist:
                  bone.constraint.twist === null
                    ? null
                    : { ...bone.constraint.twist },
              },
      }),
    ),
  };
}
