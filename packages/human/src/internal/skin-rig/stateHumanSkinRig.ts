import type {
  IAutoMovieRigAxis,
  IAutoMovieRigCoupling,
  IAutoMovieRigFreedom,
  IAutoMovieRigJoint,
  IAutoMovieRigLink,
  IAutoMovieSkinReading,
  IAutoMovieSkinRig,
  IAutoMovieSkinTwist,
} from "@automovie/interface";

import { HUMAN_FACE_BASE_CHANNELS } from "../face-channels/HUMAN_FACE_BASE_CHANNELS";
import type { IGirdleLaw } from "../figure-rig/IGirdleLaw";
import type { PreparedFigureTurns } from "../figure-rig/PreparedFigureTurns";
import { clinicalAxes } from "../figure-rig/clinicalAxes";
import { encloseRange } from "../figure-rig/encloseRange";
import { figureCouplings } from "../figure-rig/figureCouplings";
import { girdleLaw } from "../figure-rig/girdleLaw";
import { shoulderBorder } from "../figure-rig/shoulderBorder";
import type { ClinicalAxis } from "../humanoid-rom/ClinicalAxis";
import { DEFAULT_JOINT_AXES } from "../humanoid-rom/DEFAULT_JOINT_AXES";
import { HUMAN_JOINT_LIMITS } from "../humanoid-rom/HUMAN_JOINT_LIMITS";
import type { IHumanJointAxes } from "../humanoid-rom/IHumanJointAxes";
import type { IHumanJointFollow } from "../humanoid-rom/IHumanJointFollow";
import type { IHumanJointLimits } from "../humanoid-rom/IHumanJointLimits";
import type { IHumanRestAngles } from "../humanoid-rom/IHumanRestAngles";
import type { IClinicalFrame } from "./IClinicalFrame";
import type { IHumanBone } from "./IHumanBone";
import type { IHumanChannelMotion } from "./IHumanChannelMotion";
import type { IHumanSkeleton } from "./IHumanSkeleton";
import { clinicalFrame } from "./clinicalFrame";
import { skinReadingId } from "./skinReadingId";
import { stateSkinArm } from "./stateSkinArm";
import { stateSkinFollowers } from "./stateSkinFollowers";
import { stateSkinHelper } from "./stateSkinHelper";

/**
 * State the rig that a drawn skin of a person follows.
 *
 * Its joints are those of the figure: the same ids, the same clinical angles, the same ranges and
 * the same couplings. Only the frames of the links are those of the skin, and it rests in the
 * posture in which the skin is bound. So a pose of the figure is one of the skin, and at the values
 * at which the skin rests both stand alike.
 *
 * Beside the joints of the figure it has the links that only carry skin: the parts of a segment
 * that spread its twist, the lids and the tongue. The channels of the face move those, the jaw and
 * the eyes.
 *
 * It has every channel that all faces have, also one that moves nothing on this face, so a pose
 * may always state it.
 *
 * @param channels Channels that move a shape of this skin and no joint.
 */
