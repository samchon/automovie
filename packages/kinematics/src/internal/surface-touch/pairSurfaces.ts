import { AutoMovieGeometrySurfaceGapOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { AutoMovieKinematicsSurfacePreparing } from "../../services/AutoMovieKinematicsSurfacePreparing";
import type { ISurfacePoints } from "../motion-measuring/ISurfacePoints";
import { anchorFrame } from "../motion-measuring/anchorFrame";
import { pointSurface } from "../motion-measuring/pointSurface";
import type { ITouchPair } from "./ITouchPair";
import type { ITouchSide } from "./ITouchSide";
import { prepareTouchSide } from "./prepareTouchSide";
import { sourceOfSite } from "./sourceOfSite";

/**
 * Tell which of two surfaces that meet touches the other one.
 *
 * A flat one bears a round one with its plane. Of any others a ground bears, then what never
 * moves, then the one that does not say that it rolls, and at last the first one.
 */
export function pairSurfaces(
  {
    bodies,
  }: {
    readonly bodies: readonly (
      Pick<IAutoMovieResolvedStaging["bodies"][number], "rig" | "fixed">
      & Pick<AutoMovieKinematicsSurfacePreparing.ISurfaces, "gaps">
    )[];
  },
  a: IAutoMovieResolvedFrame,
  b: IAutoMovieResolvedFrame,
): ISurfacePair | IFlatPair | IGroundPair | IUnpaired {
  const side = (named: IAutoMovieResolvedFrame): ISide | null => {
    const frame: IAutoMovieResolvedFrameFixed | null = anchorFrame(named);
    if (frame === null || frame.body < 0) return null;
    const { rig } = bodies[frame.body]!;
    const points: ISurfacePoints | null = pointSurface(rig, frame);
    return points !== null || sourceOfSite(rig, frame.site)?.kind === "terrain"
      ? { frame, points }
      : null;
  };
  const [own, other] = [side(a), side(b)];
  if (own === null || other === null) return { type: "none" };
  if (own.points === null && other.points === null) return { type: "grounds" };
  if (own.points?.flat && other.points?.flat)
    return { type: "flat", over: other.points };
  if (own.points?.flat && other.points !== null)
    return { type: "round", first: false, over: other.points, touch: null };
  if (other.points?.flat && own.points !== null)
    return { type: "round", first: true, over: own.points, touch: null };

  const bears = ({ frame, points }: ISide): number => (points === null
    ? 3
    : bodies[frame.body]!.fixed
      ? 2
      : points.rolls === null
        ? 1
        : 0);
  const first: boolean = bears(other) > bears(own);
  const [under, over]: readonly [ISide, ISide] = first
    ? [other, own]
    : [own, other];
  const [low, high]: readonly (ITouchSide | null)[] = [under, over].map(
    ({ frame }) => prepareTouchSide(bodies[frame.body]!, frame),
  );
  if (!low || !high) return { type: "none" };
  return {
    type: "round",
    first,
    over: over.points!,
    ...(under.points?.points.length === 1 && !under.points.disc && {
      underRadius: under.points.radius,
    }),
    touch: {
      under: low,
      over: high,
      work: AutoMovieGeometrySurfaceGapOperations.createSurfaceGapWorkspace([
        low.body,
        high.body,
      ]),
    },
  };
}

/** One surface over another one. */
interface ISurfacePair {
  /** The variant. */
  readonly type: "round";

  /** Whether the upper side is the first one of the relation. */
  readonly first: boolean;

  /** The upper surface in the axes of its frame. */
  readonly over: ISurfacePoints;

  /** Radius when one centre and a radius describe the lower side. */
  readonly underRadius?: number;

  /** Both surfaces where the lower one is not flat, or `null` where its plane stands for it. */
  readonly touch: ITouchPair | null;
}

/** Two flat surfaces, of which the plane of the first one stands for it. */
interface IFlatPair {
  /** The variant. */
  readonly type: "flat";

  /** The second surface in the axes of its frame. */
  readonly over: ISurfacePoints;
}

/** A side has no surface. */
interface IUnpaired {
  /** The variant. */
  readonly type: "none";
}

/** Two grounds, neither of which moves. */
interface IGroundPair {
  /** The variant. */
  readonly type: "grounds";
}

/** A side with the surface that its frame names. */
interface ISide {
  readonly frame: IAutoMovieResolvedFrameFixed;

  /** Its points, or `null` for a ground, which has none. */
  readonly points: ISurfacePoints | null;
}
