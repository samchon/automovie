import {
  AutoMovieEngineLoftViewFullSource,
  AutoMovieEngineNaturalSpline,
  AutoMovieEngineConstructionPortCurve,
} from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionPortLoop,
  IAutoMovieHumanF1,
  IAutoMovieLoftRelief,
  IAutoMovieLoftViewFullSource,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { AutoMovieHumanSegmentFrame } from "./AutoMovieHumanSegmentFrame";

/**
 * How the breast's projection
 * (`IAutoMovieHumanF1NativeLaw.IFields.breastProjection`) enters f1: as one
 * axial scale of the whole mound about the chest wall, `p -> p + (lambda - 1)
 * h(p) a`, with `a` the breast's path direction, `h` a point's height along
 * it over the chest wall's foot, and `lambda` the projection's ratio to f1's.
 *
 * F1's mound is drawn by two owners: the breast's family from its port loop
 * outward, and the trunk's wall round the loop, whose tape hull carries the
 * mound's upper pole and flanks up to the loop. A projection that scaled the
 * breast's family alone stood its foot off the wall it leaves: at 1.3 times, a
 * disc's rim round the upper pole and a crease down its side. So both owners
 * take the same scale. The breast's family takes it as its path's axial scale
 * about the chest wall's foot (`AutoMovieHumanNativeProjectionPath`, its
 * `origin`). The trunk takes it as a relief along `a` of height `(lambda - 1) w
 * h` (`reliefs`), where `w` is 1 on and inside the port loop and falls to 0 by
 * the quintic smoothstep over `MARGIN` of the loop's own radius outside it. At
 * the loop both owners move every point alike, so the band between them is laid
 * between surfaces that moved together.
 *
 * The chest wall's foot is the loop's point lowest along `a`, so `h` is
 * nonnegative on the loop. A scale keeps the base where the chest sets it and
 * changes the depth: breast width follows the under-bust girth and depth
 * follows the cup (Zheng, Yu and Fan 2010, read in full;
 * `AutoMovieHumanMoundLaw`). An affine scale keeps the sign of every curvature
 * along `a`, so the mound's convex and concave runs stay as f1 drew them. The
 * plane through the foot square to `a` stands for the bare chest wall. The wall
 * is curved, so a point inside the loop moves a few millimetres more than over
 * a curved wall would give, smoothly. Provisional, for the cross-person
 * campaign (#3205).
 */
export namespace AutoMovieHumanF1BreastProjection {
  /**
   * How far outside the port loop the trunk's move fades, as a share of the
   * loop's own radius at each clock: 28 mm along the station.
   */
  export const MARGIN: number = 0.5;

  /**
   * One side's unit field: the relief at `lambda - 1 = 1`, in f1's frame, and
   * the path station of the chest wall's foot.
   */
  export interface IPrepared {
    /**
     * The breast path's station of the chest wall's foot, mm from its first
     * centre: the projection's scale origin.
     */
    origin: number;

    /**
     * The height over the foot of the loop's first column, the breast root's
     * anchor, mm. The root law moves the breast by the trunk's move at its
     * anchor (`AutoMovieHumanF1NativeRootLaw.prepare`), which holds the
     * relief's `(lambda - 1) anchor` along `a`; the breast's own scale takes it
     * back out (`shift`), or the breast is carried by the mound's scale twice.
     */
    anchor: number;

    /**
     * The trunk's reliefs at a unit change, the +Z side's and its mirror's,
     * with f1's directions.
     */
    nets: IAutoMovieLoftRelief[];
  }

