import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionTrajectory,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanContactWindowPersonSupport,
  IAutoMovieMotionHumanContactWindowPropSupport,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanSeated,
  IAutoMovieMotionHumanSupportFrame,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { personContactSupport } from "../../internal/law/personContactSupport";
import { prepareHumanGroundFrame } from "../../internal/floor-contact-audit/prepareHumanGroundFrame";
import { prepareHumanFootSockets } from "../../internal/foot-support/prepareHumanFootSockets";

/*
 * The one reader of the frame a body's base rests on: the ground, a prop it
 * sits or stands on (a saddle, a cart's bed, a deck), or a performer's region
 * it is borne on, with that frame's velocity and acceleration at a second.
 * Every consumer reads it here: a presented weapon aimed in the support's
 * frame, a launch inheriting the support's velocity, the rider's inertial load,
 * a borne person.
 *
 * The support is the bearing contact the action is entered on
 * (`IHumanEntryState.supports`): the seat or the feet, not a gripping hand, the
 * first one on a prop or a person, the ground when every one is on the ground.
 * The velocity and the acceleration are the central differences of the
 * support's origin at the engine's plan-time step
 * (`AutoMovieEngineMotionTrajectory.integrateMotionTrajectoryStep()`). A performer's region is read only at and
 * before the second evaluated (contract), so its differences are backward ones
 * over the same step.
 */
