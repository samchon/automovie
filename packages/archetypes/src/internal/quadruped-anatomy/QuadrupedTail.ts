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
import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/AutoMovieArchetypeQuadrupedFooting";
import { AutoMovieArchetypeQuadrupedSkeleton } from "../../animals/AutoMovieArchetypeQuadrupedSkeleton";
import { QuadrupedCarriage } from "../quadruped-placement/QuadrupedCarriage";
import { QuadrupedWorldPose } from "../quadruped-placement/QuadrupedWorldPose";

/*
 * A quadruped's tail carried over the ground it meets: the tail is articulated
 * at the dock by its coccygeal vertebrae, so where the posed body would sink
 * its hanging tail into the footing beneath, the tail turns about the dock, in
 * the body's sagittal plane, by the least angle that lays its far end on that
 * footing, the hair resting on the ground rather than entering it, within `ROM`
 * of its posed carriage. A ride may also have the tail follow through behind
 * the body's travel (`follow`).
 */
export namespace QuadrupedTail {
  /*
   * The most the tail turns at the dock from its posed carriage, degrees:
   * provisional, a tail raised from hanging to trailing level behind.
   */
  export const ROM: number = 90;

  /*
   * The hair's rest on the footing, metres: the clearance the far end keeps,
   * provisional, so resting is not read as entering.
   */
  export const REST: number = 0.001;

  /*
   * Prepare the carry of a posed model's tail over the footing beneath it.
   * Parameter animal: The source animal in its neutral pose.
   * Parameter species: The animal's species, which names its carriers.
   * Parameter footing: The prepared footing.
   * Returns: The reader of a posed model and its world placement: the model,
   * its tail turned when it would enter the footing, else unchanged.
   */
  export function prepareCarry<Id extends string, D extends string>(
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
    const prepared: QuadrupedWorldPose.IPrepared<Id, D> = QuadrupedWorldPose(
      animal,
      QuadrupedCarriage.of(animal, species),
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
      const radius: number = geometry.shape.radius + REST;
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
      const limit: number = (ROM * Math.PI) / 180;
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
      const pose: QuadrupedWorldPose.IPose = prepared.read(model, placement);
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

  /*
   * The logarithmic decrement of a hanging collective of hair swinging freely,
   * the natural log of the ratio of two successive peaks in the same direction:
   * 1.47, the mean over pigmented human ponytails dropped from 90 degrees on
   * walking subjects (Bechthold, Schulze zur Wiesche and Wortmann 2018,
   * "Morphological Changes of Human Hair Related to 'Graying'", Journal of
   * Cosmetic Science 69(5): 335-346, Fig. 9, read from the plot). No measured
   * decay of a horse's tail was found: Matherne et al. 2018 (Journal of
   * Experimental Biology 221, jeb178905) measure only its driven swish, 0.66 Hz
   * at 63 degrees over a 1.4 m tail, and model it without damping. The ponytail
   * is the nearest measured system, a keratin-fibre tassel hanging from its
   * root and losing its swing to friction between the fibres and to the air;
   * the muscled dock of a living tail can only add to that loss, so the ratio
   * is a lower bound for the tail.
   */
  export const LOG_DECREMENT: number = 1.47;

  /*
   * The tail's damping ratio as it follows through, the decrement's
   * `ζ = Λ / sqrt(4 π² + Λ²)`, about 0.23: the swing past its carriage after a
   * halt keeps about a quarter of its size from one peak to the next.
   */
  export const DAMPING: number =
    LOG_DECREMENT / Math.hypot(2 * Math.PI, LOG_DECREMENT);

  /*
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
  export function follow<Id extends string, D extends string>(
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
            damping: DAMPING,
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
    const pose: QuadrupedWorldPose.IPrepared<Id, D> = QuadrupedWorldPose(
      animal,
      QuadrupedCarriage.of(animal, species),
    );
    return (
      model: AutoMovieArchetype<Id, D>,
      at: IAutoMovieTransform,
      t: number,
    ): AutoMovieArchetype<Id, D> => {
      const swing: IAutoMovieQuaternion =
        chain.sample(t).segments[0]!.swing;
      const current: QuadrupedWorldPose.IPose = pose.read(model, at);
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

  /*
   * A prepared tail's follow-through: the posed model under its placement at a
   * second, its tail swung.
   */
  export type Follow<Id extends string, D extends string> = (
    model: AutoMovieArchetype<Id, D>,
    placement: IAutoMovieTransform,
    t: number,
  ) => AutoMovieArchetype<Id, D>;
}

/*
 * Standard gravity, m/s², the hanging tail's restoring pull.
 */
const GRAVITY: number = 9.80665;
