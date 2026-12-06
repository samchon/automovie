import type {
  IAutoMovieCollectPhysicalSupports,
  IAutoMovieContactReceipt,
  IAutoMovieFootfallPattern,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieEnginePhysicalSupportCollector } from "../../physics/AutoMovieEnginePhysicalSupportCollector";
import { physicalSegmentIndex } from "../physical-geometry/physicalSegmentIndex";
import { add, scale } from "../vectors/vector3";
import type { IPhysicalSupportCollectorCollectLimb } from "./IPhysicalSupportCollectorCollectLimb";
import type { IPhysicalSupportCollectorCollectMaterial } from "./IPhysicalSupportCollectorCollectMaterial";
import { knownPhysicalSupportCollector } from "./knownPhysicalSupportCollector";
import { ownsPhysicalSupportCollector } from "./ownsPhysicalSupportCollector";
import { preparePhysicalSupportPoint } from "../physical-shape-reads/preparePhysicalSupportPoint";

export function preparePhysicalSupportCollectorCollect(
  input: AutoMovieEnginePhysicalSupportCollector.IInput,
): (
  contacts: readonly IAutoMovieContactReceipt[],
  t: number,
) => IAutoMovieCollectPhysicalSupports.ISupport[] {
  const limbs: readonly IPhysicalSupportCollectorCollectLimb[] = input.pattern.limbs.map(
    (limb: IAutoMovieFootfallPattern.ILimb): IPhysicalSupportCollectorCollectLimb => ({
      limb,
      patches: new Set(limb.contacts ?? [limb.bone]),
      rigid: input.segments[physicalSegmentIndex(input.profile, limb.bone)]!,
      point: preparePhysicalSupportPoint(
        limb.localPoint,
      ),
    }),
  );

  // A compliant material's friction against the floor's 0.7.
  const materials: Record<string, IPhysicalSupportCollectorCollectMaterial | undefined> =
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
    }: IPhysicalSupportCollectorCollectLimb): IAutoMovieCollectPhysicalSupports.ISupport[] => {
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
          ownsPhysicalSupportCollector(input.body, patches, first) && second?.body === "floor";
        if (
          !ours &&
          !(ownsPhysicalSupportCollector(input.body, patches, second) && first?.body === "floor")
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
            pressure = add(
              pressure,
              scale(point.point, point.impulse),
            );
            weighted += point.impulse;
          }
          if (!knownPhysicalSupportCollector(samples, point.point, carrier))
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
        const found: IPhysicalSupportCollectorCollectMaterial | undefined =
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
        pressure = add(
          pressure,
          scale(soft.point, contribution),
        );
        weighted += contribution;
        const carrier: string = first ? receipt.a.bone : receipt.b.bone;
        if (!knownPhysicalSupportCollector(samples, soft.point, carrier))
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
                    pressure: scale(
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
