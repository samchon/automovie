import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { humanFootOffset } from "../../posture/internal/humanFootOffset";
import { humanFramePoint } from "../../posture/internal/humanFramePoint";
import { humanFrameTurn } from "../../posture/internal/humanFrameTurn";
import { STAND_TOE_OUT } from "./STAND_TOE_OUT";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";

/*
 * Write the standing law's planted leg goals, either directly for one query or
 * with its fixed-yaw foot metadata supplied by prepareStandingLegs.
 * Parameter body: The unchanged body.
 * Parameter root: Current rig origin, world metres.
 * Parameter yaw: Current standing heading, degrees about +Y.
 * Parameter feet: Current ankle targets, world metres.
 * Parameter toeOut: The standing law's outward progression angle, degrees.
 * Parameter fixed: Optional metadata from the same body/yaw/toeOut preparation.
 * Returns: Fresh knee goals, foot rotations and contact vectors.
 */
export function standingLegs(
  body: IAutoMovieMotionHumanBody,
  root: IAutoMovieVector3,
  yaw: number,
  feet: Record<AutoMovieHumanSide, IAutoMovieVector3>,
  toeOut: number = STAND_TOE_OUT,
  fixed?: Readonly<Record<AutoMovieHumanSide, IFixedEntryItem>>,
): IAutoMovieMotionHumanPosture["limbs"] {
  const limbs: IAutoMovieMotionHumanPosture["limbs"] = {};
  for (const side of ["left", "right"] as const) {
    const prepared: NonNullable<typeof fixed>["left"] | undefined =
      fixed?.[side];
    const heading: number =
      prepared?.yaw ?? yaw + (side === "left" ? toeOut : -toeOut);
    limbs[`${side}Leg`] = {
      point: feet[side],
      bend:
        prepared === undefined
          ? humanFramePoint(
              {
                origin: humanFramePoint(
                  { origin: root, yaw },
                  body.rest[AutoMovieEngineBoneIndex[`${side}LowerLeg`]]!,
                ),
                yaw: heading,
              },
              { x: 0, y: 0, z: 1 },
            )
          : prepared.knee(root),
      rotation:
        prepared === undefined
          ? humanFrameTurn(heading)
          : { ...prepared.rotation },
      planted: true,
      contact:
        prepared === undefined
          ? humanFootOffset(body, side, "mtp")
          : { ...prepared.contact },
    };
  }
  return limbs;
}

interface IFixedEntryItem {
  /*
   * The fixed toe-out heading in degrees.
   */
  yaw: number;

  /*
   * The heading quaternion prepared from the same yaw and toe-out.
   */
  rotation: IAutoMovieQuaternion;

  /*
   * The unchanged body's local metatarsophalangeal offset, metres.
   */
  contact: IAutoMovieVector3;

  /*
   * Original nested knee-frame transforms with only the root varying.
   */
  knee: (root: IAutoMovieVector3) => IAutoMovieVector3;
}
