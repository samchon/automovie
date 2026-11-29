import { AutoMovieEngineTransform, AutoMovieEngineKinematics } from "@automovie/engine";
import type { AutoMovieHumanSide, AutoMovieHumanoidBone, AutoMovieHumanoidRegion, IAutoMovieHumanoidSurfaces, IAutoMovieMotionHumanBody, IAutoMovieMotionHumanColliders, IAutoMovieMotionHumanPosture, IAutoMovieMotionHumanTrunk, IAutoMovieMotionHumanTurnHumanPosture, IAutoMovieResolvedBone, IAutoMovieVector3 } from "@automovie/interface";

import { HumanTrunkPose } from "../../compose/internal/HumanTrunkPose";
import { HumanColliders } from "../../posture/internal/HumanColliders";
import { poseBones } from "../../posture/internal/poseBones";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { authoredHumanTrunkPose } from "../../posture/internal/authoredHumanTrunkPose";
import { turnHumanPosture } from "../../posture/internal/turnHumanPosture";

/*
 * The trunk and head of a posture placed in the world without solving its
 * limbs: forward kinematics of the root and the directly set joints only.
 *
 * The pelvis, spine, chest, neck, head, eyes, shoulder girdles and the regions
 * they carry (the face, the chest, the back, the hips' pockets) depend only on
 * the root and the joints a posture sets, never on its limb goals, because
 * inverse kinematics moves the limbs alone. So a gaze, a self-touch or a hand
 * rest can read where the face or the hip is from the posture directly, at the
 * cost of one forward-kinematics pass and none of the limb fits. Other limb
 * frames stand at authored or clinical-zero angles, rather than fitted goals. A
 * limb root's position (a shoulder joint) is valid when every ancestor is
 * goal-independent; its own articulation remains raw.
 */
export namespace HumanTrunk {
  /*
   * World bones of a posture's trunk and head.
   * Parameter body: The body with topology indexed from its same, unchanged
   * skeleton.
   * Parameter posture: The posture; its limb goals are ignored.
   * Parameter joints: Joints to use instead of the posture's; the posture's when
   * absent.
   * Parameter resolution: Optional exact reader or lazy supplier borrowed only by
   * this synchronous evaluation.
   * Parameter requested: Bones whose transforms the caller reads; all bones when
   * absent. Every authored joint is still admitted.
   * Returns: Resolved bones, restricted to requested names when supplied;
   * trunk/head/eye/girdle frames are valid and limb goals remain ignored.
   */
  export function resolve(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    joints: IAutoMovieMotionHumanPosture["joints"] = posture.joints,
    resolution?: Parameters<typeof prepareHumanPoseResolution>[0],
    requested?: ReadonlySet<AutoMovieHumanoidBone>,
  ): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> {
    return poseBones(
      body,
      authoredHumanTrunkPose(body, posture, joints),
      prepareHumanPoseResolution.read(resolution),
      requested,
    );
  }

  /*
   * Prepare fixed raw trunk-bone demand for changing authored postures.
   * Parameter body: The unchanged canonical body.
   * Parameter requested: Actual names to snapshot; inspect goal-independent frames
   * or origins such as shoulder joint positions, rather than fitted limb
   * articulation.
   * Returns: Fresh demanded frames per actual posture, optionally borrowing
   * that synchronous query's exact FK workspace and admitting an explicit
   * current joint override as resolve does.
   */
  export function prepareResolve(
    body: IAutoMovieMotionHumanBody,
    requested: ReadonlySet<AutoMovieHumanoidBone>,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    resolution?: Parameters<typeof prepareHumanPoseResolution>[0],
    joints?: IAutoMovieMotionHumanPosture["joints"],
  ) => Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> {
    const read: ReturnType<typeof poseBones.prepareTuples> =
      poseBones.prepareTuples(body, requested);
    return (
      posture: IAutoMovieMotionHumanPosture,
      resolution?: Parameters<typeof prepareHumanPoseResolution>[0],
      joints: IAutoMovieMotionHumanPosture["joints"] = posture.joints,
    ): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> => {
      const staged: ReturnType<typeof read> = read(joints);
      const turned: IAutoMovieMotionHumanTurnHumanPosture.ITurned =
        turnHumanPosture({ ...posture, limbs: {} });
      return staged(
        {
          skeleton: body.skeleton.id,
          root: AutoMovieEngineTransform.of(turned.position, turned.rotation),
        },
        prepareHumanPoseResolution.read(resolution),
      );
    };
  }

  /*
   * The lumbopelvic rhythm's shares and the hip room now live in the trunk's
   * one solver (`HumanTrunkPose`); these names forward to it until their
   * readers move to the public `AutoMovieMotionHumanTrunk`.
   */
  export const RHYTHM: typeof HumanTrunkPose.RHYTHM = HumanTrunkPose.RHYTHM;
  export const HIP_MARGIN: number = HumanTrunkPose.HIP_MARGIN;
  export const HIP_FLEXION: number = HumanTrunkPose.HIP_FLEXION;

