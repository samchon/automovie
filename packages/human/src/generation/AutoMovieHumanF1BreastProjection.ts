import {
  AutoMovieEngineConstructionPortCurve,
  AutoMovieEngineEnvelope,
  AutoMovieEngineLoftViewFullSource,
  AutoMovieEngineNaturalSpline,
} from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionPortLoop,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanF1,
  IAutoMovieLoftRelief,
  IAutoMovieLoftViewFullSource,
  IAutoMovieSolidSurface,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { AutoMovieHumanSegmentFrame } from "./AutoMovieHumanSegmentFrame";

const smoother = AutoMovieEngineEnvelope.prepareSmoother();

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
    const trunk: IAutoMovieViewPart | undefined = originals.get(
      original.body.trunk.name,
    );
    if (trunk === undefined)
      throw new Error(
        "breast projection: f1's original trunk source is absent",
      );
    const reader: IAutoMovieLoftViewFullSource.IReader = AutoMovieEngineLoftViewFullSource.create(
      trunk,
    );
    // The breast's path runs from its root on the chest wall to its tip.
    const centres: AutoMovieVector3Tuple[] = original.body.breast.centres;
    if (centres.length < 2)
      throw new Error(
        "breast projection: f1's breast path has fewer than two centres",
      );
    const root: AutoMovieVector3Tuple = centres[0]!;
    const tip: AutoMovieVector3Tuple = centres[1]!;
    const a: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.unit(
      AutoMovieHumanSegmentFrame.sub(tip, root),
    );
    function height(s: number, t: number): number {
      return AutoMovieHumanSegmentFrame.dot(
        AutoMovieHumanSegmentFrame.sub(
          reader.point(s, t) as AutoMovieVector3Tuple,
          root,
        ),
        a,
      );
    }
    const loop: IAutoMovieConstructionPortLoop = original.roots.breast[0];
    const count: number | undefined = loop.shape?.length;
    if (count === undefined)
      throw new Error(
        "breast projection: f1's breast loop has no column shares",
      );
    const { addresses } = AutoMovieEngineConstructionPortCurve.chart(
      loop,
      count,
    );
    const heights: number[] = addresses.map(
      ([s, t]: [number, number]): number => height(s, t),
    );
    const origin: number = Math.min(...heights);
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
    return {
      origin,
      anchor: heights[0]! - origin,
      nets: [left, right],
    };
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

  /** The source changes that keep the mammary attachment on the chest wall. */
  export interface IAttachmentPlan {
    /** Advance at the receiving rail along the unchanged mound course, mm. */
    advance: number;
    /** Bilateral wall controls on the current host chart. */
    wall: IAutoMovieLoftRelief[];
  }

  /** Read the actual chord changes and distribute them across the two owners. */
  export function attachment(
    original: IAttachment,
    current: IAttachment,
    underbust: number,
  ): IAttachmentPlan {
    const count: number = current.loop.shape?.length ?? 0;
    const empty: IAttachmentPlan = { advance: 0, wall: [] };
    if (count === 0 || original.loop.shape?.length !== count) return empty;
    const prior: AutoMovieVector3Tuple[] | null = chords(original, count);
    const next: AutoMovieVector3Tuple[] | null = chords(current, count);
    if (prior === null || next === null) return empty;
    const frame = current.breast.axis.at(current.breast.stations[0]!);
    const axis: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.unit(
      AutoMovieHumanSegmentFrame.cross(frame.v, frame.u),
    );
    const reach: number[] = next.map((chord): number =>
      AutoMovieHumanSegmentFrame.dot(chord, axis),
    );
    const delta: number[] = next.map((chord, k): number =>
      AutoMovieHumanSegmentFrame.dot(
        AutoMovieHumanSegmentFrame.sub(chord, prior[k]!),
        axis,
      ),
    );
    const low: number = Math.min(...delta);
    const high: number = Math.max(...delta);
    const baseline: number = Math.max(
      ...prior.map((chord): number => Math.hypot(...chord)),
    );
    // Reversed axial chords bury the mound. Very long forward chords leave a
    // lip whose load also needs to be shared by the two existing owners.
    const severity: number = Math.max(-Math.min(...reach), high - 2 * baseline);
    const share: number = baseline > 0 ? smoother(severity / baseline) : 0;
    const span: number =
      current.breast.stations.at(-1)! - current.breast.stations[0]! - current.rail;
    const advance: number = share * Math.max(-(high + low) / 2, -span / 2);
    const residual: number[] = delta.map((value): number =>
      share === 0 ? Math.max(0, value) : value + advance,
    );
    if (residual.every((value: number): boolean => value === 0))
      return { advance, wall: [] };

    const { loop } = current;
    const height: (phase: number) => number = AutoMovieEngineNaturalSpline.periodic(
      residual,
    );
    const margin: number = MARGIN + 0.4 * share;
    const fade: (s: number, t: number) => number = window(loop, margin);
    const s0: number = loop.centre.station * 1000;
    const ds: number = loop.semi.stationMetres * 1000;
    const dt: number = loop.sense * loop.semi.phaseRadians;
    const relief: IAutoMovieLoftRelief = net(
      "trunk.mammary.wall",
      loop,
      (s: number, t: number): number => {
        const x: number = (s - s0) / ds;
        const y: number = (t - loop.centre.phase) / dt;
        const radius: number = Math.hypot(x, y);
        const phase: number = Math.atan2(y, x);
        // Fade inside the discarded footprint and toward the lower fold.
        const inner: number = smoother((radius - 0.25) / 0.4);
        const upper: number = smoother((Math.cos(phase) + 0.48) / 0.65);
        const shift: number = height(phase);
        const lower: number = shift < 0 ? 0.8 * share : 0;
        const fold: number = lower + (1 - lower) * upper;
        const floor: number = share === 0 ? 1 : smoother((s - underbust) / 19);
        return fade(s, t) * inner * fold * shift * floor;
      },
      margin,
      share === 0 ? -Infinity : underbust,
    );
    relief.axis = axis;
    return { advance, wall: [relief, mirror(relief, relief.name + ".twin")] };
  }

  /** Carry the native mound, including its sampled and reflected sources. */
  export function place(
    family: IAutoMovieHumanConicLoft.IFamily,
    rail: number,
    advance: number,
  ): IAutoMovieHumanConicLoft.IFamily {
    if (advance === 0) return family;
    const native: IAutoMovieHumanConicLoft.INative | undefined = family.native;
    if (native === undefined)
      throw new Error("mammary attachment requires the native mound source");
    return {
      ...family,
      native: {
        axis: native.axis,
        source: (owner) =>
          carry(native.source({ ...owner, native }), rail, advance),
        part: (owner, stations) =>
          carry(native.part({ ...owner, native }, stations), rail, advance),
        mirror: (owner, name) =>
          place(native.mirror({ ...owner, native }, name), rail, advance),
      },
    };
  }

  /** The measured chest and mound sources at one mammary port. */
  export interface IAttachment {
    /** Actual conic source of the chest. */
    trunk: IAutoMovieViewPart;
    /** Actual conic source of the left mound. */
    breast: IAutoMovieViewPart;
    /** Host loop in the trunk's station and phase chart. */
    loop: IAutoMovieConstructionPortLoop;
    /** Distance from the breast's first station to its rail, millimetres. */
    rail: number;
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
      : AutoMovieHumanSegmentFrame.scale(
          AutoMovieHumanSegmentFrame.unit(axis),
          -(lambda - 1) * prepared.anchor,
        );
  }

  function carry(
    part: IAutoMovieViewPart,
    rail: number,
    advance: number,
  ): IAutoMovieViewPart {
    if (advance > 0) return advanceStations(part, advance);

    const first: number = part.stations[0]!;
    const root: number = first + rail;
    const hold: number = root + 0.72 * (part.stations.at(-1)! - root);
    const pitch: number = 2;
    const spans: number = Math.ceil((hold - first) / pitch) + 4;
    const rows: number = spans + 3;
    const start: number = hold - spans * pitch;
    const frame = part.axis.at(root);
    const axis: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.unit(
      AutoMovieHumanSegmentFrame.cross(frame.v, frame.u),
    );
    const gain: number = advance * (pitch / (hold - root)) ** 3;
    // Two opposite periodic cubic windows add to one around the section.
    // The station controls reproduce the cubic carry and its two vanishing jets.
    const angular: readonly number[] = [0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0];
    const heights: number[] = Array.from({ length: rows }, (_, k): number[] => {
      const i: number = spans - k + 1;
      const value: number = k < 3 || k >= rows - 3 ? 0 : gain * (i ** 3 - i);
      return angular.map((weight): number => value * weight);
    }).flat();
    const reliefs: IAutoMovieLoftRelief[] = [0, Math.PI].map(
      (phase, k): IAutoMovieLoftRelief => ({
        name: `${part.name}.proximal.${k}`,
        stations: { start, end: hold },
        phases: { start: phase, end: phase },
        axis,
        rows,
        columns: angular.length,
        heights,
      }),
    );
    return { ...part, reliefs: [...(part.reliefs ?? []), ...reliefs] };
  }

  // Translate material addresses on the unchanged course. In particular, a
  // pole parameter must advance with its scalar knots and declared pole.
  function advanceStations(
    part: IAutoMovieViewPart,
    advance: number,
  ): IAutoMovieViewPart {
    function outline(
      line: IAutoMovieViewPart.IOutline,
    ): IAutoMovieViewPart.IOutline {
      const p = line.parameter;
      const parameter = p === undefined
        ? undefined
        : p.type === "root"
          ? { ...p, pole: p.pole + advance }
          : { ...p, bottom: p.bottom + advance, top: p.top + advance };
      return {
        ...line,
        parameter,
        knots: line.knots.map((knot) => ({
          ...knot,
          station: knot.station + advance,
        })),
      };
    }
    function pair(view: IAutoMovieViewPart.IPair): IAutoMovieViewPart.IPair {
      return {
        positive: outline(view.positive),
        negative: outline(view.negative),
      };
    }
    function quarters<T, U>(
      values: IAutoMovieViewPart.IQuarters<T>,
      map: (value: T) => U,
    ): IAutoMovieViewPart.IQuarters<U> {
      return [map(values[0]), map(values[1]), map(values[2]), map(values[3])];
    }
    function split(piece: IAutoMovieViewPart.ISplit): IAutoMovieViewPart.ISplit {
      return {
        u: outline(piece.u),
        v: outline(piece.v),
        angle: outline(piece.angle),
        shoulder: outline(piece.shoulder),
      };
    }
    const owner = part.fullness;
    if (owner.kind !== "top")
      throw new Error("mammary attachment requires the native conic outlines");
    return {
      ...part,
      stations: part.stations.map((station) => station + advance),
      front: pair(part.front),
      side: pair(part.side),
      fullness: {
        ...owner,
        shoulders: quarters(owner.shoulders, outline),
        touch: owner.touch && quarters(owner.touch, outline),
        splits: owner.splits && quarters(owner.splits, split),
        pieces:
          owner.pieces && quarters(owner.pieces, (pieces) => pieces.map(split)),
      },
      reliefs: part.reliefs?.map((relief) => ({
        ...relief,
        stations: {
          start: relief.stations.start + advance,
          end: relief.stations.end + advance,
        },
      })),
    };
  }

  /** Read the same angular correspondence as the mammary port. */
  function chords(
    attachment: IAttachment,
    count: number,
  ): AutoMovieVector3Tuple[] | null {
    const { trunk, breast, loop, rail } = attachment;
    const chest: IAutoMovieLoftViewFullSource.IReader = AutoMovieEngineLoftViewFullSource.create(
      trunk,
    );
    const mound: IAutoMovieLoftViewFullSource.IReader = AutoMovieEngineLoftViewFullSource.create(
      breast,
    );
    const station: number = mound.domain[0] + rail;
    const ring: (phase: number) => AutoMovieVector3Tuple = mound.pointAt(
      station,
    );
    const skin: AutoMovieVector3Tuple[] = AutoMovieEngineConstructionPortCurve.chart(loop, count).addresses.map(
      ([s, t]): AutoMovieVector3Tuple => chest.point(s, t),
    );
    const surface: IAutoMovieSolidSurface = {
      name: breast.name,
      orientation: 1,
      point: (s: number, t: number): AutoMovieVector3Tuple =>
        s === station ? ring(t) : mound.point(s, t),
      jet: mound.jet,
    };
    const phases = AutoMovieEngineConstructionPortCurve.correspondence(
      { surface, station, into: 1 },
      skin,
      "angle",
    );
    return phases.success
      ? skin.map((p, k): AutoMovieVector3Tuple =>
          AutoMovieHumanSegmentFrame.sub(ring(phases.value[k]!), p),
        )
      : null;
  }

  /** Control spacing of the nets along the station, mm. */
  const NET_MM: number = 4;

  /** Control spacing of the nets along the phase, radians. */
  const NET_RAD: number = 0.03;

  /*
   * The loop's fade on the trunk's chart: 1 on and inside the loop, 0 beyond `1 + MARGIN` of its radius at each clock, the quintic
   * smoothstep between, C2 since the loop's radius is the periodic cubic through its column shares.
   */
  function window(
    loop: IAutoMovieConstructionPortLoop,
    margin: number = MARGIN,
  ): (s: number, t: number) => number {
    const s0: number = loop.centre.station * 1000;
    const t0: number = loop.centre.phase;
    const as: number = loop.semi.stationMetres * 1000;
    const at: number = loop.sense * loop.semi.phaseRadians;
    const share: (c: number) => number =
      loop.shape === undefined
        ? (): number => 1
        : AutoMovieEngineNaturalSpline.periodic(loop.shape);
    return (s: number, t: number): number => {
      const x: number = (s - s0) / as;
      const y: number = (t - t0) / at;
      const rho: number = Math.hypot(x, y) / share(Math.atan2(y, x));
      if (rho <= 1) return 1;
      if (rho >= 1 + margin) return 0;
      return 1 - smoother((rho - 1) / margin);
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
    margin: number = MARGIN,
    floor: number = -Infinity,
  ): IAutoMovieLoftRelief {
    const most: number = Math.max(...(loop.shape ?? [1])) * (1 + margin);
    const s0: number = loop.centre.station * 1000;
    const t0: number = loop.centre.phase;
    const ds: number = loop.semi.stationMetres * 1000 * most;
    const dt: number = loop.semi.phaseRadians * most;
    const stations: IAutoMovieLoftRelief.IRange = {
      start: Math.max(floor, s0 - ds - 3 * NET_MM),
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
