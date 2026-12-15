import { AutoMovieCoreMath, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedEars } from "../../animals/domestic/AutoMovieArchetypeQuadrupedEars";
import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { attachQuadrupedHeadAttachmentArchetype } from "../quadruped-anatomy/attachQuadrupedHeadAttachmentArchetype";
import type { IPrimitiveMassArchetype } from "./IPrimitiveMassArchetype";
import { primitiveMassArchetype } from "./primitiveMassArchetype";

/** Admit complete roots once and retain the dimensions used for emission. */
export function prepareQuadrupedEarsArchetype(
  head: Pick<
    AutoMovieArchetypeQuadrupedBody.IRig,
    "poll" | "nose" | "headRadius"
  >,
  withers: number,
  profile: AutoMovieArchetypeQuadrupedEars.IProfile,
): AutoMovieArchetypeQuadrupedEars.IPrepared {
  const length: number = metres(profile.length);
  const width: number = metres(profile.width);
  const thickness: number = metres(profile.plateThickness);
  const direction: IAutoMovieVector3 = profile.direction;
  const norm: number = Math.hypot(direction.x, direction.y, direction.z);
  const left: IAutoMovieVector3 =
    // An infinite norm marks overflow of this hypot; the engine rescales it.
    norm === 0 || norm === Infinity
      ? AutoMovieCoreVector3.normalize(direction)
      : {
          x: direction.x / norm,
          y: direction.y / norm,
          z: direction.z / norm,
        };
  if (AutoMovieCoreVector3.length(left) === 0)
    throw new RangeError("Ear plates require a nonzero authored direction");
  const solid: IPrimitiveMassArchetype | null =
    primitiveMassArchetype({
      type: "box",
      width,
      height: length,
      depth: thickness,
    });
  const volume: number = solid === null ? 0 : 2 * solid.volume;
  // An infinite pair volume marks overflow of the doubling.
  if (volume <= 0 || volume === Infinity)
    throw new RangeError(
      "The complete ear pair must have representable positive solid volume",
    );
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
      attachQuadrupedHeadAttachmentArchetype(
        head,
        {
          x: head.poll.x + sign * head.headRadius,
          y: head.poll.y + head.headRadius,
          z: head.poll.z,
        },
        rootRadius,
      );
    const centre: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      root,
      AutoMovieCoreVector3.scale(direction, length / 2),
    );
    plans.push({
      id,
      centre,
      rotation: AutoMovieCoreMath.rotationBetween(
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

  /**
   * Convert a positive profile ratio to a representable solid extent.
   */
  function metres(ratio: number): number {
    if (withers <= 0 || ratio <= 0)
      throw new RangeError("Ear plate dimensions must fit in metres");
    const extent: number = ratio * withers;
    // An infinite extent marks overflow of the conversion; zero, its underflow.
    if (extent === 0 || extent === Infinity)
      throw new RangeError("Ear plate dimensions must fit in metres");
    return extent;
  }
}

/**
   * One fully admitted real plate before either is appended to the body.
   */
interface IPlan {
  /**
   * Stable head-carried part identity.
   */
  id: "leftEar" | "rightEar";
  /**
   * Model-space primitive centre.
   */
  centre: IAutoMovieVector3;
  /**
   * Unit rigid orientation, local Y along the complete ear length.
   */
  rotation: IAutoMovieQuaternion;
}
