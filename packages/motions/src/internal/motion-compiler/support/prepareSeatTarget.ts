import { AutoMovieCoreBoneIndex, AutoMovieCoreRigidTransform } from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanSeated,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import { readHumanPropBinding } from "../../human-performance-reading/readHumanPropBinding";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { seatAffordance } from "../../material-contact/geometry/prepare-seated-material/seatAffordance";
import { IDENTITY } from "../../reference-frames/IDENTITY";
import { humanFrameHeading } from "../../reference-frames/humanFrameHeading";
import { prepareExternalHumanFrame } from "../../reference-frames/prepareExternalHumanFrame";

/**
 * State the frame a described seat bears the seat bones on.
 *
 * The frame faces the way the sitter does and follows the seat's carrier. With a
 * level thigh the seat bones lie the thigh's length behind the knee, so they
 * rest as far behind the front edge, less the clearance left between the edge
 * and the back of the knee, and never past the back of the seat. A seated body
 * bears on whichever is lower, the seat bones or the backs of the thighs, so the
 * frame rises by how far the thighs hang below the seat bones.
 *
 * @param context The performer and the props.
 * @param axis The contact's axis in a finding.
 * @param seat The described seat.
 * @param point The seat bones' bearing point in the rest frame of the hips.
 */
export function prepareSeatTarget(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  seat: IAutoMovieMotionHumanSeated.ISeat,
  point: IAutoMovieVector3,
): IAutoMovieResult<IAutoMovieMotionFrameTarget, IAutoMovieMotionError, null> {
  const surface: ReturnType<typeof readSurface> = readSurface();
  if (!surface.success) return surface;
  const { body }: IAutoMovieMotionHumanActionContext = context;
  const hip: IAutoMovieVector3 =
    body.rest[AutoMovieCoreBoneIndex.leftUpperLeg]!;
  const hips: IAutoMovieVector3 = body.rest[AutoMovieCoreBoneIndex.hips]!;
  const { depth }: ISeatSurface = surface.value;
  const back: number = Math.min(
    body.measure.thigh - KNEE_CLEAR + hip.z - (hips.z + point.z),
    depth === undefined ? Infinity : depth - DEPTH_CLEAR,
  );
  const lift: number = Math.max(
    0,
    hips.y + point.y - (hip.y - body.measure.thighRadius),
  );
  return {
    ...surface,
    value: {
      type: "offset",
      of: surface.value.target,
      transform: {
        position: { x: 0, y: lift, z: -back },
        rotation: IDENTITY,
      },
    },
  };

  /** The middle of the front edge, facing as the sitter does, and the depth behind it. */
  function readSurface(): IAutoMovieResult<
    ISeatSurface,
    IAutoMovieMotionError,
    null
  > {
    const { at, carrier, depth }: IAutoMovieMotionHumanSeated.ISeat = seat;
    if (carrier === undefined)
      return at === undefined
        ? refuse(
            `${axis}.seat.at`,
            undefined,
            "a seat in the world needs its front edge",
            "give the seat's place, or name the prop that carries it",
          )
        : {
            success: true,
            value: {
              target: { type: "world", transform: placed(at, seat.yaw ?? 0) },
              ...(depth === undefined ? {} : { depth }),
            },
          };
    const bound: ReturnType<typeof readHumanPropBinding> =
      readHumanPropBinding(context, carrier);
    if (!bound.success) return bound;
    const reader: IAutoMovieMotionHumanPropReader = bound.value;
    const named: ReturnType<typeof seatAffordance> =
      seat.point === undefined
        ? seatAffordance(reader, context.offset)
        : { success: true, value: seat.point };
    if (!named.success) return named;
    const affordance: IAutoMovieAffordance | undefined = (
      reader.prop.affordances ?? []
    ).find((entry: IAutoMovieAffordance): boolean => entry.id === named.value);
    const behind: number | undefined = depth ?? affordance?.depth;
    const site: IAutoMovieMotionFrameTarget =
      named.value === undefined
        ? { type: "root", entity: carrier }
        : { type: "site", entity: carrier, site: named.value };
    if (at === undefined)
      return named.value === undefined
        ? refuse(
            `${axis}.seat.point`,
            undefined,
            `the carrier "${carrier}" declares no seat`,
            "give the seat's place, or name a prop with a seat",
          )
        : {
            success: true,
            value: {
              target: site,
              ...(behind === undefined ? {} : { depth: behind }),
            },
          };
    // A seat placed in the world keeps its place on the carrier as entered.
    const entered: ReturnType<
      ReturnType<typeof prepareExternalHumanFrame>["at"]
    > = prepareExternalHumanFrame(context, site).at(0);
    if (!entered.success) return entered;
    return {
      success: true,
      value: {
        target: {
          type: "offset",
          of: site,
          transform: AutoMovieCoreRigidTransform.prepareRelative(
            entered.value,
          )(placed(at, seat.yaw ?? humanFrameHeading(entered.value.rotation))),
        },
        ...(behind === undefined ? {} : { depth: behind }),
      },
    };
  }

  function placed(
    position: IAutoMovieVector3,
    yaw: number,
  ): IAutoMovieRigidTransform {
    return {
      position,
      rotation: humanPostureHeading({
        yaw,
        pitch: seat.pitch ?? 0,
        roll: seat.roll ?? 0,
      }),
    };
  }

  function refuse(
    path: string,
    value: unknown,
    reason: string,
    fix: string,
  ): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> {
    return refuseHumanMotion(
      {
        kind: "parameter",
        axis: path,
        value,
        performer: context.subject,
        reason,
        fix,
      },
      context.offset,
    );
  }
}

/** A sitting surface's front edge and its depth behind it. */
interface ISeatSurface {
  /** The middle of the front edge. */
  target: IAutoMovieMotionFrameTarget;

  /** Metres back from the edge; deep enough for any thigh when absent. */
  depth?: number;
}

/**
 * Metres from the front edge to the back of the knee, provisional: seating
 * standards keep a seat shorter than the buttock-to-popliteal length.
 */
const KNEE_CLEAR: number = 0.05;

/** Metres the seat bones keep from the back of a shallow seat, provisional. */
const DEPTH_CLEAR: number = 0.02;
