import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieModelPart,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeQuadruped } from "../../animals/AutoMovieArchetypeQuadruped";
import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/AutoMovieArchetypeQuadrupedFooting";
import { AutoMovieArchetypeQuadrupedSkeleton } from "../../animals/AutoMovieArchetypeQuadrupedSkeleton";
import { ofQuadrupedCarriage } from "../quadruped-placement/ofQuadrupedCarriage";
import { QuadrupedWorldPose } from "../quadruped-placement/QuadrupedWorldPose";
import type { IQuadrupedWorldPosePrepared } from "../quadruped-placement/IQuadrupedWorldPosePrepared";
import type { IQuadrupedWorldPosePose } from "../quadruped-placement/IQuadrupedWorldPosePose";

import { QUADRUPED_TAIL_REST } from "./QUADRUPED_TAIL_REST";
import { QUADRUPED_TAIL_ROM } from "./QUADRUPED_TAIL_ROM";

/**
 * Prepare the carry of a posed model's tail over the footing beneath it.
 * Parameter animal: The source animal in its neutral pose.
 * Parameter species: The animal's species, which names its carriers.
 * Parameter footing: The prepared footing.
 * Returns: The reader of a posed model and its world placement: the model,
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
  // The tail and the hindquarters, found once; every posed model keeps the parts in order.
  const tailAt: number = animal.parts.findIndex(
    (part: IAutoMovieModelPart): boolean => part.id === "tail",
  );
  const quartersAt: number = animal.parts.findIndex(
    (part: IAutoMovieModelPart): boolean => part.id === "hindquarters",
  );
  const prepared: IQuadrupedWorldPosePrepared<Id, D> = QuadrupedWorldPose(
    animal,
    ofQuadrupedCarriage(animal, species),
  );
  return carry;

  function carry(
    model: AutoMovieArchetype<Id, D>,
    placement: IAutoMovieTransform,
  ): AutoMovieArchetype<Id, D> {
    const bar: IAutoMovieModelPart | undefined = model.parts[tailAt];
    const quarters: IAutoMovieModelPart | undefined = model.parts[quartersAt];
    const geometry: IAutoMovieModelPart["geometry"] | undefined = bar?.geometry;
    if (
    bar?.transform === undefined ||
    bar.transform === null ||
    quarters?.transform === undefined ||
    quarters.transform === null ||
    geometry?.type !== "primitive" ||
    (geometry.shape.type !== "capsule" && geometry.shape.type !== "cylinder")
  )
    return model;
    const world: IAutoMovieTransform = AutoMovieArchetypeFrame.compose(
      placement,
      bar.transform,
    );
    const half: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      world.rotation,
      {
        x: 0,
        y: geometry.shape.height / 2,
        z: 0,
      },
    );
    const ends: readonly IAutoMovieVector3[] = [
      AutoMovieEngineVector3.add(world.translation, half),
      AutoMovieEngineVector3.subtract(world.translation, half),
    ];
  // The dock is the end nearer the hindquarters it hangs from.
    const hips: IAutoMovieVector3 = AutoMovieArchetypeFrame.compose(
      placement,
      quarters.transform,
    ).translation;
    const dock: IAutoMovieVector3 =
    AutoMovieEngineVector3.distance(ends[0]!, hips) <
    AutoMovieEngineVector3.distance(ends[1]!, hips)
      ? ends[0]!
      : ends[1]!;
    const tip: IAutoMovieVector3 = dock === ends[0] ? ends[1]! : ends[0]!;
    const landing: AutoMovieArchetypeQuadrupedFooting.ILanding =
    footing.landing(tip, placement.rotation);
    const radius: number = geometry.shape.radius + QUADRUPED_TAIL_REST;
    function gap(point: IAutoMovieVector3): number {
      return AutoMovieEngineVector3.dot(
        landing.normal,
        AutoMovieEngineVector3.subtract(point, landing.point),
      );
    }
    if (gap(tip) >= radius) return model;

  // The far end turns about the body's lateral axis through the dock: its gap is A cos a + B sin a + gap(dock).
    const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      placement.rotation,
      {
        x: 1,
        y: 0,
        z: 0,
      },
    );
    const along: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      tip,
      dock,
    );
    const across: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
      axis,
      along,
    );
    const a: number = AutoMovieEngineVector3.dot(landing.normal, along);
    const b: number = AutoMovieEngineVector3.dot(landing.normal, across);
    const c: number = radius - gap(dock);
    const reach: number = Math.hypot(a, b);
    const limit: number = (QUADRUPED_TAIL_ROM * Math.PI) / 180;
    const phase: number = Math.atan2(b, a);
  // The tail trails: it turns the way that carries its end toward the body's rear, never forward under the body.
    const rear: number =
    AutoMovieEngineVector3.dot(
      across,
      AutoMovieEngineQuaternion.rotateVector(placement.rotation, {
        x: 0,
        y: 0,
        z: -1,
      }),
    ) >= 0
      ? 1
      : -1;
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

  // Applied as the tail bone's parent-local rotation, so the rig turns it about its own joint.
    const pose: IQuadrupedWorldPosePose = prepared.read(model, placement);
    const parent: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      pose.root.rotation,
      pose.local[AutoMovieArchetypeQuadrupedSkeleton.INDEX.hindquarters]!,
    );
    const delta: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(axis)(
      (bounded * 180) / Math.PI,
    );
    const local: (IAutoMovieQuaternion | undefined)[] = [...pose.local];
    local[AutoMovieArchetypeQuadrupedSkeleton.INDEX.tail] = AutoMovieEngineQuaternion.multiply(
    AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.inverse(parent),
        delta,
      ),
      parent,
    ),
    pose.local[AutoMovieArchetypeQuadrupedSkeleton.INDEX.tail]!,
  );
    return prepared.emit({ root: pose.root, local }, placement);
  }
}
