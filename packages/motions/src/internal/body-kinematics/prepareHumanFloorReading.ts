import {
  AutoMovieEngineBoneIndex,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readHumanBone } from "../../internal/body-kinematics/readHumanBone";
import type { IHumanFloorReadingReading } from "../floor-support/IHumanFloorReadingReading";
import {
  prepareHumanColliderPlacementPlace,
} from "../../internal/collider-placement/prepareHumanColliderPlacementPlace";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";

/*
 * The reading of a posture.
 * Parameter body: The body.
 * Parameter bearing: Each bearing part, as the bones it bears through.
 * Parameter targets: The points read: each a bone and a point in its frame, its
 * origin when absent.
 * Returns: Each bearing part's shapes, by their order among the shapes of the
 * bones the body has, the same at every posture, and the reader of the reading
 * at the posture, written by its joint angles alone.
 */
export function prepareHumanFloorReading(
  body: IAutoMovieMotionHumanBody,
  bearing: readonly RegExp[],
  targets: readonly IOfTargetsItem[],
): IHumanFloorReader {
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const posing: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const matches: readonly RegExp[] = bearing.map(
    (pattern: RegExp): RegExp => new RegExp(pattern),
  );
  const members: number[][] = matches.map((): number[] => []);
  const owners: AutoMovieHumanoidBone[] = [];
  const present: IAutoMovieMotionHumanColliders.ISegment[] =
    body.colliders.segments.filter(
      ({ bone }): boolean =>
        readHumanBone(body, bone as AutoMovieHumanoidBone) !== undefined,
    );
  const place = prepareHumanColliderPlacementPlace(
    present,
    ({ bone, shapes }): ISegment => {
      const bears: number[] = matches.flatMap(
        (match: RegExp, k: number): number[] => {
          match.lastIndex = 0;
          return match.test(bone) ? [k] : [];
        },
      );
      return {
        bears,
        shapes: shapes.map((shape: IAutoMoviePhysicalShape): IShape => {
          const index: number = owners.push(bone as AutoMovieHumanoidBone) - 1;
          for (const k of bears) members[k]!.push(index);
          return {
            index,
            transform: shape.transform,
            bounds: AutoMovieEnginePhysics.preparePhysicalShapeBoundsFromFrame(
              shape,
            ),
            candidates: shape.kind === "hull"
              ? undefined
              : prepareCandidates(shape),
          };
        }),
      };
    },
  );
  const read: readonly ITarget[] = targets.map(
    ({ bone, point }: IOfTargetsItem): ITarget => ({
      bone: AutoMovieEngineBoneIndex[bone],
      point,
    }),
  );
  return {
    members,
    read: (
    posture: IAutoMovieMotionHumanPosture,
  ): IHumanFloorReadingReading => {
      const bones: IAutoMovieResolvedBones = posing(resolve(posture).pose);
      const lows: number[] = new Array<number>(owners.length).fill(Infinity);
      const heights: number[] = [];
      const spots: IAutoMovieVector3[] = [];
      const of: number[] = [];
      const parts: number[] = new Array<number>(members.length).fill(Infinity);
      place(bones).forEach((segment): void => {
        const { bears, shapes }: ISegment = segment.prepared;
        shapes.forEach(({ index, transform, bounds, candidates }: IShape): void => {
          const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
            segment.pose.position,
            AutoMovieEngineQuaternion.rotateVector(
              segment.pose.rotation,
              transform.position,
            ),
          );
          const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
            segment.pose.rotation,
            transform.rotation,
          );
          const found: ICandidate[] = [];
          const box: IOfBox = bounds(
            centre,
            rotation,
            candidates !== undefined
              ? undefined
              : (point: IAutoMovieVector3): void => {
                  point.x = centre.x + point.x;
                  point.y = centre.y + point.y;
                  point.z = centre.z + point.z;
                  found.push({ point, lift: 0 });
                },
          );
          lows[index] = box.min.y;
          const supports: readonly ICandidate[] =
            candidates?.(centre, rotation) ?? found;
          for (const c of supports) {
            heights.push(c.point.y - c.lift);
            spots.push(c.point);
            of.push(index);
          }
          for (const k of bears) parts[k] = Math.min(parts[k]!, box.min.y);
        });
      });
      return {
        parts,
        members,
        points: read.map((target: ITarget): IAutoMovieVector3 => {
          const at: IAutoMovieResolvedBone = bones[target.bone]!;
          return target.point === undefined
            ? at.worldPosition
            : AutoMovieEngineVector3.add(
                at.worldPosition,
                AutoMovieEngineQuaternion.rotateVector(
                  at.worldRotation,
                  target.point,
                ),
              );
        }),
        turns: read.map(
          (target: ITarget): IAutoMovieQuaternion =>
            bones[target.bone]!.worldRotation,
        ),
        lows,
        owners: [...owners],
        heights,
        spots,
        of,
        bones,
      };
    },
  };
}

