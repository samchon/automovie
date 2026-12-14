import {
  AutoMovieEngineBoneIndex,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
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

import type { HumanFloorBearing } from "../body-fit/HumanFloorBearing";
import {
  prepareHumanColliderPlacementPlace,
} from "../collider-placement/prepareHumanColliderPlacementPlace";
import type { IHumanFloorReadingReading } from "../floor-support/IHumanFloorReadingReading";
import type { ICandidate } from "./prepare-human-floor-reading/ICandidate";
import type {
  IHumanFloorReader,
} from "./prepare-human-floor-reading/IHumanFloorReader";
import type { IOfBox } from "./prepare-human-floor-reading/IOfBox";
import type {
  IOfTargetsItem,
} from "./prepare-human-floor-reading/IOfTargetsItem";
import type { IPad } from "./prepare-human-floor-reading/IPad";
import type { ISegment } from "./prepare-human-floor-reading/ISegment";
import type { IShape } from "./prepare-human-floor-reading/IShape";
import type { ITarget } from "./prepare-human-floor-reading/ITarget";
import {
  prepareCandidates,
} from "./prepare-human-floor-reading/prepareCandidates";
import { preparePoseBones } from "./preparePoseBones";
import { prepareResolveHumanPosture } from "./prepareResolveHumanPosture";
import { readHumanBone } from "./readHumanBone";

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
  bearing: readonly HumanFloorBearing[],
  targets: readonly IOfTargetsItem[],
): IHumanFloorReader {
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const posing: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const matches: readonly HumanFloorBearing[] = bearing.map(
    (part: HumanFloorBearing): HumanFloorBearing =>
      part instanceof RegExp ? new RegExp(part) : part,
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
        (match: HumanFloorBearing, k: number): number[] => {
          if (!(match instanceof RegExp)) return match.includes(bone as AutoMovieHumanoidBone) ? [k] : [];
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
            sphere: shape.kind === "sphere",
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
  const readCount: number = read.length;
  // A raised heel can leave the toe pad below every rigid toe collider.
  // Include a targeted pad in its bearing group and keep every original
  // collider for clearance. The point and its velocity use the same bone.
  const pads: IPad[] = [];
  if (members.length !== 0) {
    for (const [target, { bone, point }] of targets.entries()) {
      if (point === undefined || (bone !== "leftToes" && bone !== "rightToes"))
        continue;
      const socket: IAutoMovieVector3 = bone === "leftToes"
        ? body.surfaces.sockets.toeLeft.point
        : body.surfaces.sockets.toeRight.point;
      if (point.x !== socket.x || point.y !== socket.y || point.z !== socket.z)
        continue;
      const shape: number = owners.indexOf(bone);
      const groups: number[] = members.flatMap(
        (indices: number[], k: number): number[] =>
          indices.includes(shape) ? [k] : [],
      );
      if (groups.length === 0) continue;
      const owner: number = owners.push(bone) - 1;
      for (const k of groups) members[k]!.push(owner);
      pads.push({ target, owner, groups });
    }
  }
  const ownerCount: number = owners.length;
  const memberCount: number = members.length;
  const scratchRotated: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const scratchCentre: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  let hullCx: number = 0;
  let hullCy: number = 0;
  let hullCz: number = 0;
  let hullIndex: number = 0;
  let hullHeights: number[] | undefined;
  let hullSpots: IAutoMovieVector3[] | undefined;
  let hullOf: number[] | undefined;
  function collectHullPoint(point: IAutoMovieVector3): void {
    point.x = hullCx + point.x;
    point.y = hullCy + point.y;
    point.z = hullCz + point.z;
    hullHeights!.push(point.y);
    hullSpots!.push(point);
    hullOf!.push(hullIndex);
  }
  return {
    members,
    read: (
      posture: IAutoMovieMotionHumanPosture,
    ): IHumanFloorReadingReading => {
      const bones: IAutoMovieResolvedBones = posing(resolve(posture).pose);
      const lows: number[] = new Array<number>(ownerCount).fill(Infinity);
      const heights: number[] = [];
      const spots: IAutoMovieVector3[] = [];
      const of: number[] = [];
      const parts: number[] = new Array<number>(memberCount).fill(Infinity);
      hullHeights = heights;
      hullSpots = spots;
      hullOf = of;
      try {
        const placed = place(bones);
        for (let s: number = 0; s < placed.length; ++s) {
          const segment = placed[s]!;
          const { bears, shapes }: ISegment = segment.prepared;
          const posePos: IAutoMovieVector3 = segment.pose.position;
          const poseRot: IAutoMovieQuaternion = segment.pose.rotation;
          const bearCount: number = bears.length;
          for (let j: number = 0; j < shapes.length; ++j) {
            const { index, sphere, transform, bounds, candidates }: IShape =
              shapes[j]!;
            AutoMovieEngineQuaternion.rotateVectorInto(
              poseRot,
              transform.position,
              scratchRotated,
            );
            const cx: number = posePos.x + scratchRotated.x;
            const cy: number = posePos.y + scratchRotated.y;
            const cz: number = posePos.z + scratchRotated.z;
            let centre: IAutoMovieVector3;
            if (sphere) {
              centre = { x: cx, y: cy, z: cz };
            } else {
              scratchCentre.x = cx;
              scratchCentre.y = cy;
              scratchCentre.z = cz;
              centre = scratchCentre;
            }
            const rotation: IAutoMovieQuaternion =
              AutoMovieEngineQuaternion.multiply(poseRot, transform.rotation);
            let box: IOfBox;
            if (candidates !== undefined) {
              box = bounds(centre, rotation, undefined);
              const supports: readonly ICandidate[] = candidates(
                centre,
                rotation,
              );
              for (let c: number = 0; c < supports.length; ++c) {
                const cand: ICandidate = supports[c]!;
                heights.push(cand.point.y - cand.lift);
                spots.push(cand.point);
                of.push(index);
              }
            } else {
              hullCx = cx;
              hullCy = cy;
              hullCz = cz;
              hullIndex = index;
              box = bounds(centre, rotation, collectHullPoint);
            }
            const minY: number = box.min.y;
            lows[index] = minY;
            for (let b: number = 0; b < bearCount; ++b) {
              const k: number = bears[b]!;
              parts[k] = Math.min(parts[k]!, minY);
            }
          }
        }
      } finally {
        hullHeights = undefined;
        hullSpots = undefined;
        hullOf = undefined;
      }
      const points: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(
        readCount,
      );
      const turns: IAutoMovieQuaternion[] = new Array<IAutoMovieQuaternion>(
        readCount,
      );
      for (let i: number = 0; i < readCount; ++i) {
        const target: ITarget = read[i]!;
        const at: IAutoMovieResolvedBone = bones[target.bone]!;
        turns[i] = at.worldRotation;
        if (target.point === undefined) {
          points[i] = at.worldPosition;
        } else {
          const out: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
          AutoMovieEngineQuaternion.rotateVectorInto(
            at.worldRotation,
            target.point,
            out,
          );
          out.x = at.worldPosition.x + out.x;
          out.y = at.worldPosition.y + out.y;
          out.z = at.worldPosition.z + out.z;
          points[i] = out;
        }
      }
      for (const { target, owner, groups } of pads) {
        const pad: IAutoMovieVector3 = points[target]!;
        spots.push(pad);
        heights.push(pad.y);
        of.push(owner);
        lows[owner] = pad.y;
        for (const k of groups) parts[k] = Math.min(parts[k]!, pad.y);
      }
      return {
        parts,
        members,
        points,
        turns,
        lows,
        owners: owners.slice(),
        heights,
        spots,
        of,
        bones,
      };
    },
  };
}