export function stateHumanSkinRig({ skeleton, jointAxes, restFrames, expressionJoints, channels = [], readBorder = shoulderBorder }: {
  readonly readBorder?: typeof shoulderBorder;
  readonly skeleton: IHumanSkeleton;
  readonly jointAxes: Readonly<Partial<Record<string, IHumanJointAxes>>>;
  readonly restFrames: Readonly<Partial<Record<string, IHumanRestAngles>>>;
  readonly expressionJoints: readonly IHumanChannelMotion[];
  readonly channels?: readonly string[];
}): IAutoMovieSkinRig {
  const { id, bones, helpers, floors, follows } = skeleton;
  const root: IHumanBone | undefined = bones.find(
    ({ parent }) => parent === null,
  );
  if (root === undefined)
    throw new Error("The skeleton of a skin has no root.");
  const limits: Readonly<Partial<Record<string, IHumanJointLimits>>> = Object.fromEntries(
    bones.flatMap(({ bone, constraint }) =>
      constraint ? [[bone, constraint]] : [],
    ),
  );
  const girdles: readonly { readonly arm: string; readonly bone: string; readonly law: IGirdleLaw }[] =
    ARMS.flatMap(({ bone: arm, side }) => {
      const follow: IHumanJointFollow | undefined = follows.find(
        ({ of }) => of === arm,
      );
      return follow && bones.some(({ bone }) => bone === follow.bone)
        ? [
            {
              arm,
              bone: follow.bone,
              law: girdleLaw(
                toFigure(follow),
                side,
                (limits[follow.bone] ?? HUMAN_JOINT_LIMITS[follow.bone])!,
              ),
            },
          ]
        : [];
    });
  type Arm = ReturnType<typeof stateSkinArm> & { frame: IClinicalFrame };
  const arms: ReadonlyMap<string, Arm> = new Map(
    bones.flatMap((bone): readonly [string, Arm][] => {
      const side = ARMS.find((one) => one.bone === bone.bone)?.side;
      if (side === undefined || bone.constraint === null) return [];
      const law: IGirdleLaw | null = girdles.find(({ arm }) => arm === bone.bone)?.law ?? null;
      const frame = frameOf(bone);
      return [
        [
          bone.bone,
          { frame, ...stateSkinArm(side, bone.constraint, law, frame, readBorder(side, law)) },
        ],
      ];
    }),
  );
  const readings: IAutoMovieSkinReading[] = [];
  const prepared: PreparedFigureTurns = new Map();
  const joints: readonly IAutoMovieRigJoint[] = [
    ...bones.flatMap((bone) => bone.parent === null ? [] : [jointOf(bone, bone.parent)]),
    ...helpers.map(stateSkinHelper),
  ];
  const motions: Map<string, IAutoMovieRigJoint["motion"]> = new Map();
  for (const { id, motion } of joints)
    if (!motions.has(id)) motions.set(id, motion);
  const links: readonly IAutoMovieRigLink[] = [...bones, ...helpers].map(
    ({ bone }) => ({
      id: bone,
      mass: null,
      solids: [],
    }),
  );
  const twists: readonly IAutoMovieSkinTwist[] = helpers.flatMap(
    ({ bone, parent, segmentTwist }) =>
      segmentTwist
        ? [
            {
              follower: { of: bone, axis: "twist" },
              segment: parent,
              parent: segmentTwist.parent,
              end: segmentTwist.end,
              fraction: segmentTwist.fraction,
              ...(segmentTwist.carriesEnd && { carriesEnd: true as const }),
            },
          ]
        : [],
  );
  const couplings: readonly IAutoMovieRigCoupling[] = [
    ...figureCouplings(links, limits, prepared),
    ...girdles.flatMap(({ arm, law }): readonly IAutoMovieRigCoupling[] => {
      const from = arms.get(arm)?.from;
      return from ? [{ ...law.coupling, from }, law.whole] : [];
    }),
    ...stateSkinFollowers({ joints, expressionJoints, helpers }),
  ].map(admitRest);
  return {
    rig: {
      type: "rig",
      id,
      links,
      joints,
      channels: [
        ...new Set([
          ...HUMAN_FACE_BASE_CHANNELS,
          ...expressionJoints.map(({ channel }) => channel),
          ...channels,
        ]),
      ].map((channel) => ({
        id: channel,
        unit: "share",
        range: { least: 0, most: 1 },
        rest: 0,
      })),
      couplings,
    },
    root: { position: root.rest.translation, rotation: root.rest.rotation },
    twists,
    floors,
    readings,
  };

  /** The clinical zero of a bone. An axis without a range keeps the posture of the skin. */
  function frameOf(
    { bone, axes, rest, constraint }: IHumanBone,
    moves: (name: ClinicalAxis) => boolean = (name) => constraint === null ||
      constraint[name] !== null,
  ): IClinicalFrame {
    return clinicalFrame(
      axes ?? jointAxes[bone] ?? DEFAULT_JOINT_AXES,
      restFrames[bone] ?? {},
      rest.rotation,
      moves,
    );
  }

  function jointOf(bone: IHumanBone, parent: string): IAutoMovieRigJoint {
    const { bone: name, rest, constraint } = bone;
    const girdle = girdles.find((one) => one.bone === name);
    const frame: IClinicalFrame = girdle
      ? frameOf(bone, (axis) => girdle.law.axes.some((one) => one.id === axis))
      : (arms.get(name)?.frame ?? frameOf(bone));
    const ball = arms.get(name)?.ball;
    const joint: IAutoMovieRigJoint = {
      id: name,
      parent,
      child: name,
      frame: { position: rest.translation, rotation: frame.rotation },
      motion: ball ?? {
        type: "axes",
        axes: girdle
          ? girdleAxes(girdle.law, frame, arms.get(girdle.arm)?.taken ?? 0)
          : constraint
            ? clinicalAxes({ bone: name, limits: constraint, prepared, ...frame })
            : frame.order.map((axis): IAutoMovieRigAxis => ({
                id: axis,
                motion: "turn",
                direction: frame.directionOf(axis),
                range: null,
                rest: frame.restOf(axis),
              })),
      },
    };
    // A joint with extra followers or a ball needs a clinical reading.
    // A girdle instead uses its own smaller set of axes.
    const { order, directionOf, restOf }: IClinicalFrame = frame;
    const { motion } = joint;
    if (!girdle && constraint && (motion.type !== "axes" ||
      motion.axes.some((axis) => !order.some((one) => one === axis.id))))
      readings.push({
        id: skinReadingId(name),
        joint: name,
        axes: order.map((axis): IAutoMovieRigAxis => {
          const { min: least, max: most } = constraint[axis]!;
          return {
            id: axis,
            motion: "turn",
            direction: directionOf(axis),
            range: encloseRange({ least, most }, restOf(axis)),
            rest: restOf(axis),
          };
        }),
      });
    return joint;
  }

  /** Let a coupling cover the posture in which the skin is bound. */
  function admitRest(coupling: IAutoMovieRigCoupling): IAutoMovieRigCoupling {
    if (coupling.type === "table") {
      const range = freedomOf(coupling.leader.of, coupling.leader.axis)?.range;
      const first = coupling.rows[0];
      const last = coupling.rows.at(-1);
      if (!range || !first || !last) return coupling;
      const rows = [
        ...(range.least < first.leader ? [{ leader: range.least, follower: first.follower }] : []),
        ...coupling.rows,
        ...(range.most > last.leader ? [{ leader: range.most, follower: last.follower }] : []),
      ];
      return rows.length === coupling.rows.length
        ? coupling
        : { ...coupling, rows };
    }
    if (coupling.type !== "sum" || coupling.range.least === coupling.range.most)
      return coupling;
    const rest: number = coupling.terms.reduce(
      (sum, { coordinate, factor }) => sum + factor * (freedomOf(coordinate.of, coordinate.axis)?.rest ?? 0),
      0,
    );
    return { ...coupling, range: encloseRange(coupling.range, rest) };
  }

  function freedomOf(
    of: string,
    axis: string | undefined,
  ): IAutoMovieRigFreedom | undefined {
    const motion = motions.get(of);
    return motion?.type === "axes"
      ? motion.axes.find((one) => one.id === axis)
      : undefined;
  }
}

/** The turns of a girdle in the frames of the skin, with the arm at the place where it is bound. */
function girdleAxes(
  { axes }: IGirdleLaw,
  { order, directionOf, restOf }: IClinicalFrame,
  taken: number,
): readonly IAutoMovieRigAxis[] {
  const [led, raise]: readonly IAutoMovieRigAxis[] = axes;
  return axes.map((axis): IAutoMovieRigAxis => {
    const name: ClinicalAxis = order.find(
      (one) => one === (axis === led ? raise!.id : axis.id),
    )!;
    const rest: number = axis === led ? taken : restOf(name) - (axis === raise ? taken : 0);
    return {
      ...axis,
      direction: directionOf(name),
      range: axis.range && encloseRange(axis.range, rest),
      rest,
    };
  });
}

/** The skin counts forward, up and right, and the figure left, up and forward. */
function toFigure(
  { from: { x, y, z }, ...follow }: IHumanJointFollow,
): IHumanJointFollow {
  return { ...follow, from: { x: 0 - z, y, z: x } };
}

/** The joints that are balls. */
const ARMS: readonly { readonly bone: string; readonly side: "left" | "right" }[] = [
  { bone: "leftUpperArm", side: "left" },
  { bone: "rightUpperArm", side: "right" },
];
