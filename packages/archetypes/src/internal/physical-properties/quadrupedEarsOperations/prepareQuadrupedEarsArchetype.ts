import { AutoMovieEngineMath, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { ArchetypeMassPrimitive } from "../ArchetypeMassPrimitive";
import type { AutoMovieArchetypeQuadrupedBody } from "../../../animals/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeQuadrupedHeadAttachment } from "../../../animals/AutoMovieArchetypeQuadrupedHeadAttachment";
import type { AutoMovieArchetypeQuadrupedEars } from "../../../animals/AutoMovieArchetypeQuadrupedEars";

/** Admit complete roots once and retain the dimensions used for emission. */
export function prepareQuadrupedEarsArchetype(
  head: Pick<
    AutoMovieArchetypeQuadrupedBody.IRig,
    "poll" | "nose" | "headRadius"
  >,
  withers: number,
  profile: AutoMovieArchetypeQuadrupedEars.IProfile,
): AutoMovieArchetypeQuadrupedEars.IPrepared {
  // IEEE Std 754-2019 §§3.6 and 7.4 bound each ratio before converting it
  // to metres. A ratio that underflows on conversion has no solid extent.
  const maximum: number = Math.min(
    Number.MAX_VALUE,
    Number.MAX_VALUE / withers,
  );
  const length: number = metres(profile.length);
  const width: number = metres(profile.width);
  const thickness: number = metres(profile.plateThickness);
  const direction: IAutoMovieVector3 = profile.direction;
  const norm: number = Math.hypot(direction.x, direction.y, direction.z);
  const left: IAutoMovieVector3 =
    norm > 0 && Math.abs(norm) !== Infinity
      ? {
          x: direction.x / norm,
          y: direction.y / norm,
          z: direction.z / norm,
        }
      : AutoMovieEngineVector3.normalize(direction);
  if (AutoMovieEngineVector3.length(left) === 0)
    throw new RangeError("Ear plates require a nonzero authored direction");
  const solid: ReturnType<typeof ArchetypeMassPrimitive> =
    ArchetypeMassPrimitive({
      type: "box",
      width,
      height: length,
      depth: thickness,
    });
  if (
    solid === null ||
    solid.volume <= 0 ||
    solid.volume > Number.MAX_VALUE / 2
  )
    throw new RangeError(
      "The complete ear pair must have representable positive solid volume",
    );
  const volume: number = 2 * solid.volume;
  const rootRadius: number = Math.hypot(width, thickness) / 2;
  const plans: IPlan[] = [];
  for (const [id, sign] of [
    ["leftEar", 1],
    ["rightEar", -1],
  ] as const) {
    const direction: IAutoMovieVector3 = {
      x: sign * left.x,
      y: left.y,
      z: left.z,
    };
    const root: IAutoMovieVector3 =
      AutoMovieArchetypeQuadrupedHeadAttachment.attach(
        head,
        {
          x: head.poll.x + sign * head.headRadius,
          y: head.poll.y + head.headRadius,
          z: head.poll.z,
        },
        rootRadius,
      );
    const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      root,
      AutoMovieEngineVector3.scale(direction, length / 2),
    );
    plans.push({
      id,
      centre,
      rotation: AutoMovieEngineMath.rotationBetween(
        { x: 0, y: 1, z: 0 },
        direction,
      ),
    });
  }
  return {
    volume,
    emit<Id extends string, Dimension extends string>(
      builder: AutoMovieArchetypeBuilder<Id, Dimension>,
      color: string,
      totalShare?: number,
    ): void {
      if (
        totalShare !== undefined &&
        (totalShare <= 0 || totalShare / 2 <= 0)
      )
        throw new RangeError(
          "Actual ear weights must be representably positive",
        );
      for (const plan of plans)
        builder.box(
          plan.id,
          { x: width, y: length, z: thickness },
          { ...plan.centre },
          {
            color,
            share: totalShare === undefined ? undefined : totalShare / 2,
            rotation: { ...plan.rotation },
          },
        );
    },
  };

  /*
   * Convert a positive profile ratio to a representable solid extent.
   */
  function metres(ratio: number): number {
    if (withers <= 0 || ratio <= 0 || ratio > maximum)
      throw new RangeError("Ear plate dimensions must fit in metres");
    const extent: number = ratio * withers;
    if (extent <= 0 || Math.abs(extent) === Infinity)
      throw new RangeError("Ear plate dimensions must fit in metres");
    return extent;
  }
}

/*
   * One fully admitted real plate before either is appended to the body.
   */
interface IPlan {
  /*
   * Stable head-carried part identity.
   */
  id: "leftEar" | "rightEar";
  /*
   * Model-space primitive centre.
   */
  centre: IAutoMovieVector3;
  /*
   * Unit rigid orientation, local Y along the complete ear length.
   */
  rotation: IAutoMovieQuaternion;
}