  /*
   * `HumanTrunkPose.incline`.
   */
  export function incline(
    joints: IAutoMovieMotionHumanPosture["joints"],
    inclination: number,
    pelvisLimit: number = Infinity,
  ): IAutoMovieMotionHumanTrunk.IInclineResult {
    return HumanTrunkPose.incline(joints, inclination, pelvisLimit);
  }

  /*
   * `HumanTrunkPose.pelvisPitch`.
   */
  export function pelvisPitch(
    inclination: number,
    pelvisLimit: number = Infinity,
  ): number {
    return HumanTrunkPose.pelvisPitch(inclination, pelvisLimit);
  }

  /*
   * `HumanTrunkPose.pelvisLimit`.
   */
  export function pelvisLimit(
    body: Parameters<typeof HumanTrunkPose.pelvisLimit>[0],
    root: IAutoMovieVector3,
    yaw: number,
    ankles: Record<AutoMovieHumanSide, IAutoMovieVector3>,
  ): number {
    return HumanTrunkPose.pelvisLimit(body, root, yaw, ankles);
  }

  /*
   * A trunk or head region's world point and outward normal on a posture.
   * Parameter body: The body.
   * Parameter posture: The posture.
   * Parameter region: A region riding the trunk, the head or the hips (not a limb
   * below the hip or shoulder).
   * Parameter resolution: Optional exact reader or supplier borrowed from this
   * synchronous parent evaluation.
   * Returns: The point (metres) and the unit normal.
   */
  export function region(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    region: AutoMovieHumanoidRegion,
    resolution?: Parameters<typeof prepareHumanPoseResolution>[0],
  ): IAutoMovieMotionHumanTrunk.IRegionResult {
    const frame: IAutoMovieHumanoidSurfaces.IFrame =
      body.surfaces.regions[region];
    return surfaceOf(
      frame,
      resolve(body, posture, undefined, resolution, new Set([frame.bone])).get(
        frame.bone,
      )!,
    );
  }

  /*
   * Prepare one fixed anatomical region for changing authored postures.
   * Parameter body: The unchanged body owning the region and canonical rig.
   * Parameter region: The fixed trunk/head/hip region; limb goals remain ignored.
   * Returns: Its actual world point and normal reader, optionally borrowing the
   * current operation's exact FK workspace.
   */
  export function prepareRegion(
    body: IAutoMovieMotionHumanBody,
    region: AutoMovieHumanoidRegion,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    resolution?: Parameters<typeof prepareHumanPoseResolution>[0],
  ) => HumanTrunk.ISurface {
    const frame: IAutoMovieHumanoidSurfaces.IFrame =
      body.surfaces.regions[region];
    const read: ReturnType<typeof prepareResolve> = prepareResolve(
      body,
      new Set([frame.bone]),
    );
    return (
      posture: IAutoMovieMotionHumanPosture,
      resolution?: Parameters<typeof prepareHumanPoseResolution>[0],
    ): HumanTrunk.ISurface => {
      return surfaceOf(frame, read(posture, resolution).get(frame.bone)!);
    };
  }

  /*
   * Prepare one fixed region's world point for changing authored postures.
   * Parameter body: The unchanged body owning the actual region and canonical rig.
   * Parameter region: The fixed trunk/head/hip region; limb goals remain ignored.
   * Returns: A fresh world-metre point reader, optionally borrowing its current
   * synchronous operation's exact FK workspace.
   */
  export function preparePoint(
    body: IAutoMovieMotionHumanBody,
    region: AutoMovieHumanoidRegion,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    resolution?: Parameters<typeof prepareHumanPoseResolution>[0],
  ) => IAutoMovieVector3 {
    const frame: IAutoMovieHumanoidSurfaces.IFrame =
      body.surfaces.regions[region];
    const read: ReturnType<typeof prepareResolve> = prepareResolve(
      body,
      new Set([frame.bone]),
    );
    return (
      posture: IAutoMovieMotionHumanPosture,
      resolution?: Parameters<typeof prepareHumanPoseResolution>[0],
    ): IAutoMovieVector3 => {
      const bones: ReturnType<typeof read> = read(posture, resolution);
      return AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePoint(
        frame,
        bones.get(frame.bone)!,
      );
    };
  }

  /*
   * Where a ray meets the trunk or the head of a posture: the point on their
   * colliders and the outward normal there (`HumanColliders.cast`). Only the
   * midline segments are tested (the pelvis, spine, chest, neck and head),
   * since the limbs are not placed here, so a hand already lying on the trunk
   * does not hide it. A hand rest takes a place between two named regions from
   * this, on the surface itself.
   * Parameter body: The body.
   * Parameter posture: The posture; its limb goals are ignored.
   * Parameter from: The ray's start, world metres, outside the trunk.
   * Parameter toward: Where it runs; any non-zero vector.
   * Returns: The point (metres) and the unit normal.
   * When the ray misses the trunk within two statures.
   */
  export function surface(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    from: IAutoMovieVector3,
    toward: IAutoMovieVector3,
  ): IAutoMovieMotionHumanTrunk.ISurfaceResult {
    const midline: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = resolve(
      body,
      posture,
      undefined,
      undefined,
      MIDLINE,
    );
    return cast(body, HumanColliders.reading(body, midline), from, toward);
  }