/*
 * A body's floor reading: each bearing part's shapes and the reader of a
 * posture.
 */
interface IHumanFloorReader {
  /*
   * Each bearing part's shapes, by their order among the shapes of the bones
   * the body has.
   */
  members: number[][];

  /*
   * The reading of a posture.
   */
  read: (posture: IAutoMovieMotionHumanPosture) => IHumanFloorReadingReading;
}

/*
 * A collider segment: its bone's index, the bearing parts that bear through it
 * and each of its shapes' support candidates, none for a hull.
 */
interface ISegment {
  bears: readonly number[];
  shapes: readonly IShape[];
}

interface IShape {
  index: number;
  transform: IAutoMoviePhysicalShape["transform"];
  bounds: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeBoundsFromFrame>;
  candidates: ReturnType<typeof prepareCandidates> | undefined;
}

/*
 * A point read: its bone's index and the point in its frame, its origin when
 * absent.
 */
interface ITarget {
  bone: number;
  point: IAutoMovieVector3 | undefined;
}

/*
 * Prepare a collider's support candidates: the points its lowest point is
 * the least of, each with how far below it the collider reaches. A collider's
 * lowest height is the least of theirs, so each is a smooth function of the
 * posture where their least is not: a shank lying flat has two, its knee end
 * and its ankle end, and the one lowest turns from one to the other as the leg
 * turns. Centre and rotation are the same freshly composed shape frame already
 * consumed by the bounds owner, so no transform is applied twice. Hull vertices
 * are transferred by that owner; this reader visits sphere, capsule and box
 * points in the original end/corner order.
 */
function prepareCandidates(
  shape: Exclude<
    IAutoMoviePhysicalShape,
    ICandidatesShape
  >,
): (
  centre: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
) => ICandidate[] {
  if (shape.kind === "sphere") {
    const lift: number = shape.radius;
    return (centre: IAutoMovieVector3): ICandidate[] => [
      { point: centre, lift },
    ];
  }
  const local: ICandidate[] = [];
  if (shape.kind === "capsule")
    for (let end: number = -1; end <= 1; end += 2)
      local.push({
        point: { x: 0, y: end * shape.halfLength, z: 0 },
        lift: shape.radius,
      });
  else
    for (let x: number = -1; x <= 1; x += 2)
      for (let y: number = -1; y <= 1; y += 2)
        for (let z: number = -1; z <= 1; z += 2)
          local.push({
            point: {
              x: x * shape.halfExtents.x,
              y: y * shape.halfExtents.y,
              z: z * shape.halfExtents.z,
            },
            lift: 0,
          });
  return (
    centre: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
  ): ICandidate[] =>
    local.map(
      ({ point, lift }: ICandidate): ICandidate => ({
        point: AutoMovieEngineVector3.add(
          centre,
          AutoMovieEngineQuaternion.rotateVector(rotation, point),
        ),
        lift,
      }),
    );
}

type ICandidatesShape = { kind: "hull" };

type IOfBox = { min: IAutoMovieVector3; max: IAutoMovieVector3 };

interface IOfTargetsItem {
  bone: AutoMovieHumanoidBone;
  point?: IAutoMovieVector3;
}

/*
 * A smooth support point and the downward radius extending beneath it.
 */
interface ICandidate {
  /*
   * Actual world point on the shape's rigid frame.
   */
  point: IAutoMovieVector3;

  /*
   * Metres below that point; zero for a corner or hull vertex.
   */
  lift: number;
}
