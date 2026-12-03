import {
  AutoMovieEngineMath,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieFitHumanPhysicalStandingPose,
  IAutoMoviePhysicalJoint,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * Planting a standing Human's collider soles at the physics handoff
 * (`AutoMovieHumanPhysicalStandingPose.fit`): the turn that sets a foot's heel and
 * forefoot hulls on the floor, the drop that lets the legs reach the planted
 * ankles, and the shank swing that seeds the native fit.
 */
export namespace HumanPhysicalSolePlant {
  /*
   * One actual collider vertex in its carrier frame.
   */
  export interface IVertex {
    /*
     * The segment which moves the vertex.
     */
    bone: string;

    /*
     * The vertex relative to the carrier, metres.
     */
    local: IAutoMovieVector3;

    /** Read this vertex in a placed carrier frame. */
    world: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3;

    /*
     * The supporting part of the foot when the profile names it.
     */
    region?: "heel" | "forefoot";
  }

  /*
   * The foot turned in the direction of the given axis (the ankle's flexion
   * axis) about its forefoot's bearing point until the lowest heel and
   * forefoot hull points share a height, then set down so they lie on the
   * floor. The bearing point keeps its horizontal place.
   */
  export function plant(
    pose: IAutoMovieRigidTransform,
    own: readonly IVertex[],
    floor: number,
    axis: IAutoMovieVector3,
  ): IAutoMovieRigidTransform | undefined {
    const heel: IVertex[] = own.filter((point) => point.region === "heel");
    const forefoot: IVertex[] = own.filter(
      (point) => point.region === "forefoot",
    );
    function at(
      placed: IAutoMovieRigidTransform,
      points: readonly IVertex[],
    ): number {
      return Math.min(
        ...points.map((point: IVertex): number => point.world(placed).y),
      );
    }
    const pivot: IAutoMovieVector3 =
      lowest(own, { [own[0]!.bone]: pose }, "forefoot")!.world(pose);
    const turnBy = AutoMovieEngineQuaternion.prepareAxisAngle(axis);
    function turned(degrees: number): IAutoMovieRigidTransform {
      const turn: IAutoMovieQuaternion = turnBy(degrees);
      return {
        position: AutoMovieEngineVector3.add(
          pivot,
          AutoMovieEngineQuaternion.rotateVector(
            turn,
            AutoMovieEngineVector3.subtract(pose.position, pivot),
          ),
        ),
        rotation: AutoMovieEngineQuaternion.multiply(turn, pose.rotation),
      };
    }
    function gap(degrees: number): number {
      const placed: IAutoMovieRigidTransform = turned(degrees);
      return at(placed, heel) - at(placed, forefoot);
    }

    // The heel's height over the forefoot changes sign within the searched
    // turn for a foot whose two regions both lie under the ankle.
    const start: number = gap(0);
    const end: number | undefined = [-PLANT_RANGE, PLANT_RANGE].find(
      (degrees: number): boolean =>
        Math.sign(gap(degrees)) !== Math.sign(start),
    );
    if (end === undefined) return start === 0 ? pose : undefined;
    let near: number = 0;
    let far: number = end;
    while (Math.abs(far - near) > PLANT_RESOLUTION) {
      const middle: number = (near + far) / 2;
      if (Math.sign(gap(middle)) === Math.sign(start)) near = middle;
      else far = middle;
    }
    const placed: IAutoMovieRigidTransform = turned(far);
    const lift: number =
      floor - Math.min(at(placed, heel), at(placed, forefoot));
    return {
      position: { ...placed.position, y: placed.position.y + lift },
      rotation: placed.rotation,
    };
  }

  /*
   * How far a body must be set straight down for its knee to stand a shank's
   * length from the ankle of a planted foot, metres: the smaller root, so the
   * shank stays as near its authored line as the planted ankle allows; null
   * when no drop reaches it.
   */
  export function lowering(
    profile: IAutoMovieFitHumanPhysicalStandingPose.IInput["profile"],
    poses: Poses,
    side: "left" | "right",
    foot: IAutoMovieRigidTransform,
  ): number | null {
    const knee: IAutoMovieVector3 = anchor(profile, poses, `${side}LowerLeg`);
    const ankle: IAutoMovieVector3 = anchor(profile, poses, `${side}Foot`);
    const target: IAutoMovieVector3 = anchor(
      profile,
      { ...poses, [`${side}Foot`]: foot },
      `${side}Foot`,
    );
    const shank: number = AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(knee, ankle),
    );
    const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      knee,
      target,
    );

    // |offset - drop ŷ| = shank.
    const discriminant: number =
      offset.y * offset.y -
      (AutoMovieEngineVector3.dot(offset, offset) - shank * shank);
    return discriminant < 0 ? null : offset.y - Math.sqrt(discriminant);
  }

  /*
   * Seed one leg to a planted foot from a lowered body: the thigh kept where
   * the knee still stands a shank's length from the planted ankle, which the
   * body's drop gives the leg that needed it most; a leg the drop brought
   * nearer bends its knee forward, in the plane of its current bend, by the
   * law of cosines. The shank then turns by its shortest arc to the ankle and
   * the toes ride with the foot. False when the hip cannot reach the ankle.
   */
  export function swing(
    profile: IAutoMovieFitHumanPhysicalStandingPose.IInput["profile"],
    poses: Record<string, IAutoMovieRigidTransform>,
    side: "left" | "right",
    foot: IAutoMovieRigidTransform,
  ): boolean {
    const upper: string = `${side}UpperLeg`;
    const lower: string = `${side}LowerLeg`;
    const ankleBone: string = `${side}Foot`;
    const toes: string = `${side}Toes`;
    const hip: IAutoMovieVector3 = anchor(profile, poses, upper);
    let knee: IAutoMovieVector3 = anchor(profile, poses, lower);
    let ankle: IAutoMovieVector3 = anchor(profile, poses, ankleBone);
    const target: IAutoMovieVector3 = anchor(
      profile,
      { ...poses, [ankleBone]: foot },
      ankleBone,
    );
    const thigh: number = AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(knee, hip),
    );
    const shank: number = AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(ankle, knee),
    );
    if (
      Math.abs(
        AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(target, knee),
        ) - shank,
      ) > REACH_ROUNDOFF
    ) {
      const reach: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        target,
        hip,
      );
      const distance: number = AutoMovieEngineVector3.length(reach);
      if (distance <= 0 || distance > thigh + shank) return false;
      const axis: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        reach,
        1 / distance,
      );
      const bend: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        knee,
        hip,
      );
      const lift: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(
          bend,
          AutoMovieEngineVector3.scale(
            axis,
            AutoMovieEngineVector3.dot(bend, axis),
          ),
        ),
      );
      const angle: number = Math.acos(
        Math.max(
          -1,
          Math.min(
            1,
            (thigh * thigh + distance * distance - shank * shank) /
              (2 * thigh * distance),
          ),
        ),
      );
      const bent: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        hip,
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.scale(axis, thigh * Math.cos(angle)),
          AutoMovieEngineVector3.scale(lift, thigh * Math.sin(angle)),
        ),
      );
      const turnUpper: IAutoMovieQuaternion =
        AutoMovieEngineMath.rotationBetween(
          bend,
          AutoMovieEngineVector3.subtract(bent, hip),
        );
      poses[upper] = {
        position: AutoMovieEngineVector3.add(
          hip,
          AutoMovieEngineQuaternion.rotateVector(
            turnUpper,
            AutoMovieEngineVector3.subtract(poses[upper]!.position, hip),
          ),
        ),
        rotation: AutoMovieEngineQuaternion.multiply(
          turnUpper,
          poses[upper]!.rotation,
        ),
      };
      poses[lower] = {
        position: AutoMovieEngineVector3.add(
          bent,
          AutoMovieEngineQuaternion.rotateVector(
            turnUpper,
            AutoMovieEngineVector3.subtract(poses[lower]!.position, knee),
          ),
        ),
        rotation: AutoMovieEngineQuaternion.multiply(
          turnUpper,
          poses[lower]!.rotation,
        ),
      };
      ankle = AutoMovieEngineVector3.add(
        bent,
        AutoMovieEngineQuaternion.rotateVector(
          turnUpper,
          AutoMovieEngineVector3.subtract(ankle, knee),
        ),
      );
      knee = bent;
    }
    const turnLower: IAutoMovieQuaternion = AutoMovieEngineMath.rotationBetween(
      AutoMovieEngineVector3.subtract(ankle, knee),
      AutoMovieEngineVector3.subtract(target, knee),
    );
    const toesLocal: IAutoMovieRigidTransform = {
      position: AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(poses[ankleBone]!.rotation),
        AutoMovieEngineVector3.subtract(
          poses[toes]!.position,
          poses[ankleBone]!.position,
        ),
      ),
      rotation: AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.inverse(poses[ankleBone]!.rotation),
        poses[toes]!.rotation,
      ),
    };
    poses[lower] = {
      position: AutoMovieEngineVector3.add(
        knee,
        AutoMovieEngineQuaternion.rotateVector(
          turnLower,
          AutoMovieEngineVector3.subtract(poses[lower]!.position, knee),
        ),
      ),
      rotation: AutoMovieEngineQuaternion.multiply(
        turnLower,
        poses[lower]!.rotation,
      ),
    };
    poses[ankleBone] = foot;
    poses[toes] = {
      position: AutoMovieEngineVector3.add(
        foot.position,
        AutoMovieEngineQuaternion.rotateVector(
          foot.rotation,
          toesLocal.position,
        ),
      ),
      rotation: AutoMovieEngineQuaternion.multiply(
        foot.rotation,
        toesLocal.rotation,
      ),
    };
    return true;
  }

  /*
   * Choose one actual lowest vertex in the given anatomical region.
   */
  export function lowest(
    points: readonly IVertex[],
    poses: Poses,
    region: NonNullable<IVertex["region"]>,
  ): IVertex | undefined {
    let result: IVertex | undefined;
    let height: number = Infinity;
    for (const point of points) {
      if (point.region !== region) continue;
      const pose: IAutoMovieRigidTransform = poses[point.bone]!;
      const y: number =
        pose.position.y +
        AutoMovieEngineQuaternion.rotateVectorY(pose.rotation, point.local);
      if (y < height) {
        result = point;
        height = y;
      }
    }
    return result;
  }

  /*
   * A joint's place in the world, read on its child segment.
   */
  function anchor(
    profile: IAutoMovieFitHumanPhysicalStandingPose.IInput["profile"],
    poses: Poses,
    child: string,
  ): IAutoMovieVector3 {
    return AutoMovieEnginePhysics.preparePhysicalSupportPoint(
      profile.joints.find(
        (joint: IAutoMoviePhysicalJoint): boolean => joint.child === child,
      )!.childFrame.position,
    )(poses[child]!);
  }
}

/*
 * The widest foot turn searched when planting the hull soles, degrees.
 */
const PLANT_RANGE: number = 45;

/*
 * The planting turn's resolution, degrees.
 */
const PLANT_RESOLUTION: number = 1e-9;

/*
 * Below this gap between a knee's shank reach and the planted ankle, metres, the leg keeps its thigh.
 */
const REACH_ROUNDOFF: number = 1e-9;

/*
 * Segment frames borrowed for one standing transfer.
 */
type Poses = Readonly<Record<string, IAutoMovieRigidTransform>>;
