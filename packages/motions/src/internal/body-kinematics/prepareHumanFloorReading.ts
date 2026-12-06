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

import { readHumanBone } from "./readHumanBone";
import type { IHumanFloorReadingReading } from "../floor-support/IHumanFloorReadingReading";
import {
  prepareHumanColliderPlacementPlace,
} from "../collider-placement/prepareHumanColliderPlacementPlace";
import { preparePoseBones } from "./preparePoseBones";
import { prepareResolveHumanPosture } from "./prepareResolveHumanPosture";
import type {
  IOfTargetsItem,
} from "./prepare-human-floor-reading/IOfTargetsItem";
import type {
  IHumanFloorReader,
} from "./prepare-human-floor-reading/IHumanFloorReader";
import type { ISegment } from "./prepare-human-floor-reading/ISegment";
import type { IShape } from "./prepare-human-floor-reading/IShape";
import {
  prepareCandidates,
} from "./prepare-human-floor-reading/prepareCandidates";
import type { ITarget } from "./prepare-human-floor-reading/ITarget";
import type { ICandidate } from "./prepare-human-floor-reading/ICandidate";
import type { IOfBox } from "./prepare-human-floor-reading/IOfBox";

/**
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
