import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineGravity,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { HumanPreparedPlayback } from "../../perform/internal/HumanPreparedPlayback";
import { GymnasticsFlight } from "../../sport/internal/GymnasticsFlight";
import { HumanFootRotation } from "../../posture/internal/HumanFootRotation";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import { prepareStandPosture } from "../../compose/locomotion/stand";
import { prepareHumanFootSockets } from "../../posture/internal/humanFootSockets";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";

/*
 * Append a hang's release and drop to a plan that ends hanging: the body keeps
 * the hanging shape and falls freely until its lowest toe meets the ground (`t
 * = sqrt(2 h / g)`), then absorbs into the stand over `ABSORB` with the hips
 * dipping `DIP` and the stand's root on the toes' midpoint, so the feet land
 * under the stand they end in.
 * Parameter context: The action's context.
 * Parameter plan: The plan ending in the hang.
 * Parameter ground: The ground's height, world metres.
 * Returns: The plan with the drop and landing appended.
 */
export function treeClimbDrop(
  context: Pick<IAutoMovieMotionHumanActionContext, "body">,
  plan: IAutoMovieMotionHumanActionPlan,
  ground: number,
): IAutoMovieMotionHumanActionPlan {
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  const g: number = AutoMovieEngineGravity.STANDARD;
  const release: number = plan.end;
  const {
    share,
  }: ReturnType<typeof AutoMovieEngineMotionSampling.prepareMinimumJerk> =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const freeze: ReturnType<typeof GymnasticsFlight.prepareFreeze> =
    GymnasticsFlight.prepareFreeze(body);
  const stand: ReturnType<typeof prepareStandPosture> =
    prepareStandPosture(body);
  const sockets: Record<
    AutoMovieHumanSide,
    ReturnType<typeof prepareHumanFootSockets>
  > = {
    left: prepareHumanFootSockets(body, "left"),
    right: prepareHumanFootSockets(body, "right"),
  };
  function capture(hanging: IAutoMovieMotionHumanActionPlan): IDrop {
    const frozen: ReturnType<
      ReturnType<typeof GymnasticsFlight.prepareFreeze>
    > = freeze(hanging.posture(release));
    const hang: IAutoMovieMotionHumanPosture = frozen.posture;
    const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
      frozen.pose,
    );
    const left: IAutoMovieVector3 =
      bones[AutoMovieEngineBoneIndex.leftToes]!.worldPosition;
    const right: IAutoMovieVector3 =
      bones[AutoMovieEngineBoneIndex.rightToes]!.worldPosition;
    function lowest(
      side: AutoMovieHumanSide,
    ): IAutoMovieMotionHumanFoot.ISocket {
      return sockets[side](bones).reduce(
        (
          a: IAutoMovieMotionHumanFoot.ISocket,
          b: IAutoMovieMotionHumanFoot.ISocket,
        ): IAutoMovieMotionHumanFoot.ISocket =>
          a.point.y <= b.point.y ? a : b,
      );
    }
    const soles: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.ISocket> =
      { left: lowest("left"), right: lowest("right") };
    const scheduled: number = Math.max(0, Math.min(left.y, right.y) - ground);
    const height: number = Math.max(
      0,
      Math.min(soles.left.point.y, soles.right.point.y) - ground,
    );
    const landed: IAutoMovieMotionHumanPosture = {
      ...hang,
      root: { ...hang.root, y: hang.root.y - height },
    };
    const feet: IAutoMovieVector3 = {
      ...AutoMovieEngineVector3.prepareLerp(left, right)(0.5),
      y: ground,
    };
    const stood: IAutoMovieMotionHumanPosture = {
      ...stand(feet, hang.yaw),
      limbs: {},
    };
    // Each joint the absorption blends, with its angles at the landing and in
    // the stance, read once.
    const blends: IJointBlend[] = (
      [
        ...Object.keys(landed.joints),
        ...Object.keys(stood.joints),
      ] as (keyof IAutoMovieMotionHumanPosture["joints"])[]
    ).map(
      (bone: keyof IAutoMovieMotionHumanPosture["joints"]): IJointBlend => ({
        bone,
        a: landed.joints[bone] ?? [0, 0, 0],
        b: stood.joints[bone] ?? [0, 0, 0],
      }),
    );
    function foot(side: AutoMovieHumanSide): IFoot {
      const { socket, point }: IAutoMovieMotionHumanFoot.ISocket = soles[side];
      const rotation: IAutoMovieQuaternion =
        bones[LEGS[side].foot]!.worldRotation;
      const knee: IAutoMovieVector3 = bones[LEGS[side].lower]!.worldPosition;
      const bend: IAutoMovieVector3 = { ...knee, y: knee.y - height };
      const remaining: number = Math.max(0, point.y - height - ground);
      const flat: IAutoMovieQuaternion = HumanFootRotation(
        humanFootHeading(rotation),
        0,
      );
      return {
        socket,
        anchor: { ...point, y: ground },
        rotation,
        turn: AutoMovieEngineQuaternion.prepareSlerp(rotation, flat),
        offset: prepareHumanFootOffset(body, side, socket),
        bend,
        remaining,
        after: remaining <= 1e-8 ? 0 : SECOND_FOOT,
      };
    }
    return {
      hang,
      height,
      scheduled,
      landed,
      stood,
      root: AutoMovieEngineVector3.prepareLerp(landed.root, stood.root),
      blends,
      feet: { left: foot("left"), right: foot("right") },
    };
  }
  const entered: IDrop = capture(plan);
  const fall: number = Math.sqrt((2 * entered.scheduled) / g);
  const touchdown: number = release + fall;
  const end: number = touchdown + ABSORB;
  function scale(ratio: number): number {
    return (ratio * release) / end;
  }
  const dipDepth: number = DIP * body.measure.hipHeight;

  function preparePosture(
    hanging: IAutoMovieMotionHumanActionPlan.Read,
    drop: IDrop,
  ): IAutoMovieMotionHumanActionPlan["posture"] {
    // Keep the placed clock while landing on the refreshed predecessor
    // geometry. When the geometry is unchanged the launch rate is zero.
    const rate: number = (0.5 * g * fall * fall - drop.height) / fall;
    return (t, ...args): IAutoMovieMotionHumanPosture => {
      const clamped: number = Math.max(0, Math.min(end, t));
      if (clamped <= release) return hanging(clamped, ...args);
      const { hang, landed, stood }: IDrop = drop;
      if (clamped < touchdown) {
        const s: number = clamped - release;
        return {
          ...hang,
          root: { ...hang.root, y: hang.root.y + rate * s - 0.5 * g * s * s },
        };
      }
      const w: number = share((clamped - touchdown) / ABSORB);
      const dip: number = dipDepth * Math.sin(Math.PI * w);
      const joints: IAutoMovieMotionHumanPosture["joints"] = {
        ...stood.joints,
      };
      for (const { bone, a, b } of drop.blends) {
        joints[bone] = [
          a[0] + (b[0] - a[0]) * w,
          a[1] + (b[1] - a[1]) * w,
          a[2] + (b[2] - a[2]) * w,
        ];
      }
      const root: IAutoMovieVector3 = drop.root(w);
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = {};
      for (const side of SIDES) {
        const foot: IFoot = drop.feet[side];
        const sinceTouchdown: number = clamped - touchdown;
        const planted: boolean = sinceTouchdown >= foot.after;
        const rotation: IAutoMovieQuaternion = foot.turn(w);
        const offset: IAutoMovieVector3 = foot.offset(
          joints[LEGS[side].toes]?.[0] ?? 0,
        );
        const goal: IAutoMovieHumanLimbGoal = {
          point: AutoMovieEngineVector3.subtract(
            {
              ...foot.anchor,
              y:
                ground +
                (planted
                  ? 0
                  : foot.remaining * (1 - share(sinceTouchdown / foot.after))),
            },
            AutoMovieEngineQuaternion.rotateVector(rotation, offset),
          ),
          bend: foot.bend,
          rotation,
          ...(planted ? { planted, contact: offset } : {}),
        };
        limbs[LEGS[side].limb] = goal;
      }
      return {
        ...stood,
        root: { ...root, y: root.y - dip },
        pitch: landed.pitch + (stood.pitch - landed.pitch) * w,
        roll: landed.roll + (stood.roll - landed.roll) * w,
        joints,
        limbs,
      };
    };
  }
  function windows(
    hanging: IAutoMovieMotionHumanActionPlan,
    drop: IDrop,
  ): IAutoMovieMotionHumanContactWindow[] {
    return [
      ...hanging.contacts.map(
        (
          window: IAutoMovieMotionHumanContactWindow,
        ): IAutoMovieMotionHumanContactWindow => ({
          ...window,
          start: scale(window.start),
          end: scale(window.end),
        }),
      ),
      ...SIDES.map(
        (side: AutoMovieHumanSide): IAutoMovieMotionHumanContactWindow => ({
          part: LEGS[side].part,
          kind: "plant",
          socket: drop.feet[side].socket,
          support: { kind: "ground" },
          start: (touchdown + drop.feet[side].after) / end,
          end: 1,
        }),
      ),
    ];
  }
  const events: IAutoMovieMotionEvent[] = [
    ...plan.events.map(
      (event: IAutoMovieMotionEvent): IAutoMovieMotionEvent => ({
        ...event,
        ratio: scale(event.ratio),
      }),
    ),
    { name: "release", ratio: release / end },
    { name: "touchdown", ratio: touchdown / end },
  ];
  function prepareDrop(
    hanging: IAutoMovieMotionHumanActionPlan,
    drop: IDrop,
  ): IAutoMovieMotionHumanActionPlan {
    return HumanPreparedPlayback.rebindPosture(
      {
        end,
        events,
        contacts: windows(hanging, drop),
        base: { kind: "standing" },
        posture: preparePosture(hanging.posture, drop),
        ...(hanging.preparePosture === undefined
          ? {}
          : {
              preparePosture: (
                channels: readonly AutoMovieMotionHumanChannel[],
              ) => preparePosture(hanging.preparePosture!(channels), drop),
            }),
        yields: hanging.yields ?? [],
      },
      hanging,
      body,
    );
  }
  return {
    ...prepareDrop(plan, entered),
    prepare: (): IAutoMovieMotionHumanActionPlan => {
      const hanging: IAutoMovieMotionHumanActionPlan = plan.prepare?.() ?? plan;
      return prepareDrop(hanging, capture(hanging));
    },
  };
}

