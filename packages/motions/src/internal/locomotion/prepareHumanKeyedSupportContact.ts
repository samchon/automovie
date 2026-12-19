import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanEffectorFoot,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { humanBearingPlane } from "../collider-placement/humanBearingPlane";
import { readHumanPropBinding } from "../human-performance-reading/readHumanPropBinding";
import type { SupportTarget } from "../motion-compiler/support/SupportTarget";
import { isSupportStill } from "../motion-compiler/support/isSupportStill";
import { prepareEnteredSupportTarget } from "../motion-compiler/support/prepareEnteredSupportTarget";
import { prepareOwnSupportFrame } from "../motion-compiler/support/prepareOwnSupportFrame";
import { prepareSeatTarget } from "../motion-compiler/support/prepareSeatTarget";
import { readEnteredSupport } from "../motion-compiler/support/readEnteredSupport";
import { readSupportOwner } from "../motion-compiler/support/readSupportOwner";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import type { IHumanFrameReader } from "../reference-frames/IHumanFrameReader";
import { IDENTITY } from "../reference-frames/IDENTITY";
import { ZERO } from "../reference-frames/ZERO";
import { declareHumanTargetFrame } from "../reference-frames/declareHumanTargetFrame";
import { prepareExternalHumanFrame } from "../reference-frames/prepareExternalHumanFrame";
import type { IHumanKeyedSupportContact } from "./IHumanKeyedSupportContact";
import type { IPrepareHumanKeyedSupportContactSurface as ISurface } from "./IPrepareHumanKeyedSupportContactSurface";
import { prepareHumanKeyedSupportContactParameter as parameter } from "./prepareHumanKeyedSupportContactParameter";
import { prepareHumanKeyedSupportContactSurface as surface } from "./prepareHumanKeyedSupportContactSurface";

/**
 * Bind an authored contact to the body's canonical region or sole socket.
 *
 * A part borne from the start without a target stays where it was entered. One
 * that lands later without a target meets the ground where the posture of that
 * instant brings it, and one that names `strideFor` slides along the entered
 * heading until the posture of that instant is met; both leave with the place
 * unsettled for the fit of that instant.
 */
