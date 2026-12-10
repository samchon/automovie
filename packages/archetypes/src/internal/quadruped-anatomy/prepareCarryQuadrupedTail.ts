import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeQuadruped } from "../../animals/AutoMovieArchetypeQuadruped";
import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/AutoMovieArchetypeQuadrupedFooting";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { IQuadrupedWorldPosePose } from "../quadruped-placement/IQuadrupedWorldPosePose";
import type { IQuadrupedWorldPosePrepared } from "../quadruped-placement/IQuadrupedWorldPosePrepared";
import { QuadrupedWorldPose } from "../quadruped-placement/QuadrupedWorldPose";
import { ofQuadrupedCarriage } from "../quadruped-placement/ofQuadrupedCarriage";
import type { IQuadrupedTailBar } from "./IQuadrupedTailBar";
import { QUADRUPED_CAUDAL_LIMIT } from "./QUADRUPED_CAUDAL_LIMIT";
import { QUADRUPED_SKELETON_INDEX } from "./QUADRUPED_SKELETON_INDEX";
import { QUADRUPED_TAIL_REST } from "./QUADRUPED_TAIL_REST";
import { readQuadrupedTailBars } from "./readQuadrupedTailBars";

/**
 * Prepare the carry of a posed model's tail over the footing beneath it: from
 * the dock out, each caudal bar whose far end would enter the footing turns
 * about its own joint by the least angle that rests that end on it, within
 * `QUADRUPED_CAUDAL_LIMIT`, and carries the bars beyond it along, so a tail
 * the ground reaches drapes over it.
 * @param animal The source animal in its neutral pose.
 * @param species The animal's species, which names its carriers.
 * @param footing The prepared footing.
 * @returns The reader of a posed model and its world placement: the model,
 * its tail turned when it would enter the footing, else unchanged.
 */
export function prepareCarryQuadrupedTail<Id extends string, D extends string>(
  animal: AutoMovieArchetype<Id, D>,
  species: AutoMovieArchetypeQuadruped.ISpecies,
  footing: AutoMovieArchetypeQuadrupedFooting.IPlan,
): (
  model: AutoMovieArchetype<Id, D>,
  placement: IAutoMovieTransform,
) => AutoMovieArchetype<Id, D> {
  // The caudal bars, found once; every posed model keeps the parts in order.
  const read: ReturnType<typeof readQuadrupedTailBars> = readQuadrupedTailBars(
    animal.parts,
  );
  const prepared: IQuadrupedWorldPosePrepared<Id, D> = QuadrupedWorldPose(
    animal,
    ofQuadrupedCarriage(animal, species),
  );
  const limit: number = (QUADRUPED_CAUDAL_LIMIT * Math.PI) / 180;
  return carry;

  function carry(
    model: AutoMovieArchetype<Id, D>,
    placement: IAutoMovieTransform,
  ): AutoMovieArchetype<Id, D> {
    const bars: IQuadrupedTailBar[] | undefined = read?.(model.parts);
    if (bars === undefined) return model;
    // The chain's joints in the world: the dock, then each bar's far end.
    const points: IAutoMovieVector3[] = [
      bars[0]!.base,
      ...bars.map((bar: IQuadrupedTailBar): IAutoMovieVector3 => bar.tip),
    ].map(
      (point: IAutoMovieVector3): IAutoMovieVector3 =>
        AutoMovieArchetypeFrame.point(placement, point),
    );
    const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      placement.rotation,
      { x: 1, y: 0, z: 0 },
    );
    const rearward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      placement.rotation,
      { x: 0, y: 0, z: -1 },
    );
    const turns: number[] = bars.map(
      (bar: IQuadrupedTailBar, k: number): number => {
        const dock: IAutoMovieVector3 = points[k]!;
        const tip: IAutoMovieVector3 = points[k + 1]!;
        const landing: AutoMovieArchetypeQuadrupedFooting.ILanding =
          footing.landing(tip, placement.rotation);
        const radius: number = bar.radius + QUADRUPED_TAIL_REST;
        function gap(point: IAutoMovieVector3): number {
          return AutoMovieEngineVector3.dot(
            landing.normal,
            AutoMovieEngineVector3.subtract(point, landing.point),
          );
        }
        if (gap(tip) >= radius) return 0;
        // The far end turns about the body's lateral axis through the bar's joint: its gap is A cos a + B sin a + gap(joint).
        const along: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(tip, dock);
        const across: IAutoMovieVector3 = AutoMovieEngineVector3.cross(axis, along);
        const a: number = AutoMovieEngineVector3.dot(landing.normal, along);
        const b: number = AutoMovieEngineVector3.dot(landing.normal, across);
        const c: number = radius - gap(dock);
        const reach: number = Math.hypot(a, b);
        const phase: number = Math.atan2(b, a);
        // The tail trails: a bar turns the way that carries its end toward the body's rear, never forward under the body.
        const rear: number =
          AutoMovieEngineVector3.dot(across, rearward) >= 0 ? 1 : -1;
        const turn: number =
          c >= reach
            ? rear * limit
            : Math.min(
                ...[phase - Math.acos(c / reach), phase + Math.acos(c / reach)].map(
                  (angle: number): number => {
                    const wrapped: number = rear * angle;
                    return (
                      wrapped - 2 * Math.PI * Math.floor(wrapped / (2 * Math.PI))
                    );
                  },
                ),
              ) * rear;
        const bounded: number = Math.max(-limit, Math.min(limit, turn));
        // The bars beyond turn with this one about its joint.
        const rotation: IAutoMovieQuaternion =
          AutoMovieEngineQuaternion.prepareAxisAngle(axis)((bounded * 180) / Math.PI);
        for (let j: number = k + 1; j < points.length; ++j)
          points[j] = AutoMovieEngineVector3.add(
            dock,
            AutoMovieEngineQuaternion.rotateVector(
              rotation,
              AutoMovieEngineVector3.subtract(points[j]!, dock),
            ),
          );
        return bounded;
      },
    );
    if (turns.every((turn: number): boolean => turn === 0)) return model;

    // Each turn is the bar's parent-local rotation, so the rig turns it about its own joint; turns about one axis commute.
    const pose: IQuadrupedWorldPosePose = prepared.read(model, placement);
    const local: (IAutoMovieQuaternion | undefined)[] = [...pose.local];
    let carried: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      pose.root.rotation,
      pose.local[QUADRUPED_SKELETON_INDEX.hindquarters]!,
    );
    AutoMovieArchetypeQuadrupedBody.TAIL.forEach(
      (bone: AutoMovieArchetypeQuadrupedBody.Bone, k: number): void => {
        const index: number = QUADRUPED_SKELETON_INDEX[bone];
        local[index] = AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.multiply(
            AutoMovieEngineQuaternion.multiply(
              AutoMovieEngineQuaternion.inverse(carried),
              AutoMovieEngineQuaternion.prepareAxisAngle(axis)(
                (turns[k]! * 180) / Math.PI,
              ),
            ),
            carried,
          ),
          pose.local[index]!,
        );
        carried = AutoMovieEngineQuaternion.multiply(carried, pose.local[index]!);
      },
    );
    return prepared.emit({ root: pose.root, local }, placement);
  }
}
