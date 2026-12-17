import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCorePhysicalStanceSupport } from "../../physics/contact/AutoMovieCorePhysicalStanceSupport";
import { prepareConvexHull2D } from "../convex-hull/hullQueries";
import { preparePhysicalBalanceNearest } from "../physical-balance/preparePhysicalBalanceNearest";
import { PHYSICAL_STANCE_BALANCE_MARGIN } from "./PHYSICAL_STANCE_BALANCE_MARGIN";
import { preparePhysicalStanceSupportShrink } from "./preparePhysicalStanceSupportShrink";
import { shortenPhysicalStanceSupport } from "./shortenPhysicalStanceSupport";

export function preparePhysicalStanceSupport(): <T>(
  feet: readonly AutoMovieCorePhysicalStanceSupport.ISupportFeetItem<T>[],
) => AutoMovieCorePhysicalStanceSupport.ISupportResult<T> {
  const shrink: (
    polygon: readonly IAutoMovieVector3[],
  ) => IAutoMovieVector3[] = preparePhysicalStanceSupportShrink(
    PHYSICAL_STANCE_BALANCE_MARGIN,
  );
  const hullOf: (
    points: readonly IAutoMovieVector3[],
  ) => IAutoMovieVector3[] = prepareConvexHull2D();
  return <T>(
    feet: readonly AutoMovieCorePhysicalStanceSupport.ISupportFeetItem<T>[],
  ): AutoMovieCorePhysicalStanceSupport.ISupportResult<T> => {
    const drawn = feet.map(({ limb, outline, flat, ankle, edge }) => ({
    limb,
    points:
      flat > 0
        ? outline.map((vertex: IAutoMovieVector3) => ({ ...vertex }))
        : edge && edge.length > 0
          ? edge.map((vertex: IAutoMovieVector3) => ({ ...vertex }))
          : [{ ...ankle }],
  }));
  // The base of support is the hull of every bearing contact (Koolen et al.,
  // Section III-B): the seated feet's outlines as they are, and each edge
  // shortened by the margin along its length only, an edge being a line;
  // the margin then comes off that hull once, never off each foot, so a
  // narrow foot does not vanish on its own.
    const contacts: IAutoMovieVector3[][] = feet.map((foot, i: number) =>
      foot.flat > 0
        ? drawn[i]!.points
        : shortenPhysicalStanceSupport(
            drawn[i]!.points,
            PHYSICAL_STANCE_BALANCE_MARGIN,
          ),
    );
  // A foot whose bearing share is ramping, leaving the stance or joining
  // it, has its contacts drawn from the fully bearing feet's hull toward
  // its own by that share, so the support and the command on it move
  // continuously through the transition (Feng et al. 2015, Section
  // II-B4; Herzog et al. 2016, Section 5.3).
    const full: IAutoMovieVector3[] = hullOf(
      contacts.filter((_, i: number) => (feet[i]!.bearing ?? 1) >= 1).flat(),
    );
    const nearest: (point: IAutoMovieVector3) => IAutoMovieVector3 =
    preparePhysicalBalanceNearest(full);
    const points: IAutoMovieVector3[] = contacts.flatMap(
      (list: IAutoMovieVector3[], i: number): IAutoMovieVector3[] => {
        const share: number = Math.max(0, Math.min(1, feet[i]!.bearing ?? 1));
        if (share >= 1 || full.length === 0) return list;
        return list.map((point: IAutoMovieVector3): IAutoMovieVector3 => {
          const near: IAutoMovieVector3 = nearest(point);
          return {
            x: near.x + (point.x - near.x) * share,
            y: point.y,
            z: near.z + (point.z - near.z) * share,
          };
        });
      },
    );
    const hull: IAutoMovieVector3[] = hullOf(points);
    return {
      feet: drawn,
      polygon: shrink(hull),
      hull,
    };
  };
}