export function prepareHumanKeyedSupportContact<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  phases: Pick<IAutoMovieMotionHumanBase.ISupport<Instant>["phases"], "time" | "end">,
  contact: IAutoMovieMotionHumanBase.ISupportContact<Instant>,
  index: number,
  planes: Map<IAutoMovieHumanoidSurfaces.IFrame, IAutoMovieHumanoidSurfaces.IFrame> = new Map(),
): IAutoMovieResult<IHumanKeyedSupportContact, IAutoMovieMotionError, null> {
  const start: number = contact.start === undefined
    ? 0
    : phases.time(contact.start);
  const end: number = contact.end === undefined
    ? phases.end
    : phases.time(contact.end);
  const lift: number = contact.lift ?? 0.05;
  const axis: string = `contacts[${index}]`;
  // A support window may be empty: an instant touch (genuflect's knee contact
  // with hold 0), a part that leaves as the action starts, or one that lands
  // as it ends still states the place its swing departs from or arrives at
  // (`IAutoMovieMotionHumanBase.ISupportContact` only requires start and end
  // inside the action, as `prepareHumanKeyedSelfSupport` orders them; an empty
  // window publishes no bearing time through `splitSupportWindow`).
  if (start < 0 || end < start || end > phases.end)
    return parameter(context, `${axis}.end`, end, "the support window must open before it closes inside the action", "give increasing instants inside the action");
  if (lift < 0)
    return parameter(context, `${axis}.lift`, lift, "a swing lift must be nonnegative", "give a nonnegative clearance in metres", start);
  if (contact.friction !== undefined && contact.friction < 0)
    return parameter(context, `${axis}.friction`, contact.friction, "the friction coefficient must be nonnegative", "give a nonnegative coefficient", start);
  const load: ReturnType<typeof readLoad> = readLoad();
  if (load?.success === false) return load;
  const effector: IAutoMovieMotionHumanBase.ISupportEffector = contact.effector;
  const point: IAutoMovieMotionHumanEffectorFoot["point"] =
    effector.type === "foot" ? effector.point : undefined;
  if (point === "instep")
    return parameter(context, `${axis}.effector.point`, point, "a support bears on the sole, ball, heel or toe, not the instep", "name a sole, ball, heel or toe point", start);
  const shape: ReturnType<typeof surface> = surface(
    context,
    effector,
    axis,
    start,
  );
  if (!shape.success) return shape;
  const shaped: ISurface = shape.value;
  const wholeFoot: boolean = effector.type === "foot" &&
    (point === undefined || point === "sole");
  const socket: IAutoMovieMotionHumanPreparedContact["socket"] =
    effector.type !== "foot"
      ? undefined
      : point === undefined || point === "sole"
        ? { type: "point", point: shaped.frame.point }
        : point;
  if (contact.kind === "grip" && effector.type !== "hand")
    return parameter(context, `${axis}.kind`, contact.kind, "only a hand can take a gripping support", "bear the body part or name the hand that grips", start);
  const pivot: boolean = contact.kind === "pivot";
  const stated: ReturnType<typeof readTarget> = readTarget();
  if (!stated.success) return withContactWarnings(stated, shape);
  const decided: number | undefined = contact.strideFor === undefined
    ? stated.value === undefined
      ? start
      : undefined
    : phases.time(contact.strideFor);
  if (decided !== undefined && (decided < start || decided > end))
    return parameter(context, `${axis}.strideFor`, decided, "the posture that places a part must be borne on it", "name an instant while the part bears", start);
  if (stated.value === undefined) {
    if (contact.kind === "grip")
      return parameter(context, `${axis}.target`, undefined, "a hand closes on something that is placed", "give the grip's target", start);
    const ground: IAutoMovieRigidTransform = { position: ZERO, rotation: IDENTITY };
    return done({ kind: "ground" }, bearing({ kind: "ground" }, true), {
      fixed: ground,
      at: () => ({ success: true, value: ground }),
      unplaced: { decided: decided!, free: ["x", "z"] },
    });
  }
  const { target, support }: IBorne = stated.value;
  const read: IHumanFrameReader = prepareExternalHumanFrame(
    context,
    target as Parameters<typeof prepareExternalHumanFrame>[1],
  );
  const bound: ReturnType<typeof readHumanPropBinding> | undefined =
    support.kind === "prop"
      ? readHumanPropBinding(context, support.subject, start)
      : undefined;
  if (bound?.success === false) return withContactWarnings(bound, shape);
  const fixed: boolean = isSupportStill(context, target);
  if (pivot && (!fixed || (point !== "ball" && point !== "heel")))
    return parameter(context, `${axis}.kind`, contact.kind, "a pivot needs a fixed heel or ball contact", "address the heel or ball on stationary support", start);
  const own: ReturnType<typeof prepareOwnSupportFrame> = prepareOwnSupportFrame(
    context,
    target,
    support,
  );
  function at(t: number): ReturnType<IHumanFrameReader["at"]> {
    const frame: ReturnType<IHumanFrameReader["at"]> = read.at(t);
    return frame.success && own !== undefined
      ? { ...frame, value: own(frame.value) }
      : frame;
  }
  // A target that stands still never moves: its frame is read once, here.
  const still: ReturnType<typeof at> | undefined = fixed
    ? at(start)
    : undefined;
  if (still?.success === false) return withContactWarnings(still, shape, bound);
  const groundLevel: boolean =
    target.type === "surface" ||
    (still?.value !== undefined &&
      Math.abs(still.value.position.y) <= AutoMovieCoreFilmTolerance.SITE);
  return withContactWarnings(
    done(support, bearing(support, groundLevel), {
      fixed: still?.value,
      at: (t: number): ReturnType<typeof at> =>
        still === undefined ? at(t) : { success: true, value: still.value },
      ...(decided === undefined ? {} : { unplaced: { decided, free: ["z"] } }),
      ...(contact.target !== undefined && "seat" in contact.target
        ? { seat: true as const }
        : {}),
    }),
    shape,
    stated,
    bound,
    still,
  );

  function done(
    support: IAutoMovieMotionHumanPreparedContact["support"],
    frame: IAutoMovieHumanoidSurfaces.IFrame,
    placed: Pick<IHumanKeyedSupportContact, "fixed" | "at" | "unplaced" | "seat">,
  ): IAutoMovieResult.ISuccess<IHumanKeyedSupportContact, IAutoMovieMotionError> {
    return {
      success: true,
      value: {
        index,
        start,
        end,
        lift,
        friction: contact.friction,
        wholeFoot,
        ...(effector.type === "hand" && effector.surface === "grip" ? { gripSocket: true } : {}),
        ...(load?.success === true ? { load: load.value } : {}),
        ...placed,
        frame,
        window: {
          part: shaped.part,
          kind: pivot ? "pivot" : contact.kind === "grip"
            ? "grip"
            : shaped.part === "seat"
              ? "seat"
              : effector.type === "foot"
                ? "plant"
                : "bear",
          start: start / phases.end,
          end: end / phases.end,
          // What bears the body stays where it is: a hand that grips a rail or
          // a wheel for support never takes it along.
          support: support.kind === "prop" ? { ...support, carries: false } : support,
          ...(shaped.region === undefined ? {} : { region: shaped.region }),
          ...(socket === undefined ? {} : { socket }),
        },
      },
    };
  }

  /**
   * Only a bearing surface holds the rigid exterior against a plane. A grip or a
   * named point retains its exact anatomical datum. Share the frame across
   * windows so swing planning recognises the same effector.
   */
  function bearing(
    support: IAutoMovieMotionHumanPreparedContact["support"],
    level: boolean,
  ): IAutoMovieHumanoidSurfaces.IFrame {
    const { frame }: ISurface = shaped;
    if (
      !level ||
      contact.kind === "grip" ||
      shaped.region === undefined ||
      support.kind !== "ground"
    )
      return frame;
    const plane: IAutoMovieHumanoidSurfaces.IFrame =
      planes.get(frame) ?? humanBearingPlane(context.body, frame);
    planes.set(frame, plane);
    return plane;
  }

  /** Name the frame the part bears on; `undefined` where it lands on the ground. */
  function readTarget(): IAutoMovieResult<IBorne | undefined, IAutoMovieMotionError, null> {
    const { target }: typeof contact = contact;
    if (target === undefined) {
      if (start > 0) return { success: true, value: undefined };
      const support: IAutoMovieMotionHumanPreparedContact["support"] =
        readEnteredSupport(context, shaped.part, shaped.region)?.support ??
        { kind: "ground" };
      const entered: ReturnType<typeof prepareEnteredSupportTarget> =
        prepareEnteredSupportTarget(context, bearing(support, true), support);
      return entered.success
        ? { ...entered, value: { target: entered.value, support } }
        : entered;
    }
    if ("kind" in target) return named(declareHumanTargetFrame(target));
    if (target.type === "seat") {
      const seat: ReturnType<typeof prepareSeatTarget> = prepareSeatTarget(
        context,
        `${axis}.target`,
        target.seat,
        shaped.frame.point,
      );
      return seat.success
        ? { ...seat, value: { target: seat.value, support: readSupportOwner(context, seat.value) } }
        : seat;
    }
    return named(target);
  }

  function named(
    target: SupportTarget,
  ): IAutoMovieResult.ISuccess<IBorne, IAutoMovieMotionError> {
    return {
      success: true,
      value: { target, support: readSupportOwner(context, target) },
    };
  }

  function readLoad():
    | IAutoMovieResult<NonNullable<IHumanKeyedSupportContact["load"]>, IAutoMovieMotionError, null>
    | undefined {
    const { load }: typeof contact = contact;
    if (load === undefined) return undefined;
    if (!(load.share > 0 && load.share < 1))
      return parameter(context, `${axis}.load.share`, load.share, "a support takes a part of the body's weight", "give a share between 0 and 1, or leave the weight to the supports", start);
    const on: number = load.start === undefined ? start : phases.time(load.start);
    const off: number = load.end === undefined ? end : phases.time(load.end);
    if (on < start || off <= on || off > end)
      return parameter(context, `${axis}.load`, [on, off], "a part carries weight only while it bears", "give increasing instants inside the support's window", start);
    return { success: true, value: { share: load.share, start: on, end: off } };
  }
}

/** A bearing frame and what it belongs to. */
interface IBorne {
  /** The frame the part bears on. */
  target: SupportTarget;

  /** What bears the part. */
  support: IAutoMovieMotionHumanPreparedContact["support"];
}