  /**
   * Read the chest wall's foot and the trunk's unit field once from f1's
   * original sources.
   *
   * @param original F1's reference assembly.
   * @param originals F1's original native sources, by family name.
   * @returns The prepared origin and unit nets.
   */
  export function prepare(
    original: IAutoMovieHumanF1.IAssembly,
    originals: ReadonlyMap<string, IAutoMovieViewPart>,
  ): IPrepared {
    const cached: IPrepared | undefined = CACHE.get(originals);
    if (cached !== undefined) return cached;
    const trunk: IAutoMovieViewPart | undefined = originals.get(
      original.body.trunk.name,
    );
    if (trunk === undefined)
      throw new Error(
        "breast projection: f1's original trunk source is absent",
      );
    const reader: IAutoMovieLoftViewFullSource.IReader = AutoMovieEngineLoftViewFullSource.create(trunk);
    // The breast's path runs from its root on the chest wall to its tip.
    const centres: AutoMovieVector3Tuple[] = original.body.breast.centres;
    if (centres.length < 2)
      throw new Error(
        "breast projection: f1's breast path has fewer than two centres",
      );
    const root: AutoMovieVector3Tuple = centres[0]!;
    const tip: AutoMovieVector3Tuple = centres[1]!;
    const a: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.unit(AutoMovieHumanSegmentFrame.sub(tip, root));
    function height(s: number, t: number): number {
      return AutoMovieHumanSegmentFrame.dot(AutoMovieHumanSegmentFrame.sub(reader.point(s, t) as AutoMovieVector3Tuple, root), a);
    }
    const loop: IAutoMovieConstructionPortLoop = original.roots.breast[0];
    const count: number | undefined = loop.shape?.length;
    if (count === undefined)
      throw new Error(
        "breast projection: f1's breast loop has no column shares",
      );
    const origin: number = Math.min(
      ...AutoMovieEngineConstructionPortCurve.chart(loop, count).addresses.map(
        ([s, t]: [number, number]): number => height(s, t),
      ),
    );
    const weight: (s: number, t: number) => number = window(loop);
    const left: IAutoMovieLoftRelief = net(
      "trunk.breast.projection",
      loop,
      (s: number, t: number): number => {
        const w: number = weight(s, t);
        return w === 0 ? 0 : w * (height(s, t) - origin);
      },
    );
    left.axis = [a[0], a[1], a[2]];
    // The trunk is bilateral: the mirror's height at phase -t is the +Z side's at t, cast along `a` reflected in the median plane.
    const right: IAutoMovieLoftRelief = mirror(
      left,
      "trunk.breast.projection.twin",
    );
    const first: [number, number] = AutoMovieEngineConstructionPortCurve.chart(loop, count).addresses[0]!;
    const prepared: IPrepared = {
      origin,
      anchor: height(first[0], first[1]) - origin,
      nets: [left, right],
    };
    CACHE.set(originals, prepared);
    return prepared;
  }

  /**
   * The trunk's reliefs at a person's projection.
   *
   * @param prepared The unit field.
   * @param lambda The projection's ratio to f1's.
   * @param axis The breast's path direction at the person, +Z side; the
   *   mirror's is its reflection.
   * @returns The two reliefs, or none at f1's projection.
   */
  export function reliefs(
    prepared: IPrepared,
    lambda: number,
    axis: AutoMovieVector3Tuple,
  ): IAutoMovieLoftRelief[] {
    if (lambda === 1) return [];
    const a: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.unit(axis);
    return prepared.nets.map(
      (net: IAutoMovieLoftRelief, k: number): IAutoMovieLoftRelief => ({
        ...net,
        axis: k === 0 ? [a[0], a[1], a[2]] : [a[0], a[1], -a[2]],
        heights: net.heights.map((h: number): number => h * (lambda - 1)),
      }),
    );
  }

  /**
   * The world shift the breast's own scale takes, so the root law's move at its
   * anchor does not carry the trunk's relief a second time.
   *
   * @param prepared The unit field.
   * @param lambda The projection's ratio to f1's.
   * @param axis The breast's path direction at the person.
   * @returns The shift, mm; zero at f1's projection.
   */
  export function shift(
    prepared: IPrepared,
    lambda: number,
    axis: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return lambda === 1
      ? [0, 0, 0]
      : AutoMovieHumanSegmentFrame.scale(AutoMovieHumanSegmentFrame.unit(axis), -(lambda - 1) * prepared.anchor);
  }

  /** Control spacing of the nets along the station, mm. */
  const NET_MM: number = 4;

  /** Control spacing of the nets along the phase, radians. */
  const NET_RAD: number = 0.03;

  /** One preparation per original bank. */
  const CACHE: WeakMap<
    ReadonlyMap<string, IAutoMovieViewPart>,
    IPrepared
  > = new WeakMap();

