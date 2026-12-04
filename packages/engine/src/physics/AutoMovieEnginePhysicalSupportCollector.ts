import type {
  IAutoMovieCollectPhysicalSupports,
  IAutoMovieContactReceipt,
  IAutoMovieFootfallPattern,
  IAutoMoviePhysicalMaterial,
  IAutoMoviePhysicalProfile,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysics } from "./AutoMovieEnginePhysics";
import type { AutoMovieEngineXpbdBody } from "./AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdWorld } from "./AutoMovieEngineXpbdWorld";
import { physicalSegmentIndex } from "../internal/physical-geometry/physicalSegmentIndex";

/**
 * The input {@link AutoMovieEnginePhysicalSupportCollector.collect} reads: one
 * body's limbs against the world's last step and the run's compliant receipts
 * at one local time.
 */
export namespace AutoMovieEnginePhysicalSupportCollector {
  /**
   * Prepare a body's limbs, which read each one's actual floor support: the
   * rigid floor contacts the world's last step solved on the limb's patch
   * colliders, then recent positive compliant-surface impulses on the same
   * patch. No projected sole or future
   * contact is invented; a limb with no sample returns nothing.
   *
   * A rigid floor manifold supports the limb when its normal, taken from the
   * limb's collider toward the floor, points down by more than 60 degrees (`y <
   * -0.5`, the cosine of that cone). Each of its points the step found pressing
   * (separation not positive where the contact was found) is a sample carrying
   * the pair's combined friction as the step used it (`manifold.friction`), and
   * a point that received a positive normal impulse marks the limb loaded. A
   * compliant receipt counts only while its latest sample at or before
   * `t` is still within its duration plus one substep, pressed with a
   * positive impulse that the limb's side actually received, with the floor on
   * the other side of the same 60-degree cone; it carries the mean of its
   * material's friction and the floor's 0.7, the coefficient the binding gives
   * the floor collider, and marks the limb loaded. Samples at the same
   * horizontal position on the same carrier are one application point.
   *
   * @param input The world, owner, patch pattern, segment bodies, collider
   *   identities and substep.
   * @returns From the receipts and the local time, one support per limb with
   *   samples: the limb's declared world point, its sample points and samples,
   *   and whether it is loaded.
   */
  export function prepareCollect(
    input: AutoMovieEnginePhysicalSupportCollector.IInput,
  ): (
    contacts: readonly IAutoMovieContactReceipt[],
    t: number,
  ) => IAutoMovieCollectPhysicalSupports.ISupport[] {
    const limbs: readonly ICollectLimb[] = input.pattern.limbs.map(
      (limb: IAutoMovieFootfallPattern.ILimb): ICollectLimb => ({
        limb,
        patches: new Set(limb.contacts ?? [limb.bone]),
        rigid: input.segments[physicalSegmentIndex(input.profile, limb.bone)]!,
        point: AutoMovieEnginePhysics.preparePhysicalSupportPoint(
          limb.localPoint,
        ),
      }),
    );

    // A compliant material's friction against the floor's 0.7.
    const materials: Record<string, ICollectMaterial | undefined> =
      Object.create(null);
    for (const material of input.profile.materials)
      materials[material.id] ??= {
        material,
        friction: (material.friction + 0.7) / 2,
      };
    return (
      contacts: readonly IAutoMovieContactReceipt[],
      t: number,
    ): IAutoMovieCollectPhysicalSupports.ISupport[] => {
      if (limbs.length === 0) return [];
      const manifolds = input.world.manifolds();
      return limbs.flatMap(
      ({
        limb,
        patches,
        rigid,
        point,
      }: ICollectLimb): IAutoMovieCollectPhysicalSupports.ISupport[] => {
        const samples: IAutoMovieCollectPhysicalSupports.IPoint[] = [];

        let loaded: boolean = false;
        let impulse: number = 0;
        let pressure: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
        let weighted: number = 0;
        for (const manifold of manifolds) {
          const first: IAutoMovieContactReceipt["a"] | undefined =
            input.colliders[manifold.a.handle];
          const second: IAutoMovieContactReceipt["a"] | undefined =
            input.colliders[manifold.b.handle];
          const ours: boolean =
            owns(input.body, patches, first) && second?.body === "floor";
          if (
            !ours &&
            !(owns(input.body, patches, second) && first?.body === "floor")
          )
            continue;

          // The manifold normal runs from the first collider to the second.
          if (manifold.normal.y * (ours ? 1 : -1) >= -0.5) continue;
          const carrier: string = (ours ? first : second)!.bone;
          for (const point of manifold.points) {
            if (point.separation > 0) continue;
            if (point.impulse > 0) {
              loaded = true;
              impulse += point.impulse;
              pressure = AutoMovieEngineVector3.add(
                pressure,
                AutoMovieEngineVector3.scale(point.point, point.impulse),
              );
              weighted += point.impulse;
            }
            if (!known(samples, point.point, carrier))
              samples.push({
                point: { ...point.point },
                friction: manifold.friction,
                carrier,
              });
          }
        }
        for (const receipt of contacts) {
          const first: boolean =
            receipt.a.body === input.body &&
            patches.has(receipt.a.bone) &&
            receipt.b.body === "floor";
          const second: boolean =
            receipt.b.body === input.body &&
            patches.has(receipt.b.bone) &&
            receipt.a.body === "floor";
          const material: string | undefined = first
            ? receipt.a.material
            : second
              ? receipt.b.material
              : undefined;
          const found: ICollectMaterial | undefined =
            material === undefined ? undefined : materials[material];
          if (
            receipt.source !== "solver" ||
            !found ||
            found.material.compliance <= 0
          )
            continue;

          // Receipts use their enclosing cache-frame clock. A just-appended future
          // tail must not hide the latest causal sample still carrying soft force.
          let sample:
            | NonNullable<IAutoMovieContactReceipt["samples"]>[number]
            | undefined;
          for (
            let index: number = (receipt.samples?.length ?? 0) - 1;
            index >= 0;
            index--
          )
            if (receipt.samples![index]!.start <= t) {
              sample = receipt.samples![index];
              break;
            }
          if (!sample || t > sample.end + input.dt || sample.impulse <= 0)
            continue;
          const soft: IAutoMovieContactReceipt.ISample | IAutoMovieContactReceipt.ICompliantSample =
            sample.compliant ?? sample;
          const applied = soft.appliedImpulse;
          if (applied === undefined) continue;
          // Older shared samples contain equal rigid contributions on both
          // sides. Subtract those before adding to the live manifold above.
          const received: number = first ? applied.a : applied.b;
          const compliant: number = sample.compliant !== undefined
            ? received
            : received - (first ? applied.b : applied.a);
          if (
            compliant <= 0 ||
            soft.separation > 0 ||
            (first ? soft.normal.y >= -0.5 : soft.normal.y <= 0.5)
          ) continue;
          const contribution: number =
            (compliant * input.dt) /
            Math.max(input.dt, sample.end - sample.start);
          loaded = true;
          impulse += contribution;
          pressure = AutoMovieEngineVector3.add(
            pressure,
            AutoMovieEngineVector3.scale(soft.point, contribution),
          );
          weighted += contribution;
          const carrier: string = first ? receipt.a.bone : receipt.b.bone;
          if (!known(samples, soft.point, carrier))
            samples.push({
              point: { ...soft.point },
              friction: found.friction,
              carrier,
            });
        }
        return samples.length
          ? [
              {
                bone: limb.bone,
                position: point({ position: rigid.translation(), rotation: rigid.rotation() }),
                points: samples.map(
                  (
                    sample: IAutoMovieCollectPhysicalSupports.IPoint,
                  ): IAutoMovieVector3 => sample.point,
                ),
                samples,
                loaded,
                impulse,
                ...(weighted > 0
                  ? {
                      pressure: AutoMovieEngineVector3.scale(
                        pressure,
                        1 / weighted,
                      ),
                    }
                  : {}),
              },
            ]
          : [];
      },
      );
    };
  }