  /*
   * Read several regions or ray hits against one unchanged authored trunk. The
   * reading belongs to one synchronous operation and must be released before
   * its posture, body, skeleton or profile changes.
   * Parameter body: The unchanged body.
   * Parameter posture: The unchanged authored posture; limb goals remain ignored.
   * Parameter requested: Bones used by the operation; all when absent. Include
   * every region bone and, for rays, all midline collider bones the reading
   * will use.
   * Parameter resolution: Optional exact FK source borrowed during `resolve`.
   * The returned reader keeps the resolved bones.
   * Returns: The resolved bones and region/ray readers borrowing them.
   */
  export function prepare(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    requested?: ReadonlySet<AutoMovieHumanoidBone>,
    resolution?: Parameters<typeof prepareHumanPoseResolution>[0],
  ): IReading {
    const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = resolve(
      body,
      posture,
      undefined,
      resolution,
      requested,
    );
    return reading(body, bones);
  }

  /*
   * Operation-owned trunk frames for several region or ray queries.
   */
  export interface IReading {
    /*
     * Demanded bone frames, with limb goals ignored; caller must not mutate
     * them.
     */
    bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>;

    /*
     * A demanded region's world-metre point and unit outward normal.
     */
    region(region: AutoMovieHumanoidRegion): HumanTrunk.ISurface;

    /*
     * A world ray's hit on midline colliders, throwing when it misses within
     * two statures.
     */
    surface(
      from: IAutoMovieVector3,
      toward: IAutoMovieVector3,
    ): HumanTrunk.ISurface;
  }

  /*
   * A point and normal on an actual trunk surface.
   */
  export interface ISurface {
    /*
     * Point on the surface, world metres.
     */
    point: IAutoMovieVector3;

    /*
     * Unit outward normal in the world frame.
     */
    normal: IAutoMovieVector3;
  }

  /*
   * Bind actual resolved frames in a scope that cannot retain the parent FK
   * loan.
   */
  function reading(
    body: IAutoMovieMotionHumanBody,
    bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  ): IReading {
    let colliders: ReturnType<typeof HumanColliders.reading> | undefined;
    return {
      bones,
      region: (region: AutoMovieHumanoidRegion): HumanTrunk.ISurface => {
        const frame: IAutoMovieHumanoidSurfaces.IFrame =
          body.surfaces.regions[region];
        return surfaceOf(frame, bones.get(frame.bone)!);
      },
      surface: (
        from: IAutoMovieVector3,
        toward: IAutoMovieVector3,
      ): HumanTrunk.ISurface => {
        if (colliders === undefined) {
          const midline: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
            new Map();
          for (const [bone, resolved] of bones)
            if (MIDLINE.has(bone)) midline.set(bone, resolved);
          colliders = HumanColliders.reading(body, midline);
        }
        return cast(body, colliders, from, toward);
      },
    };
  }

  /*
   * Apply the existing ray policy to a fixed midline frame map.
   */
  function cast(
    body: IAutoMovieMotionHumanBody,
    colliders: ReturnType<typeof HumanColliders.reading>,
    from: IAutoMovieVector3,
    toward: IAutoMovieVector3,
  ): HumanTrunk.ISurface {
    const hit: IAutoMovieMotionHumanColliders.IHit | undefined = colliders.cast(
      from,
      toward,
      2 * body.measure.stature,
    );
    if (hit === undefined)
      throw new Error(
        `No trunk surface lies along the ray from (${from.x.toFixed(3)}, ${from.y.toFixed(3)}, ${from.z.toFixed(3)}) m`,
      );
    return { point: hit.point, normal: hit.normal };
  }
}

/*
 * The bones a trunk ray is tested against: the midline ones, none with a side.
 */
const MIDLINE: ReadonlySet<AutoMovieHumanoidBone> =
  new Set<AutoMovieHumanoidBone>([
    "hips",
    "spine",
    "chest",
    "upperChest",
    "neck",
    "head",
    "jaw",
  ]);

/*
 * A region's world point and unit normal, placed on its resolved bone by the
 * engine's surface placement.
 */
function surfaceOf(
  frame: IAutoMovieHumanoidSurfaces.IFrame,
  bone: IAutoMovieResolvedBone,
): HumanTrunk.ISurface {
  const placed: ReturnType<typeof AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePlace> =
    AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePlace(frame, bone);
  return { point: placed.point, normal: placed.normal };
}
