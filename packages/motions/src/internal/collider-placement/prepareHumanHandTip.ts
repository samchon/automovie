import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  AutoMovieHumanoidSocket,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanHandShape } from "../hand-kinematics/presets/HumanHandShape";
import type { HumanSideLabel } from "../hand-kinematics/HumanSideLabel";
import type {
  IHumanColliderPlacementPlaced,
} from "../../internal/collider-placement/IHumanColliderPlacementPlaced";
import { prepareHumanColliderPlacement } from "../../internal/collider-placement/prepareHumanColliderPlacement";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";

/*
 * A digit's tip or pad frame from the wrist under a hand shape with its
 * fingers curled by a further flexion, in the hand's rest frame, by forward
 * kinematics of that hand alone: the frame a touch lays on its region when
 * its kind curls the fingers (`AutoMovieMotionHumanTouchForm`), as the hand
 * is displayed. A scratch's 30 degrees draw the index tip 76 mm back from
 * where it lies flat and turn its pad 90 degrees.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter form: The hand shape.
 * Parameter surface: The digit surface; the index fingertip when omitted.
 * Returns: The reader of the frame, its point measured from the wrist joint, at
 * the extra flexion of the fingers over the shape, degrees; the thumb keeps its
 * own.
 */
export function prepareHumanHandTip(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  form: IAutoMovieMotionHumanHand.Shape,
  surface: IAutoMovieMotionHumanHand.DigitSurface = "indexTip",
): (curl: number) => IAutoMovieMotionHumanHand.IFrame {
  const thumbs: Partial<
    Record<AutoMovieHumanoidBone, readonly [number, number, number]>
  > = HumanHandShape(side, form);
  const shaped: readonly IShaped[] = Object.entries(thumbs).map(
    ([bone, a]): IShaped => ({
      bone: bone as AutoMovieHumanoidBone,
      flexion: a![0],
      abduction: a![1],
      twist: a![2],
      curls: !bone.includes("Thumb"),
    }),
  );
  const skeleton: string = body.skeleton.id;
  const Side: HumanSideLabel = side === "left" ? "Left" : "Right";
  const region: IAutoMovieHumanoidSurfaces.IFrame =
    body.surfaces.regions[`${surface}${Side}` as AutoMovieHumanoidRegion];
  const { normal: forward }: IAutoMovieHumanoidSurfaces.IFrame =
    body.surfaces.sockets[`palm${Side}` as AutoMovieHumanoidSocket];
  const rides: number = AutoMovieEngineBoneIndex[region.bone];
  const wrist: number =
    side === "left"
      ? AutoMovieEngineBoneIndex.leftHand
      : AutoMovieEngineBoneIndex.rightHand;
  const place: ReturnType<
    typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
  > =
    AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
      region,
    );
  const padOf: ReturnType<typeof preparePadOf> | undefined = surface.endsWith(
    "Pad",
  )
    ? preparePadOf(body, region.bone)
    : undefined;
  const posing: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  return (curl: number): IAutoMovieMotionHumanHand.IFrame => {
    const bones: IAutoMovieResolvedBones = posing({
      skeleton,
      root: null,
      joints: shaped.map(
        ({ bone, flexion, abduction, twist, curls }: IShaped) => ({
          bone,
          flexion: flexion + (curls ? curl : 0),
          abduction,
          twist,
        }),
      ),
    });
    const placed: ReturnType<typeof place> = place(bones[rides]!);
  // A pad is where its digit bears on a surface it lies on: the point of
  // the digit's own collider farthest along the pad's outward normal, the
  // point a support facing the pad meets, read from the posed digit as the
  // colliders place it (`HumanColliders`), so the pad a goal lays on a
  // surface and the collider the floor and contact audits read are one
  // geometry. The surface table's point lies on the modelled skin, which a
  // digit's collider does not follow.
    const point: IAutoMovieVector3 =
    padOf === undefined ? placed.point : padOf(bones, placed);
    const hand: IAutoMovieResolvedBone = bones[wrist]!;
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      hand.worldRotation,
    );
    return {
      point: AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.subtract(point, hand.worldPosition),
      ),
      normal: AutoMovieEngineQuaternion.rotateVector(inverse, placed.normal),
      forward,
    };
  };
}

/*
 * A shape's joint, clinical degrees, and whether a curl flexes it.
 */
interface IShaped {
  bone: AutoMovieHumanoidBone;
  flexion: number;
  abduction: number;
  twist: number;
  curls: boolean;
}

/*
 * A digit pad's point: the support of the digit's collider along the pad's
 * outward normal (`physicalShapeSurfaceAnchor`), the shape that reaches
 * farthest along it where the bone carries more than one; the surface table's
 * point where the bone carries no collider.
 * Parameter body: The body.
 * Parameter bone: The digit bone the pad rides.
 * Returns: The reader of the pad's point, world metres, at the posed hand's
 * bones and the pad's surface frame on the posed bone, world metres.
 */
function preparePadOf(
  body: IAutoMovieMotionHumanBody,
  bone: AutoMovieHumanoidBone,
): (
  bones: IAutoMovieResolvedBones,
  placed: Pick<IAutoMovieHumanoidSurfaces.IPlaceResult, "point" | "normal">,
) => IAutoMovieVector3 {
  const rides: number = AutoMovieEngineBoneIndex[bone];
  const place: (
    bones: IAutoMovieResolvedBones,
  ) => IHumanColliderPlacementPlaced[] = prepareHumanColliderPlacement(body);
  // The support readers of the shapes of the bone's segments, in their order.
  const anchors: readonly ReturnType<
    typeof AutoMovieEnginePhysics.preparePhysicalShapeSurfaceAnchor
  >[] = body.colliders.segments.flatMap(
    (segment): ReturnType<
      typeof AutoMovieEnginePhysics.preparePhysicalShapeSurfaceAnchor
    >[] =>
      segment.bone !== bone
        ? []
        : segment.shapes.map((shape) =>
            AutoMovieEnginePhysics.preparePhysicalShapeSurfaceAnchor(shape),
          ),
  );
  return (
    bones: IAutoMovieResolvedBones,
    placed: Pick<IAutoMovieHumanoidSurfaces.IPlaceResult, "point" | "normal">,
  ): IAutoMovieVector3 => {
    let best: IAutoMovieVector3 = placed.point;
    let reach: number = -Infinity;
    const only: (IAutoMovieResolvedBone | undefined)[] = [];
    only[rides] = bones[rides];
    let next: number = 0;
    for (const collider of place(only)) {
      if (collider.bone !== bone) continue;
      const outward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(collider.pose.rotation),
        placed.normal,
      );
      for (let i: number = 0; i < collider.shapes.length; ++i) {
        const anchor: IAutoMovieVector3 = anchors[next++]!(
          collider.pose,
          outward,
        ).point;
        const along: number = AutoMovieEngineVector3.dot(anchor, placed.normal);
        if (along > reach) {
          reach = along;
          best = anchor;
        }
      }
    }
    return best;
  };
}