export namespace HumanSupportFrame {
  /*
   * The support the action is entered on: the first bearing contact on a prop or
   * a person, else the ground.
   * Parameter context: The action's context.
   * Returns: The support.
   */
  export function entered(
    context: IOfContext,
  ): IAutoMovieMotionHumanContactWindow.ISupport {
    // An overlay rides what its carrier stands on, even where its entry
    // still stood on the ground before the carrier began.
    if (context.carrier?.support !== undefined) return context.carrier.support;
    const bearing: IAutoMovieMotionHumanEntryState.ISupport | undefined =
      context.entry.supports.find(
        (s: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
          s.kind !== "grip" && s.support.kind !== "ground",
      );
    return bearing?.support ?? { kind: "ground" };
  }

  /*
   * What `HumanSupportFrame` reads of an action's context: its entry's supports
   * and its carrier's support.
   */
  export interface IOfContext {
    /*
     * The entry's supports.
     */
    entry: Pick<IAutoMovieMotionHumanEntryState, "supports">;

    /*
     * The carrier an overlay rides, with what it stands on.
     */
    carrier?: Pick<IAutoMovieMotionHumanActionContext.ICarrier, "support">;
  }

  /*
   * What `HumanSupportFrame.at` reads of an action's context: the entry's
   * support, a prop's frame and a performer's posed bones.
   */
  export interface IAtContext extends IOfContext {
    /*
     * A prop's frame over film seconds.
     */
    prop(
      subject: string,
    ): Pick<IAutoMovieMotionHumanPropReader, "frame" | "prepareSite">;

    /*
     * A performer's body and posed bones.
     */
    performer(
      subject: string,
    ): Pick<IAutoMovieMotionHumanPerformerReader, "body" | "prepareBones">;
  }

  /*
   * What `HumanSupportFrame.board` reads of an action's context: the support
   * frames and the action's start.
   */
  export interface IBoardContext extends IAtContext {
    /*
     * Film second of the action's time zero.
     */
    offset: number;
  }

  /*
   * The frame an entry part already bears on. Continuing a plant keeps that
   * frame; a part with no declared contact starts on the ground.
   * Parameter context: The displayed entry's contacts.
   * Parameter part: The contact part being continued.
   * Returns: Its support frame.
   */
  export function contact(
    context: Pick<IAutoMovieMotionHumanActionContext, "entry">,
    part: IAutoMovieMotionHumanContactWindow["part"],
  ): IAutoMovieMotionHumanContactWindow.ISupport {
    return (
      context.entry.supports.find(
        (support: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
          support.part === part,
      )?.support ?? { kind: "ground" }
    );
  }
  /*
   * The floor actually touched by the planted entry feet, read from their
   * displayed sole sockets. A foot on a footrest of the seat sat on is not on a
   * floor; with no foot on one the ground is the default.
   * Parameter body: The body.
   * Parameter entry: The displayed entry.
   * Returns: World metres.
   */
  export function floor(
    body: IAutoMovieMotionHumanBody,
    entry: IAutoMovieMotionHumanEntryState,
  ): number {
    // A foot on a footrest of the seat sat on stands on the seat, not on a
    // floor: a bar stool's rail or a scooter's deck is part of what is sat
    // on, and the seat's height is still measured from the floor under it.
    // Read as a floor, the rail made a bar stool a seat of chair height, and
    // getting up from it stood the body on the rail (measured: the hips
    // 0.34 m above the quiet stance's after getting off).
    const rests: IAutoMovieMotionHumanSeated.ISeat["footrests"] =
      entry.base.kind === "seated" ? entry.base.seat?.footrests : undefined;
    const planted: AutoMovieHumanSide[] = [];
    if (entry.feet.left.planted && rests?.left === undefined)
      planted.push("left");
    if (entry.feet.right.planted && rests?.right === undefined)
      planted.push("right");
    if (planted.length === 0) return 0;
    const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
      entry.pose,
    );
    return Math.min(
      ...planted.flatMap((side: AutoMovieHumanSide): number[] =>
        prepareHumanFootSockets(body, side)(bones).map(
          (socket: IAutoMovieMotionHumanFoot.ISocket): number => socket.point.y,
        ),
      ),
    );
  }
  /*
   * Refuse stepping from the ground onto a moving prop faster than the gait can
   * match: getting on is a step at a matched speed, so a support that moves
   * faster at the action's start than the gait's own speed cannot be boarded. A
   * body already on that prop is not boarding.
   * Parameter context: The action's context.
   * Parameter prop: The prop stepped onto.
   * Parameter speed: The gait's speed, m/s.
   * A `base` refusal on `on` with the speeds and the
   * fix.
   */
  export function board(
    context: IBoardContext,
    prop: string,
    speed: number,
  ): void {
    const current: IAutoMovieMotionHumanContactWindow.ISupport =
      HumanSupportFrame.entered(context);
    if (current.kind === "prop" && current.subject === prop) return;
    const moving: number = AutoMovieEngineVector3.length(
      prepareAt(context, { kind: "prop", subject: prop })(context.offset)
        .velocity,
    );
    if (moving > speed)
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "on",
        value: moving,
        feasible: { kind: "range", minimum: 0, maximum: speed, unit: "m/s" },
        reason: `${prop} moves at ${moving.toFixed(2)} m/s, faster than the gait's ${speed.toFixed(2)} m/s, so it cannot be stepped onto`,
        fix: `slow ${prop} to the gait's speed before boarding it, or board it at a faster pace`,
      });
  }

  /*
   * The support's frame, velocity and acceleration at a film second.
   * Parameter context: The action's context.
   * Parameter named: A support named outright, such as the prop a walk is to step
   * onto; the one the action is entered on when absent.
   * Returns: A reader of the frame at a film second.
   */
  export function prepareAt(
    context: IAtContext,
    named?: IAutoMovieMotionHumanContactWindow.ISupport,
  ): (t: number) => IAutoMovieMotionHumanSupportFrame.IFrame {
    const support: IAutoMovieMotionHumanContactWindow.ISupport =
      named ?? HumanSupportFrame.entered(context);
    if (support.kind === "ground") {
      const frame: IAutoMovieRigidTransform = prepareHumanGroundFrame(support);
      return (): IAutoMovieMotionHumanSupportFrame.IFrame => ({
        support,
        position: { ...frame.position },
        rotation: { ...frame.rotation },
        velocity: { x: 0, y: 0, z: 0 },
        acceleration: { x: 0, y: 0, z: 0 },
      });
    }
    const h: number =
      AutoMovieEngineMotionTrajectory.integrateMotionTrajectoryStep();
    const twice: number = 2 * h;
    const frameAt: (t: number) => IAutoMovieRigidTransform = prepareMovingFrame(
      context,
      support,
    );
    const person: boolean = support.kind === "person";
    // The difference quotients, one over the step, over twice it and over its
    // square.
    const rate: number = 1 / h;
    const centred: number = 1 / twice;
    const squared: number = 1 / (h * h);
    return (t: number): IAutoMovieMotionHumanSupportFrame.IFrame => {
      const frame: IAutoMovieRigidTransform = frameAt(t);

      // A person is read only up to the second evaluated: backward differences.
      const [before, after]: [IAutoMovieVector3, IAutoMovieVector3] = person
        ? [frameAt(t - twice).position, frameAt(t - h).position]
        : [frameAt(t - h).position, frameAt(t + h).position];
      const velocity: IAutoMovieVector3 = person
        ? AutoMovieEngineVector3.scale(
            AutoMovieEngineVector3.subtract(frame.position, after),
            rate,
          )
        : AutoMovieEngineVector3.scale(
            AutoMovieEngineVector3.subtract(after, before),
            centred,
          );
      const acceleration: IAutoMovieVector3 = person
        ? AutoMovieEngineVector3.scale(
            AutoMovieEngineVector3.add(
              AutoMovieEngineVector3.subtract(
                frame.position,
                AutoMovieEngineVector3.scale(after, 2),
              ),
              before,
            ),
            squared,
          )
        : AutoMovieEngineVector3.scale(
            AutoMovieEngineVector3.add(
              AutoMovieEngineVector3.subtract(
                after,
                AutoMovieEngineVector3.scale(frame.position, 2),
              ),
              before,
            ),
            squared,
          );
      return {
        support,
        position: frame.position,
        rotation: AutoMovieEngineQuaternion.normalize(frame.rotation),
        velocity,
        acceleration,
      };
    };
  }

  /*
   * Resolve the bearing frame at a film second without sampling derivatives.
   * Parameter context: The action's context.
   * Returns: A reader of the frame at a film second.
   */
  export function preparePlacement(
    context: IAtContext,
  ): (t: number) => IAutoMovieRigidTransform {
    const support: IAutoMovieMotionHumanContactWindow.ISupport =
      entered(context);
    if (support.kind === "ground") {
      const frame: IAutoMovieRigidTransform = prepareHumanGroundFrame(support);
      return (): IAutoMovieRigidTransform => ({
        position: { ...frame.position },
        rotation: { ...frame.rotation },
      });
    }
    const frameAt: (t: number) => IAutoMovieRigidTransform = prepareMovingFrame(
      context,
      support,
    );
    return (t: number): IAutoMovieRigidTransform => {
      const frame: IAutoMovieRigidTransform = frameAt(t);
      return {
        position: frame.position,
        rotation: AutoMovieEngineQuaternion.normalize(frame.rotation),
      };
    };
  }
}