/*
 * Seconds the landing takes to absorb into the stand (provisional).
 */
const ABSORB: number = 0.4;

/*
 * How deep the hips dip in the absorb, a share of the hip height (provisional:
 * a soft landing's knee bend).
 */
const DIP: number = 0.18;

/*
 * Time available for a higher foot to acquire the floor after touchdown.
 */
const SECOND_FOOT: number = ABSORB / 2;

/*
 * Each leg's foot and shin bones, toes joint, limb and contact part.
 */
const LEGS: Record<
  AutoMovieHumanSide,
  {
    foot: number;
    lower: number;
    toes: "leftToes" | "rightToes";
    limb: "leftLeg" | "rightLeg";
    part: "leftFoot" | "rightFoot";
  }
> = {
  left: {
    foot: AutoMovieEngineBoneIndex.leftFoot,
    lower: AutoMovieEngineBoneIndex.leftLowerLeg,
    toes: "leftToes",
    limb: "leftLeg",
    part: "leftFoot",
  },
  right: {
    foot: AutoMovieEngineBoneIndex.rightFoot,
    lower: AutoMovieEngineBoneIndex.rightLowerLeg,
    toes: "rightToes",
    limb: "rightLeg",
    part: "rightFoot",
  },
};

/*
 * The two independently observed floor sockets.
 */
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/*
 * The drop's displayed hang, floor landing, and stand.
 */
