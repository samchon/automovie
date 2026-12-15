import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMoviePhysicalShapePairContact,
} from "@automovie/interface";

import type { HumanArmTrajectoryBox } from "../clearance/HumanArmTrajectoryBox";
import type { IHumanArmPartContact } from "../clearance/IHumanArmPartContact";
import { emptyHumanArmTrajectoryBox } from "../clearance/emptyHumanArmTrajectoryBox";
import { humanArmTrajectoryBoxGap } from "../clearance/humanArmTrajectoryBoxGap";
import { humanArmTrajectoryShapeBox } from "../clearance/humanArmTrajectoryShapeBox";
import { isHumanArmTrajectoryBoxSeparated as separated } from "../clearance/isHumanArmTrajectoryBoxSeparated";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import { humanArmContactSkin } from "../solver/humanArmContactSkin";
import { readHumanArmExcessBucket } from "../solver/readHumanArmExcessBucket";
import type { BodyContacts } from "./BodyContacts";
import type { IBodyContactAt } from "./IBodyContactAt";
import type { IFixedBodyPart } from "./IFixedBodyPart";
import type { IMovingBodyPart } from "./IMovingBodyPart";
import { includeBodyBox } from "./includeBodyBox";
import { note } from "./note";
import { noteExact } from "./noteExact";
import { partOf } from "./partOf";