  /** What one support reading needs. */
  export interface IInput {
    /** The world, between steps; its last step's manifolds are read. */
    world: AutoMovieEngineXpbdWorld;

    /** Scene identity of the body whose limbs are read. */
    body: string;

    /** The body's profile: its materials' friction and compliance. */
    profile: IAutoMoviePhysicalProfile;

    /** The limbs, their patch colliders' bones and declared local points. */
    pattern: IAutoMovieFootfallPattern;

    /** The body's segment bodies by bone. */
    segments: readonly AutoMovieEngineXpbdBody[];

    /** Scene identity of every bound collider, by handle. */
    colliders: readonly (IAutoMovieContactReceipt["a"] | undefined)[];

    /** The solver substep, seconds. */
    dt: number;
  }

  /** One limb, its patch colliders' bones and its endpoint's body. */
  interface ICollectLimb {
    limb: IAutoMovieFootfallPattern.ILimb;
    patches: ReadonlySet<string>;
    rigid: AutoMovieEngineXpbdBody;
    point: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3;
  }

  /** One material and its friction against the floor's. */
  interface ICollectMaterial {
    material: IAutoMoviePhysicalMaterial;
    friction: number;
  }
}

/*
 * Whether an identified collider is one of a limb's patch colliders on a body.
 */
function owns(
  body: string,
  patches: ReadonlySet<string>,
  identity: IAutoMovieContactReceipt["a"] | undefined,
): boolean {
  return (
    identity !== undefined &&
    identity.body === body &&
    patches.has(identity.bone)
  );
}

/*
 * Whether a witness is already sampled: equal horizontal witnesses on one
 * carrier describe the same floor application point.
 */
function known(
  samples: readonly IAutoMovieCollectPhysicalSupports.IPoint[],
  point: IAutoMovieVector3,
  carrier: string,
): boolean {
  return samples.some(
    (sample: IAutoMovieCollectPhysicalSupports.IPoint): boolean =>
      sample.carrier === carrier &&
      sample.point.x === point.x &&
      sample.point.z === point.z,
  );
}