interface IDrop {
  /*
   * Resolved hanging angles with the old support goals released.
   */
  hang: IAutoMovieMotionHumanPosture;
  /*
   * The vertical gap to the lower toe in metres.
   */
  height: number;
  /*
   * The toe-bone height used to publish the action's existing fall clock.
   */
  scheduled: number;
  /*
   * The hanging shape where the foot meets the floor.
   */
  landed: IAutoMovieMotionHumanPosture;
  /*
   * The stance at the end of absorption.
   */
  stood: IAutoMovieMotionHumanPosture;
  /*
   * The root from the landing to the stance, by the ratio of the absorption.
   */
  root: (ratio: number) => IAutoMovieVector3;
  /*
   * All displayed joints read by the absorption blend, with their angles at
   * either end.
   */
  blends: readonly IJointBlend[];
  /*
   * Contact sockets and landing acquisitions by foot.
   */
  feet: Record<AutoMovieHumanSide, IFoot>;
}

/*
 * A foot's first physical floor point and its prepared landing.
 */
interface IFoot {
  /*
   * The lowest socket of the displayed foot at touchdown.
   */
  socket: IAutoMovieMotionHumanFoot.Socket;
  /*
   * The fixed world contact point in metres.
   */
  anchor: IAutoMovieVector3;
  /*
   * The hanging foot's rotation.
   */
  rotation: IAutoMovieQuaternion;
  /*
   * The foot's rotation from the hanging to the flat foot of the end of
   * absorption, by the ratio of the absorption.
   */
  turn: (ratio: number) => IAutoMovieQuaternion;
  /*
   * The foot's socket offset, by the toes' flexion, degrees.
   */
  offset: (toes?: number) => IAutoMovieVector3;
  /*
   * The displayed knee as the leg arrives.
   */
  bend: IAutoMovieVector3;
  /*
   * The second foot's remaining translation down to its floor socket.
   */
  remaining: number;
  /*
   * Seconds after the first touchdown until this foot bears load.
   */
  after: number;
}

/*
 * One joint's angles at the landing and in the stance.
 */
interface IJointBlend {
  bone: keyof IAutoMovieMotionHumanPosture["joints"];
  a: readonly [number, number, number];
  b: readonly [number, number, number];
}
