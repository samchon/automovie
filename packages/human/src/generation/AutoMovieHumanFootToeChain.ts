import { AutoMovieEngineSeamStation } from "@automovie/engine";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootToeSpan,
  IAutoMovieHumanLimbFrame,
  IAutoMovieHumanNailWindow,
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionFrame,
} from "@automovie/interface";

import { AutoMovieHumanFootGeometry } from "./AutoMovieHumanFootGeometry";
import { AutoMovieHumanFootReflection } from "./AutoMovieHumanFootReflection";
import { AutoMovieHumanFootToeSection } from "./AutoMovieHumanFootToeSection";
import { AutoMovieHumanFootToeStations } from "./AutoMovieHumanFootToeStations";
import { AutoMovieHumanLimbFrame } from "./AutoMovieHumanLimbFrame";

/**
 * A toe's loft chain: its sections ({@link AutoMovieHumanFootToeSection})
 * square to its line, from the tip up, at the toe's own stations
 * ({@link AutoMovieHumanFootToeStations}); the plane's normal points toward the
 * root, the side's reflection applied by {@link AutoMovieHumanFootReflection}.
 */
export namespace AutoMovieHumanFootToeChain {
  /** A toe's chain for a side. */
  export function of(
    t: IAutoMovieHumanFootToeSpan.IToe,
    name: string,
    sign: 1 | -1,
  ): IAutoMovieLoftChain {
    // The section's axes: along the line, the foot's lateral made square to it,
    // up from the two, and across from up and the line.
    const lateral: Vec3 = AutoMovieHumanFootGeometry.unit(
      AutoMovieHumanFootGeometry.sub(
        t.lateral,
        AutoMovieHumanFootGeometry.scale(
          t.tangent,
          AutoMovieHumanFootGeometry.dot(t.lateral, t.tangent),
        ),
      ),
    );
    const dorsal: Vec3 = AutoMovieHumanFootGeometry.cross(t.tangent, lateral);
    const up: Vec3 = dorsal[1] >= 0
      ? dorsal
      : AutoMovieHumanFootGeometry.scale(dorsal, -1);
    const across: Vec3 = AutoMovieHumanFootGeometry.cross(up, t.tangent);
    const side: Vec3 =
      AutoMovieHumanFootGeometry.dot(across, lateral) >= 0
        ? across
        : AutoMovieHumanFootGeometry.scale(across, -1);
    function ringAt(s: number): Vec3[] {
      const c: Vec3 = AutoMovieHumanFootGeometry.plus(
        t.head,
        AutoMovieHumanFootGeometry.scale(t.tangent, s),
      );
      const size: [number, number, number] = t.size(s);

      return AutoMovieHumanFootToeSection.of(
        size[0],
        size[1],
        size[2],
        t.order,
      ).map(
        (q: AutoMovieVector2Tuple): Vec3 =>
          AutoMovieHumanFootGeometry.plus(c, AutoMovieHumanFootGeometry.plus(AutoMovieHumanFootGeometry.scale(side, q[0]), AutoMovieHumanFootGeometry.scale(up, q[1]))),
      );
    }
    const normal: Vec3 = AutoMovieHumanFootGeometry.scale(t.tangent, -1);
    function frameAt(s: number): IAutoMovieLoftSectionFrame {
      return AutoMovieHumanLimbFrame.frame(
        AutoMovieHumanFootGeometry.plus(
          t.head,
          AutoMovieHumanFootGeometry.scale(t.tangent, s),
        ),
        normal,
        up,
      );
    }
    function sample(
      s: number,
      station: number,
    ): IAutoMovieHumanLimbFrame.ISample {
      return AutoMovieHumanFootReflection.sample(
        { station, frame: frameAt(s), ring: ringAt(s) },
        sign,
      );
    }

    // Layers from the tip up; each one's slopes by a central difference of
    // the section's own construction over a short step along the line.
    const kept: number[] = AutoMovieHumanFootToeStations.of(t, t.sections);
    const layers: IAutoMovieLoftChain.ILayer[] = [...kept]
      .reverse()
      .map((s: number): IAutoMovieLoftChain.ILayer => {
        const station: number = t.cap - s;
        const here: IAutoMovieHumanLimbFrame.ISample = sample(s, station);
        const before: IAutoMovieHumanLimbFrame.ISample =
          s + SLOPE_STEP <= t.cap
            ? sample(s + SLOPE_STEP, station - SLOPE_STEP)
            : here;
        const after: IAutoMovieHumanLimbFrame.ISample = sample(
          s - SLOPE_STEP,
          station + SLOPE_STEP,
        );

        return AutoMovieHumanLimbFrame.layer(here, before, after, t.order);
      });

    return AutoMovieEngineSeamStation.continuous({
      name,
      basis: "spline",
      order: t.order,
      samples: t.order,
      rule: "polar",
      layers,
    });
  }

  /**
   * A toe's nail plate on its chain: the chain's station is the length back
   * from the cap, and the plate lies on the section's dorsal side, its `up`.
   *
   * @param t The toe's span.
   * @param name The toe chain's name for the side.
   * @param sign 1 for the left side, -1 for the right.
   */
  export function nail(
    t: IAutoMovieHumanFootToeSpan.IToe,
    name: string,
    sign: 1 | -1,
  ): IAutoMovieHumanNailWindow {
    const lateral: Vec3 = AutoMovieHumanFootGeometry.unit(
      AutoMovieHumanFootGeometry.sub(
        t.lateral,
        AutoMovieHumanFootGeometry.scale(
          t.tangent,
          AutoMovieHumanFootGeometry.dot(t.lateral, t.tangent),
        ),
      ),
    );
    const dorsal: Vec3 = AutoMovieHumanFootGeometry.cross(t.tangent, lateral);
    const up: Vec3 = dorsal[1] >= 0
      ? dorsal
      : AutoMovieHumanFootGeometry.scale(dorsal, -1);
    return {
      chain: name,
      root: t.cap - t.nail.root,
      edge: Math.max(0, t.cap - t.nail.edge),
      width: t.nail.width,
      dorsal: AutoMovieHumanFootGeometry.sided(up, sign),
    };
  }
}

type Vec3 = AutoMovieVector3Tuple;

/*
 * Length step of a toe's layers' slopes, mm.
 */
const SLOPE_STEP: number = 0.05;