/* Place a prop or person support at its film second. */
function prepareMovingFrame(
  context: HumanSupportFrame.IAtContext,
  support:
    | IAutoMovieMotionHumanContactWindowPropSupport
    | IAutoMovieMotionHumanContactWindowPersonSupport,
): (t: number) => IAutoMovieRigidTransform {
  if (support.kind === "prop") {
    const reader: ReturnType<HumanSupportFrame.IAtContext["prop"]> =
      context.prop(support.subject);
    const point: string | undefined = support.point;
    const siteAt: ((t: number) => IAutoMovieRigidTransform) | undefined =
      point === undefined ? undefined : reader.prepareSite?.(point);
    return (t: number): IAutoMovieRigidTransform => siteAt?.(t) ?? reader.frame(t);
  }
  const other: ReturnType<HumanSupportFrame.IAtContext["performer"]> =
    context.performer(support.subject);
  const destination: ReturnType<typeof personContactSupport> =
    personContactSupport(support);
  const bone: AutoMovieHumanoidBone =
    destination.type === "bone"
      ? destination.bone
      : other.body.surfaces.regions[destination.region].bone;
  const index: number = AutoMovieEngineBoneIndex[bone];
  const bones: (t: number) => IAutoMovieResolvedBones = other.prepareBones();
  return (t: number): IAutoMovieRigidTransform => {
    const posed: IAutoMovieResolvedBone = bones(t)[index]!;
    return AutoMovieEngineRigidTransform.bone(posed);
  };
}
