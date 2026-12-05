import {
  AutoMovieEngineMotionSecondary,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieModelPart,
  IAutoMovieQuaternion,
  IAutoMovieSecondaryChain,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeQuadruped } from "../../animals/AutoMovieArchetypeQuadruped";
import { AutoMovieArchetypeQuadrupedSkeleton } from "../../animals/AutoMovieArchetypeQuadrupedSkeleton";
import { ofQuadrupedCarriage } from "../quadruped-placement/ofQuadrupedCarriage";
import { QuadrupedWorldPose } from "../quadruped-placement/QuadrupedWorldPose";
import type { IQuadrupedWorldPosePrepared } from "../quadruped-placement/IQuadrupedWorldPosePrepared";
import type { IQuadrupedWorldPosePose } from "../quadruped-placement/IQuadrupedWorldPosePose";

import type { QuadrupedTailFollow as Follow } from "./QuadrupedTailFollow";
import { QUADRUPED_TAIL_DAMPING } from "./QUADRUPED_TAIL_DAMPING";

/**
 * Prepare a ride's tail to follow through: the tail swings about its dock
 * behind the hindquarters, lagging a start, swinging forward at a halt,
 * outward in a turn and under the trunk's bob and the pelvis's turn, instead
 * of riding rigidly with the hindquarters.
 *
 * The tail is one segment from its dock to its far end in the neutral model,
 * hung from the hindquarters' displayed frame and driven by that frame's
 * acceleration (`AutoMovieEngineMotionSecondary`). Its natural frequency is a
 * uniform rod hanging from one end, `ω = sqrt(3 g / 2 L)` for its length `L`,
 * and its damping ratio is `DAMPING`. A plane through the dock, its normal
 * toward the hindquarters' rear, stands for the buttocks and the hind legs:
 * the tail never swings forward of the dock's vertical.
 * Parameter animal: The source animal in its neutral pose.
 * Parameter species: The animal's species, which names its carriers.
 * Parameter quarters: The hindquarters' displayed world frame at a second,
 * as the motion carrying the neutral model's points to the world.
 * Parameter duration: The ride's last second.
 * Returns: The posed model with its tail swung at a second, or none for an
 * animal without a tail bar or a ride without duration.
 */
export function followQuadrupedTail<Id extends string, D extends string>(
  animal: AutoMovieArchetype<Id, D>,
  species: AutoMovieArchetypeQuadruped.ISpecies,
  quarters: (t: number) => IAutoMovieTransform,
  duration: number,
): Follow<Id, D> | undefined {
  const bar: IAutoMovieModelPart | undefined = animal.parts.find(
    (part: IAutoMovieModelPart): boolean => part.id === "tail",
  );
  const hips: IAutoMovieModelPart | undefined = animal.parts.find(
    (part: IAutoMovieModelPart): boolean => part.id === "hindquarters",
  );
  const geometry: IAutoMovieModelPart["geometry"] | undefined = bar?.geometry;
  if (
    bar?.transform === undefined ||
    bar.transform === null ||
    hips?.transform === undefined ||
    hips.transform === null ||
    geometry?.type !== "primitive" ||
    (geometry.shape.type !== "capsule" && geometry.shape.type !== "cylinder")
  )
    return undefined;
  const half: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    bar.transform.rotation,
    { x: 0, y: geometry.shape.height / 2, z: 0 },
  );
  const ends: readonly IAutoMovieVector3[] = [
    AutoMovieEngineVector3.add(bar.transform.translation, half),
    AutoMovieEngineVector3.subtract(bar.transform.translation, half),
  ];
  // The dock is the end nearer the hindquarters it hangs from.
  const near: boolean =
    AutoMovieEngineVector3.distance(ends[0]!, hips.transform.translation) <
    AutoMovieEngineVector3.distance(ends[1]!, hips.transform.translation);
  const dock: IAutoMovieVector3 = near ? ends[0]! : ends[1]!;
  const tip: IAutoMovieVector3 = near ? ends[1]! : ends[0]!;
  const prepared:
    | IAutoMovieSecondaryChain.ISuccess
    | IAutoMovieSecondaryChain.IFailure =
    AutoMovieEngineMotionSecondary.prepare({
      root: dock,
      joints: [
        {
          tip,
          frequency:
            Math.sqrt(
              (3 * GRAVITY) /
                (2 * AutoMovieEngineVector3.distance(dock, tip)),
            ) /
            (2 * Math.PI),
          damping: QUADRUPED_TAIL_DAMPING,
          gravity: 0,
          radius: 0,
        },
      ],
      anchor: quarters,
      colliders: (
        t: number,
      ): readonly IAutoMovieSecondaryChain.ICollider[] => {
        const at: IAutoMovieTransform = quarters(t);
        return [
          {
            type: "plane",
            point: AutoMovieArchetypeFrame.point(at, dock),
            normal: AutoMovieEngineVector3.scale(
              AutoMovieArchetypeFrame.axis(at, "z"),
              -1,
            ),
          },
        ];
      },
      start: 0,
      end: duration,
    });
  // A ride without duration has no motion for its tail to follow.
  if (!prepared.success) return undefined;
  const chain: IAutoMovieSecondaryChain.IPrepared = prepared.value;
  const pose: IQuadrupedWorldPosePrepared<Id, D> = QuadrupedWorldPose(
    animal,
    ofQuadrupedCarriage(animal, species),
  );
  return (
    model: AutoMovieArchetype<Id, D>,
    at: IAutoMovieTransform,
    t: number,
  ): AutoMovieArchetype<Id, D> => {
    const swing: IAutoMovieQuaternion =
      chain.sample(t).segments[0]!.swing;
    const current: IQuadrupedWorldPosePose = pose.read(model, at);
    const parent: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      current.root.rotation,
      current.local[AutoMovieArchetypeQuadrupedSkeleton.INDEX.hindquarters]!,
    );
    const local: (IAutoMovieQuaternion | undefined)[] = [...current.local];
    // The world swing, taken into the hindquarters' frame, turns the tail about its own joint at the dock.
    local[AutoMovieArchetypeQuadrupedSkeleton.INDEX.tail] = AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.inverse(parent),
          swing,
        ),
        parent,
      ),
      current.local[AutoMovieArchetypeQuadrupedSkeleton.INDEX.tail]!,
    );
    return pose.emit({ root: current.root, local }, at);
  };
}

/**
 * Standard gravity, m/s², the hanging tail's restoring pull.
 */
const GRAVITY: number = 9.80665;