  /*
   * The loop's fade on the trunk's chart: 1 on and inside the loop, 0 beyond `1 + MARGIN` of its radius at each clock, the quintic
   * smoothstep between, C2 since the loop's radius is the periodic cubic through its column shares.
   */
  function window(
    loop: IAutoMovieConstructionPortLoop,
  ): (s: number, t: number) => number {
    const s0: number = loop.centre.station * 1000;
    const t0: number = loop.centre.phase;
    const as: number = loop.semi.stationMetres * 1000;
    const at: number = loop.sense * loop.semi.phaseRadians;
    const share: (c: number) => number =
      loop.shape === undefined ? (): number => 1 : AutoMovieEngineNaturalSpline.periodic(loop.shape);
    return (s: number, t: number): number => {
      const x: number = (s - s0) / as;
      const y: number = (t - t0) / at;
      const rho: number = Math.hypot(x, y) / share(Math.atan2(y, x));
      if (rho <= 1) return 1;
      if (rho >= 1 + MARGIN) return 0;
      const u: number = (rho - 1) / MARGIN;
      return 1 - u * u * u * (10 + u * (-15 + 6 * u));
    };
  }

  /*
   * A relief net over the loop's window grown by the margin and three controls, each control the cubic quasi-interpolant of the field
   * at its Greville point and its neighbours, `(-f(k - 1) + 8 f(k) - f(k + 1)) / 6`, the three outer rings zero.
   */
  function net(
    name: string,
    loop: IAutoMovieConstructionPortLoop,
    field: (s: number, t: number) => number,
  ): IAutoMovieLoftRelief {
    const most: number = Math.max(...(loop.shape ?? [1])) * (1 + MARGIN);
    const s0: number = loop.centre.station * 1000;
    const t0: number = loop.centre.phase;
    const ds: number = loop.semi.stationMetres * 1000 * most;
    const dt: number = loop.semi.phaseRadians * most;
    const stations: IAutoMovieLoftRelief.IRange = {
      start: s0 - ds - 3 * NET_MM,
      end: s0 + ds + 3 * NET_MM,
    };
    const phases: IAutoMovieLoftRelief.IRange = {
      start: t0 - dt - 3 * NET_RAD,
      end: t0 + dt + 3 * NET_RAD,
    };
    const rows: number =
      Math.ceil((stations.end - stations.start) / NET_MM) + 3;
    const columns: number =
      Math.ceil((phases.end - phases.start) / NET_RAD) + 3;
    function at(k: number, l: number): number {
      return field(
        stations.start +
          ((k - 1) / (rows - 3)) * (stations.end - stations.start),
        phases.start + ((l - 1) / (columns - 3)) * (phases.end - phases.start),
      );
    }
    const weights: readonly number[] = [-1 / 6, 8 / 6, -1 / 6];
    const heights: number[] = [];
    for (let k: number = 0; k < rows; ++k)
      for (let l: number = 0; l < columns; ++l) {
        if (k < 3 || l < 3 || k >= rows - 3 || l >= columns - 3) {
          heights.push(0);
          continue;
        }
        let h: number = 0;
        for (let i: number = -1; i <= 1; ++i)
          for (let j: number = -1; j <= 1; ++j)
            h += weights[i + 1]! * weights[j + 1]! * at(k + i, l + j);
        heights.push(h);
      }
    return { name, stations, phases, axis: [1, 0, 0], rows, columns, heights };
  }

  /*
   * The relief's reflection in the median plane: phases negated, so columns run in reverse, and the axis's z negated.
   */
  function mirror(
    net: IAutoMovieLoftRelief,
    name: string,
  ): IAutoMovieLoftRelief {
    const heights: number[] = [];
    for (let k: number = 0; k < net.rows; ++k)
      for (let l: number = 0; l < net.columns; ++l)
        heights.push(net.heights[k * net.columns + (net.columns - 1 - l)]!);
    return {
      ...net,
      name,
      phases: { start: -net.phases.end, end: -net.phases.start },
      axis: [net.axis[0], net.axis[1], -net.axis[2]],
      heights,
    };
  }
}