/** Prepare the audit's solid constraint in addition to both probe directions. */
export function prepareBodyContacts(
  context: IHumanArmTrajectoryModelContext,
  arm: number,
  only?: readonly number[],
): (waypoint: number, reserve: number) => BodyContacts {
  type Shape = IAutoMovieMotionHumanArmGeometry.IShape;
  const frames: readonly IAutoMovieMotionHumanArmGeometry.IFrame[] =
    context.frames[arm]!;
  const parts: readonly (readonly IHumanArmPartContact[])[] =
    context.partContacts?.[arm] ?? [];
  if (parts.length === 0) return () => () => {};
  interface IFrameBodyStatic {
    readonly fixedParts: readonly (IFixedBodyPart | undefined)[];
    readonly movingParts: readonly (readonly number[] | undefined)[];
  }
  const byFrame: Map<
    IAutoMovieMotionHumanArmGeometry.IFrame,
    IFrameBodyStatic
  > = new Map();
  const waypointCount: number = frames.length;
  const indices: readonly number[] =
    only ??
    Array.from({ length: waypointCount }, (_: unknown, i: number): number => i);
  const staticByWaypoint: (IFrameBodyStatic | undefined)[] = new Array(
    waypointCount,
  );
  for (let idx: number = 0; idx < indices.length; ++idx) {
    const k: number = indices[idx]!;
    const frame: IAutoMovieMotionHumanArmGeometry.IFrame = frames[k]!;
    const existing: IFrameBodyStatic | undefined = byFrame.get(frame);
    if (existing !== undefined) {
      staticByWaypoint[k] = existing;
      continue;
    }
    const fixedParts: (IFixedBodyPart | undefined)[] = [];
    frame.shapes.forEach((shape: Shape, index: number): void => {
      if ((parts[shape.part]?.length ?? 0) === 0) return;
      const part: IFixedBodyPart = (fixedParts[shape.part] ??= {
        shape,
        index,
        box: emptyHumanArmTrajectoryBox(),
        shapeBoxes: [],
      });
      const box: HumanArmTrajectoryBox = humanArmTrajectoryShapeBox(shape);
      part.shapeBoxes.push(box);
      includeBodyBox(part.box, box);
    });
    const movingParts: (number[] | undefined)[] = [];
    let next: number = 0;
    for (const { part, shapes } of frame.colliders) {
      const indicesList: number[] = (movingParts[part] ??= []);
      for (const _ of shapes) indicesList.push(next++);
    }
    const built: IFrameBodyStatic = { fixedParts, movingParts };
    byFrame.set(frame, built);
    staticByWaypoint[k] = built;
  }
  return (k: number, reserve: number): BodyContacts => {
    const frame: IAutoMovieMotionHumanArmGeometry.IFrame = frames[k]!;
    const { fixedParts, movingParts }: IFrameBodyStatic = staticByWaypoint[k]!;
    const rows: IBodyContactAt[][] = [];
    const active: Set<number> = new Set();
    fixedParts.forEach((fixed, part) => {
      if (fixed === undefined) return;
      const row: IBodyContactAt[] = [];
      // All fingers on the same hand have the same declared rest against
      // this fixed part. Only the neutral depth belongs to each pair.
      const extraByBucket: number[] = [];
      for (const pair of parts[part]!) {
        const moving: readonly number[] | undefined = movingParts[pair.part];
        if (moving === undefined || moving.length === 0) continue;
        for (const index of moving) active.add(index);
        const bucket: number = readHumanArmExcessBucket(arm, pair.owner);
        let extra: number | undefined = extraByBucket[bucket];
        if (extra === undefined) {
          const partName: ReturnType<typeof partOf> = partOf(pair.owner);
          const skin: number = humanArmContactSkin(
            frame, partName, part, context.lying(arm, k, partName, fixed.shape.bone),
          );
          extra = Math.max(0, skin - reserve);
          extraByBucket[bucket] = extra;
        }
        row.push({
          fixed,
          moving,
          pair,
          bucket,
          // A face can penetrate farther than either shape's corner
          // probes. Keep the same transport reserve for its solid.
          allowance: pair.reference + extra,
        });
      }
      if (row.length !== 0) rows.push(row);
    });
    // A fixed part disjoint from the entire arm cannot touch any of
    // its individual shapes. Keep the fixed and moving parts in their
    // original encounter order for every row the screen admits.
    const activeShapes: readonly number[] =
      rows.some((row) => row.length > 1) ? [...active] : [];
    return (mine, shapeBounds, out, excess): void => {
      const boxes: (IMovingBodyPart | undefined)[] = [];
      // Margin readers need each part's own signed clearance.
      const whole: HumanArmTrajectoryBox | undefined =
        excess === undefined && activeShapes.length > 1
          ? emptyHumanArmTrajectoryBox()
          : undefined;
      if (whole !== undefined)
        for (const index of activeShapes) includeBodyBox(whole, shapeBounds(index));
      for (const row of rows) {
        if (whole !== undefined && humanArmTrajectoryBoxGap(whole, row[0]!.fixed.box) > 0)
          continue;
        for (const { fixed, moving, pair, bucket, allowance } of row) {
          const index: number = moving[0]!;
          const shape: Shape = mine[index]!;
          let placed: IMovingBodyPart | undefined = boxes[index];
          if (placed === undefined) {
            const shapeBoxes: readonly HumanArmTrajectoryBox[] = moving.map(
              shapeBounds,
            );
            const box: HumanArmTrajectoryBox =
              shapeBoxes.length === 1 ? shapeBoxes[0]! : emptyHumanArmTrajectoryBox();
            if (shapeBoxes.length > 1)
              for (const bound of shapeBoxes) includeBodyBox(box, bound);
            placed = { box, shapeBoxes };
            boxes[index] = placed;
          }
          if (excess === undefined) {
            // FCL ae86ecd AABB::overlap with the trajectory's rounding pad.
            // Only a clearance margin needs the largest separating gap.
            const a: HumanArmTrajectoryBox = fixed.box;
            const b: HumanArmTrajectoryBox = placed.box;
            if (separated(a.min.x, b.max.x) > 0 || separated(b.min.x, a.max.x) > 0 ||
              separated(a.min.y, b.max.y) > 0 || separated(b.min.y, a.max.y) > 0 ||
              separated(a.min.z, b.max.z) > 0 || separated(b.min.z, a.max.z) > 0) continue;
          } else {
            const gap: number = humanArmTrajectoryBoxGap(fixed.box, placed.box);
            if (gap > 0) {
              note(excess, bucket, -1000 * (gap + allowance));
              continue;
            }
          }
          const contact: IAutoMoviePhysicalShapePairContact | undefined =
            pair.fixedFirst
              ? pair.read(
                  fixed.shape.pose,
                  shape.pose,
                  fixed.shapeBoxes,
                  placed.shapeBoxes,
                  0,
                )
              : pair.read(
                  shape.pose,
                  fixed.shape.pose,
                  placed.shapeBoxes,
                  fixed.shapeBoxes,
                  0,
                );
          if (contact === undefined) {
            note(excess, bucket, -1000 * allowance);
            continue;
          }
          const short: number = -1000 * (contact.distance + allowance);
          noteExact(excess, bucket, short, contact.distance);
          out.push({
            corner: frame.body.length + fixed.index,
            point: pair.fixedFirst ? contact.pointB : contact.pointA,
            direction: pair.fixedFirst
              ? contact.normal
              : AutoMovieCoreVector3.scale(contact.normal, -1),
            shape,
            index,
            owner: pair.owner,
            bone: fixed.shape.bone,
            short,
            rested: false,
          });
        }
      }
    };
  };
}
