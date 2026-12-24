import type {
  AutoMovieHumanoidBone,
  AutoMovieVector3Tuple,
  IAutoMovieCompilerRegistry,
  IAutoMovieHumanCanonicalSolids,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanCanonicalProfileBuild } from "../canonical-body/canonical-profile/humanCanonicalProfileBuild";
import { readHumanJointStrength } from "../joint/read-human-joint-strength/readHumanJointStrength";
import { humanFinding } from "./humanFinding";

/**
 * Give a registered figure the drives, the soles and the skin of the canonical
 * profile. Frames and solids are those of the figure that moves, and the masses
 * those of its own segments.
 *
 * A drive without a measured strength is estimated. The warnings name every
 * value that nobody measured on the person.
 */
export function humanPhysicalProfile(
  input: humanPhysicalProfile.IInput,
): IAutoMovieResult<IAutoMoviePhysicalProfile, Finding, null> {
  const { bones, segments: weighed } = input;
  const drawn = new Map(bones.map((bone) => [bone.bone, bone]));
  const joints = new Map<string, IAutoMovieHumanCanonicalSolids.IJoint>();
  for (
    const { bone, parent, carrier, position: [x, y, z], tip } of
    input.joints
  ) {
    const row = drawn.get(bone);
    if (!row) continue;
    const { radius, section, wristRadius, heel, heelMiddle, heelBreadth, ballMiddle, ballBreadth } = row;
    joints.set(bone, {
      parent,
      carrier,
      position: { x, y, z },
      tip: tip && { x: tip[0], y: tip[1], z: tip[2] },
      radius,
      section,
      wristRadius,
      heelBreadth,
      ballBreadth,
      heel: turn(heel),
      heelMiddle: turn(heelMiddle),
      ballMiddle: turn(ballMiddle),
    });
  }
  const heights: number[] = bones.flatMap(({ position, tip, heel }) =>
    [position, tip, heel].flatMap((point) => (point ? [point[1]] : [])),
  );
  const person = {
    male: input.sex === "male",
    mass: weighed.mass,
    height: input.stature ?? Math.max(...heights) - Math.min(...heights),
  };
  let built: IAutoMoviePhysicalProfile;
  try {
    built =
      humanCanonicalProfileBuild(joints, weighed.mass, weighed.id, person);
  } catch (error) {
    return {
      success: false,
      value: null,
      errors: [
        humanFinding(
          "human.profile",
          "unsupported",
          ["observations"],
          "a figure with every joint and solid of a body",
          error instanceof Error ? error.message : "Invalid figure.",
        ),
      ],
    };
  }
  const masses = new Map(
    weighed.segments.map((segment) => [segment.bone, segment]),
  );
  const guessed: string[] = built.joints.flatMap(({ child, axes }) =>
    axes.flatMap(({ channel }) => {
      const clinical = channel.slice(child.length + 1) as Clinical;
      return readHumanJointStrength(
        person,
        child as AutoMovieHumanoidBone,
        clinical,
      )
        ? []
        : [channel];
    }),
  );
  return {
    success: true,
    value: {
      ...built, centerOfMass: weighed.centerOfMass,
      segments: built.segments.map((segment): IAutoMoviePhysicalSegment => {
        const { mass, centerOfMass, inertia, inertiaRotation } = masses.get(segment.bone) ?? segment;
        return { ...segment, mass, centerOfMass, inertia, inertiaRotation };
      }),
      provenance: `${weighed.provenance} Drives of the canonical profile. See the warnings for what they assume.`,
    },
    warnings: [
      ...(guessed.length ? [warning(guessed.join(", "), "a measured greatest torque of each of these turns",
        "Nobody measured how strong these turns are. Each takes 50 N m for every kilogram that it carries.")] : []),
      warning("drives", "torques measured on the person",
        "The other greatest torques are means of groups of people, scaled by weight and height."),
      warning("gains", "a stiffness and a damping measured at each joint",
        "A drive takes its mean greatest torque as its stiffness for one radian, and the damping that just avoids swinging."),
      warning("skin", "friction and give measured on the skin",
        "The skin takes a friction of 0.7, no rebound and no give."),
      ...(input.stature === undefined ? [warning("stature", "a measured stature",
        "The torques take the height of the figure's joints and tips for the stature.")] : []),
      ...(input.sex === undefined ? [warning("sex", "the sex of the person", "The torques are those of women.")] : []),
    ],
  };
}

export namespace humanPhysicalProfile {
  export interface IInput {
    readonly joints: IAutoMovieModelProducts.IHumanoid["joints"];
    readonly bones: IAutoMovieModelProducts["polygonBind"];
    readonly segments: IAutoMovieModelProducts.IHumanSegments;
    readonly sex: "female" | "male" | undefined;
    /** Metres. */
    readonly stature: number | undefined;
  }
}
type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;

type Clinical = Parameters<typeof readHumanJointStrength>[2];

/** Forward, up and left become left, up and forward. */
function turn(
  point: AutoMovieVector3Tuple | undefined,
): IAutoMovieVector3 | undefined {
  return point && { x: point[2], y: point[1], z: point[0] };
}

function warning(value: string, expected: string, reason: string): Finding {
  return {
    ...humanFinding("human.profile", "unsupported", [], expected, reason, value),
    severity: "warning",
  };
}
