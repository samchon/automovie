import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieRigAxis,
  IAutoMovieRigJoint,
  IAutoMovieVector3,
} from "@automovie/interface";

import { DEFAULT_JOINT_AXES } from "../humanoid-rom/DEFAULT_JOINT_AXES";
import type { IClinicalFrame } from "./IClinicalFrame";
import type { IHumanHelper } from "./IHumanHelper";
import { SKIN_SLIDES } from "./SKIN_SLIDES";
import { clinicalFrame } from "./clinicalFrame";

/**
 * State the joint of a link that only carries skin, such as a lid or a part of the tongue.
 *
 * It slides along the axes of its parent and then turns by its clinical angles, each where it has
 * a range. A link that spreads the twist of a segment turns about the segment alone.
 */
export function stateSkinHelper(
  { bone, parent, rest, constraint, slide, axes, segmentTwist }: IHumanHelper,
): IAutoMovieRigJoint {
  const joint: Omit<IAutoMovieRigJoint, "motion"> = {
    id: bone,
    parent,
    child: bone,
    frame: { position: rest.translation, rotation: rest.rotation },
  };
  if (segmentTwist)
    return {
      ...joint,
      motion: {
        type: "axes",
        axes: [{ id: "twist", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: null, rest: 0 }],
      },
    };
  const { order, directionOf }: IClinicalFrame = clinicalFrame(
    axes ?? DEFAULT_JOINT_AXES,
    {},
    rest.rotation,
    (name) => constraint[name] !== null,
  );
  // Slides lie in the parent, and an axis is stated in the frame of the joint.
  const back = (way: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieGeometryQuaternion.rotateVector(AutoMovieGeometryQuaternion.inverse(rest.rotation), way);
  return {
    ...joint,
    motion: {
      type: "axes",
      axes: [
        ...SKIN_SLIDES.flatMap((
          { id, axis, way },
        ): readonly IAutoMovieRigAxis[] => {
          const [least, most] = [slide?.min[axis] ?? 0, slide?.max[axis] ?? 0];
          return least === most
            ? []
            : [{ id, motion: "slide", direction: back(way), range: { least, most }, rest: 0 }];
        }),
        ...order.map((name): IAutoMovieRigAxis => {
          const { min: least, max: most } = constraint[name]!;
          return { id: name, motion: "turn", direction: directionOf(name), range: { least, most }, rest: 0 };
        }),
      ],
    },
  };
}
