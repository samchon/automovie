import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieBodyMeasure,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

export namespace lieOnSurfaceFits {
  /*
   * Refuse a surface shorter than the body or narrower than its shoulders, with
   * the room each lacks.
   * Parameter body: The body's stature, upper arm radius and rest shoulders.
   * Parameter margin: The room kept at the head, the feet and either side, metres.
   * Returns: The check, at the lying surface, its depth the length and its width:
   * it refuses on `length` for a surface too short, on `width` for one too
   * narrow.
   */
  export function prepareLieOnSurfaceFits(
    body: ILieOnSurfaceFitsBody,
    margin: number,
  ): (surface: Pick<IAutoMovieAffordance, "depth" | "width">) => void {
    const tall: number = body.measure.stature + margin;
    const broad: number =
      AutoMovieEngineVector3.distance(
        body.rest[AutoMovieEngineBoneIndex.leftUpperArm]!,
        body.rest[AutoMovieEngineBoneIndex.rightUpperArm]!,
      ) +
      2 * body.measure.upperArmRadius +
      2 * margin;
    return (surface: Pick<IAutoMovieAffordance, "depth" | "width">): void => {
      const length: number = surface.depth ?? 0;
      const width: number = surface.width ?? 0;
      if (length < tall)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "length",
          value: length,
          feasible: { kind: "range", minimum: tall, maximum: null, unit: "m" },
          reason: `the surface is ${(length * 1000).toFixed(0)} mm long, ${((tall - length) * 1000).toFixed(0)} mm short of this body lying`,
          fix: "use a longer bed or sofa",
        });
      if (width < broad)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "width",
          value: width,
          feasible: { kind: "range", minimum: broad, maximum: null, unit: "m" },
          reason: `the surface is ${(width * 1000).toFixed(0)} mm wide, ${((broad - width) * 1000).toFixed(0)} mm narrower than these shoulders need`,
          fix: "use a wider bed or sofa",
        });
    };
  }

  /*
   * What a surface's fit reads of a body.
   */

  /*
   * The body's stature, upper arm radius and rest shoulders.
   */
  export interface ILieOnSurfaceFitsBody {
    /*
     * The stature and the upper arm's radius, metres.
     */
    measure: Pick<IAutoMovieBodyMeasure, "stature" | "upperArmRadius">;

    /*
     * The rest joints, the shoulders among them, world metres.
     */
    rest: readonly (IAutoMovieVector3 | undefined)[];
  }
}
