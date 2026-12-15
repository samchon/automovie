import {
  AutoMovieCoreLoftFrameSource,
  AutoMovieCoreLoftSectionSource,
  AutoMovieCoreLoftViewSource,
  AutoMovieCoreViewChain,
  AutoMovieCoreViewLoft,
} from "@automovie/core";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieConstructionJoin,
  IAutoMovieConstructionNode,
  IAutoMovieConstructionSeed,
  IAutoMovieConstructionWidth,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanConicSection,
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionFrame,
  IAutoMovieLoftViewSource,
  IAutoMovieViewAxis,
  IAutoMovieViewLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";

import type { IHumanConicLoftResolver } from "../../internal/conic/conic-loft/IHumanConicLoftResolver";
import { humanConicLoftResolver } from "../../internal/conic/conic-loft/humanConicLoftResolver";
import { AutoMovieHumanConicLoft } from "../body/surface/AutoMovieHumanConicLoft";
import { AutoMovieHumanConicSection } from "../body/surface/AutoMovieHumanConicSection";
import type { IHumanConstructionPhaseTimer } from "./IHumanConstructionPhaseTimer";
import type { IHumanSplineRingSampler } from "../body/surface/IHumanSplineRingSampler";
import { prepareHumanSplineRingSampler } from "../body/surface/prepareHumanSplineRingSampler";
import { sampleHumanConicRing } from "../body/surface/sampleHumanConicRing";

/**
 * A part that leaves another part's end: both lofts run past each other and the
 * engine merges them along the curve where they cross, under a G2 blend.
 *
 * The parent's own family closes as a dome past the last place its skin shows
 * (`IFamily.tips`): a palm between the fingers, a forefoot between the toes. Each child is lofted
 * back along its own bone into the parent and closes there (`extend`). The
 * dome's skin left between two children is the web, and the blend round each
 * child is its knuckle, its side of the web and its flexion crease (`merge`).
 * Nothing else is authored: a web's depth is the dome's height between its two
 * digits, and it moves with either of them.
 *
 * The same three steps build a hand's fingers, a foot's toes and a thumb on its
 * hand. HM08, the base mesh MakeHuman and MPFB2 share, draws the same
 * arrangement as quads: the lines of a digit's back and of its pulp run on into
 * its limb, and the lines of its two sides turn back in the web to its
 * neighbour. Here the first pair crosses the blend and the second lies on the
 * dome.
 */
export namespace AutoMovieHumanRootMerge {
  /** A child's end inside its parent. */
  export interface IRoot {
    /**
     * The station the child's own sections are carried back to, mm: before its
     * first knot, beside its joint with the parent.
     */
    station: number;

    /**
     * The reaches of the section there as shares of the child's first section's:
     * toward `+u`, `+v`, `-u` and `-v`. Under 1 the side dives under the
     * parent's skin.
     */
    reach: [number, number, number, number];

    /** How far behind that station the buried end closes, mm. */
    bury: number;
  }

  /**
   * Where a side of one of a child's sections stands against its parent's skin:
   * a child that lies along its parent crosses it almost tangentially, and a
   * section stored as its own size stands proud of one person's parent and
   * under another's.
   */
  export interface IPlace {
    /** The section, by its knot of the extended child (`extend`). */
    knot: number;

    /** The side: 0 to 3 toward `+u`, `+v`, `-u` and `-v`. */
    side: 0 | 1 | 2 | 3;

    /** How far that side's extreme stands outside the parent's skin, mm. */
    proud: number;

    /**
     * Whether the place is the middle of the arc after that side instead of its
     * extreme. The arc's shoulder is then solved, within `ARC_SHOULDER`, on a
     * section whose quarters are single arcs.
     */
    arc?: boolean;
  }

  /**
   * The child with the named extremes moved along their own rays from the
   * child's path, each until it stands its distance outside the parent.
   *
   * The parent is read as its own lofted wall, one ring a millimetre, cast
   * against as triangles. Where a ray meets the parent nowhere, past its end,
   * the section keeps its own size.
   */
  export function register(
    child: IAutoMovieHumanConicLoft.IFamily,
    parent: IAutoMovieHumanConicLoft.IFamily,
    places: readonly IPlace[],
    resolver?: IHumanConicLoftResolver,
    phaseTimer?: IHumanConstructionPhaseTimer,
  ): IAutoMovieHumanConicLoft.IFamily {
    if (places.length === 0) return child;
    const axis: IAutoMovieViewAxis.IAxis = AutoMovieHumanConicLoft.axis(child);
    const cast: Cast = caster(
      parent,
      places.map(
        ({ knot }: IPlace): readonly number[] => axis.at(child.knots[knot]!).origin,
      ),
      resolver,
      phaseTimer,
    );
    const at: number[] = AutoMovieHumanConicSection.offsets(child.layout).at;
    const extremes: number[] = child.layout.anchors.flatMap(
      (anchor: IAutoMovieHumanConicSection.IAnchor, k: number): number[] =>
        anchor.kind === "u" || anchor.kind === "v" ? [k] : [],
    );
    const values: number[][] = child.values.map((row: number[]): number[] => [
      ...row,
    ]);
    for (const { knot, side, proud, arc } of places) {
      if (arc === true) {
        shoulder(
          child,
          values,
          knot,
          side,
          proud,
          axis.at(child.knots[knot]!),
          cast,
        );
        continue;
      }
      const f: number = at[extremes[side]!]!;
      const u: number = values[f]![knot]!;
      const v: number = values[f + 1]![knot]!;
      const size: number = Math.hypot(u, v);
      const frame: IAutoMovieLoftSectionFrame = axis.at(child.knots[knot]!);
      const skin: number | null = cast(frame.origin, [
        (u * frame.u[0] + v * frame.v[0]) / size,
        (u * frame.u[1] + v * frame.v[1]) / size,
        (u * frame.u[2] + v * frame.v[2]) / size,
      ]);
      if (skin === null) continue;
      values[f]![knot] = (u * (skin + proud)) / size;
      values[f + 1]![knot] = (v * (skin + proud)) / size;
    }
    return { ...child, values };
  }

  /**
   * The child carried back along its own path into the parent and closed
   * there.
   */
  export function extend(
    family: IAutoMovieHumanConicLoft.IFamily,
    root: IRoot,
  ): IAutoMovieHumanConicLoft.IFamily {
    const at: number[] = AutoMovieHumanConicSection.offsets(family.layout).at;
    const share: Map<number, number> = new Map();
    let quarter: number = 0;
    family.layout.anchors.forEach(
      (anchor: IAutoMovieHumanConicSection.IAnchor, k: number): void => {
        if (anchor.kind !== "u" && anchor.kind !== "v") return;
        share.set(
          anchor.kind === "u" ? at[k]! : at[k]! + 1,
          root.reach[quarter]!,
        );
        ++quarter;
      },
    );
    return {
      ...family,
      knots: [root.station, ...family.knots],
      values: family.values.map((row: number[], k: number): number[] => [
        row[0]! * (share.get(k) ?? 1),
        ...row,
      ]),
      tips: [
        {
          from: root.station,
          tip: root.station - root.bury,
          covered: true,
          rings: RINGS,
        },
        family.tips?.[1] ?? null,
      ],
    };
  }

  /** What one merge joins. */
  export interface IMerge {
    /** The merge's name. */
    name: string;

    /** The parent's subtree. */
    host: IAutoMovieConstructionNode;

    /** The parent's face the child leaves. */
    hostFace: string;

    /** The child's leaf. */
    part: IAutoMovieConstructionNode;

    /** The child's face. */
    partFace: string;

    /**
     * The blend's greatest chord on the child, mm, at the child's phases
     * `2 pi k / n`: wide where the child runs on from its parent, as over a
     * knuckle, narrow in a web.
     */
    chords: readonly number[];

    /** Parent chords in the same units and phase convention, defaulting to `chords`. */
    hostChords?: readonly number[];

    /** The child's size against the one the chords are stated for (`size`). */
    scale: number;

    /**
     * The share of the tighter radius every chord keeps to
     * (`IAutoMovieConstructionCurvatureWidth.share`); absent, the chords stand
     * as given. A wall under fine reliefs reads its own ripple as curvature.
     */
    share?: number;

    /** Whether the child lies along its parent and crosses it nearly tangentially. */
    along: boolean;

    /** Whether the child is the reflected one, whose phases run the other way. */
    mirrored: boolean;

    /** Columns round the blend; absent, a digit's 144. A multiple of 4. */
    columns?: number;

    /** Rows of the blend from rail to rail; absent, a digit's 8. */
    rows?: number;

    /**
     * Optional explicit seed overriding the default station-line search.
     * Absent, searches `SEARCH_PHASES` lines from station share `0` to
     * `SEARCH_TO`.
     */
    seed?: IAutoMovieConstructionSeed;
  }

  /** One child merged onto its parent. */
  export function merge(props: IMerge): IAutoMovieConstructionJoin {
    function widthOf(values: readonly number[]): IAutoMovieConstructionWidth {
      const n: number = values.length;
      const chords: number[] = values.map(
        (_: number, k: number): number =>
          (props.scale * values[props.mirrored ? (n - k) % n : k]!) / 1000,
      );
      return props.share === undefined
        ? { type: "chords", values: chords, clock: "phase" }
        : {
            type: "curvature",
            share: props.share,
            cap: Math.max(...chords),
            caps: chords,
            clock: "phase",
            end: null,
          };
    }
    const width: IAutoMovieConstructionWidth = widthOf(props.chords);
    return {
      type: "join",
      kind: "merge",
      name: props.name,
      host: props.host,
      part: props.part,
      seed: props.seed ?? {
        type: "search",
        partFace: props.partFace,
        hostFace: props.hostFace,
        phase: 0,
        phases: SEARCH_PHASES,
        from: 0,
        to: SEARCH_TO,
      },
      // A child that lies along its parent crosses it in a curve that turns back in the child's phase, where no phase has one crossing: it
      // is marched by its own arclength, as a CAD kernel's walking intersection is (OpenCascade, `IntWalk_PWalking`).
      parameter: props.along
        ? { type: "arc", rail: "station" }
        : { type: "phase" },
      partWidth: width,
      hostWidth:
        props.hostChords === undefined ? width : widthOf(props.hostChords),
      continuity: "G2",
      count: props.columns ?? COLUMNS,
      rows: props.rows ?? ROWS,
      tolerance: TOLERANCE_M,
      grazing: GRAZING_RAD,
      clamp: true,
    };
  }

  /**
   * A child's size where it leaves its parent: the mean reach of its first
   * section's four extremes, mm.
   */
  export function size(family: IAutoMovieHumanConicLoft.IFamily): number {
    const at: number[] = AutoMovieHumanConicSection.offsets(family.layout).at;
    const reaches: number[] = family.layout.anchors.flatMap(
      (anchor: IAutoMovieHumanConicSection.IAnchor, k: number): number[] =>
        anchor.kind === "u"
          ? [Math.abs(family.values[at[k]!]![1]!)]
          : anchor.kind === "v"
            ? [Math.abs(family.values[at[k]! + 1]![1]!)]
            : [],
    );
    return (
      reaches.reduce((sum: number, r: number): number => sum + r, 0) /
      reaches.length
    );
  }

  /** Rings a buried end is meshed in. */
  const RINGS: number = 40;

  /** Columns and rows of a blend. */
  const COLUMNS: number = 144;
  const ROWS: number = 8;

  /** Station lines the seed's search walks, and the share of the child it ends at. */
  const SEARCH_PHASES: number = 16;
  const SEARCH_TO: number = 0.7;

  /** Largest gap accepted between the two surfaces at a traced point, metres. */
  const TOLERANCE_M: number = 1e-6;

  /** Least angle between the two surfaces along the crossing, radians. */
  const GRAZING_RAD: number = 0.02;

  /** The shoulder of one arc of one section, solved for where its middle stands. */
  function shoulder(
    child: IAutoMovieHumanConicLoft.IFamily,
    values: number[][],
    knot: number,
    side: number,
    proud: number,
    frame: IAutoMovieLoftSectionFrame,
    cast: Cast,
  ): void {
    const { at, shoulders }: IAutoMovieHumanConicSection.IOffsetsResult =
      AutoMovieHumanConicSection.offsets(child.layout);
    if (child.layout.anchors.length !== 4)
      throw new Error(
        "root merge: " + child.name + " has no single arc in a quarter",
      );
    const row: number = shoulders + side;
    const next: number = (side + 1) % 4;
    function angle(k: number): number {
      return Math.atan2(values[at[k]! + 1]![knot]!, values[at[k]!]![knot]!);
    }
    const from: number = angle(side);
    const span: number =
      (((angle(next) - from) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    const phase: number = from + span / 2;
    const [x, y]: number[] = [Math.cos(phase), Math.sin(phase)];
    const skin: number | null = cast(frame.origin, [
      x! * frame.u[0] + y! * frame.v[0],
      x! * frame.u[1] + y! * frame.v[1],
      x! * frame.u[2] + y! * frame.v[2],
    ]);
    if (skin === null) return;
    function reach(rho: number): number {
      const fields: number[] = values.map((r: number[]): number => r[knot]!);
      fields[row] = rho;
      return AutoMovieCoreViewChain.radius(
        AutoMovieHumanConicSection.chain(fields, child.layout),
        phase,
      );
    }
    let [low, high]: [number, number] = ARC_SHOULDER;
    for (let k: number = 0; k < 40; ++k) {
      const middle: number = (low + high) / 2;
      if (reach(middle) < skin + proud) low = middle;
      else high = middle;
    }
    values[row]![knot] = (low + high) / 2;
  }

  /** The shoulders an arc may be solved to. */
  const ARC_SHOULDER: [number, number] = [0.3, 0.62];

  /** A ray's distance to a wall, mm, or null where it meets none. */
  type Cast = (
    origin: AutoMovieVector3Tuple,
    direction: AutoMovieVector3Tuple,
  ) => number | null;

  /** The parent's wall about some points, cast against as triangles. */
  function caster(
    parent: IAutoMovieHumanConicLoft.IFamily,
    centres: readonly (readonly number[])[],
    resolver?: IHumanConicLoftResolver,
    phaseTimer?: IHumanConstructionPhaseTimer,
  ): Cast {
    function measureIf<T>(name: string, fn: () => T): T {
      return phaseTimer === undefined ? fn() : phaseTimer.measure(name, fn);
    }
    const tip: IAutoMovieHumanConicLoft.ITip | null = parent.tips?.[1] ?? null;
    const to: number = tip === null ? parent.knots.at(-1)! : tip.from;
    const from: number = Math.max(parent.knots[0]!, to - REGISTER_SPAN_MM);
    const count: number = Math.ceil(to - from);
    const stations: number[] = Array.from(
      { length: count + 1 },
      (_: unknown, k: number): number =>
        k === count ? to : from + ((to - from) * k) / count,
    );
    const dome: number[] =
      tip === null
        ? []
        : Array.from(
            { length: REGISTER_RINGS },
            (_: unknown, k: number): number =>
              tip.from + ((tip.tip - tip.from) * (k + 1)) / (REGISTER_RINGS + 1),
          );
    const allStations: number[] = [...stations, ...dome];
    const ringCount: number = allStations.length;
    const stripCount: number = Math.max(0, ringCount - 1);
    const wallCount: number = stations.length;
    type ParentRelief = NonNullable<
      IAutoMovieHumanConicLoft.IFamily["reliefs"]
    >[number];
    const reliefs: readonly ParentRelief[] = parent.reliefs ?? [];
    const reliefMargins: number[] = reliefs.map(
      (relief: ParentRelief): number => {
        let maxAbs: number = 0;
        const heights: readonly number[] = relief.heights;
        for (let h: number = 0; h < heights.length; ++h) {
          const v: number = Math.abs(heights[h]!);
          if (v > maxAbs) maxAbs = v;
        }
        return maxAbs;
      },
    );
    function reliefMarginAt(station: number): number {
      let sum: number = 0;
      for (let r: number = 0; r < reliefs.length; ++r) {
        const span: { readonly start: number; readonly end: number } =
          reliefs[r]!.stations;
        if (station >= span.start && station <= span.end)
          sum += reliefMargins[r]!;
      }
      return sum;
    }
    function hasReliefAt(station: number): boolean {
      for (let r: number = 0; r < reliefs.length; ++r) {
        const span: { readonly start: number; readonly end: number } =
          reliefs[r]!.stations;
        if (station >= span.start && station <= span.end) return true;
      }
      return false;
    }

    const activeResolver: IHumanConicLoftResolver | null =
      parent.native === undefined
        ? (resolver ?? humanConicLoftResolver(parent))
        : null;
    const frames: (IAutoMovieLoftSectionFrame | undefined)[] = new Array<
      IAutoMovieLoftSectionFrame | undefined
    >(ringCount);
    const stripBoundMinX: Float64Array = new Float64Array(stripCount);
    const stripBoundMaxX: Float64Array = new Float64Array(stripCount);
    const stripBoundMinY: Float64Array = new Float64Array(stripCount);
    const stripBoundMaxY: Float64Array = new Float64Array(stripCount);
    const stripBoundMinZ: Float64Array = new Float64Array(stripCount);
    const stripBoundMaxZ: Float64Array = new Float64Array(stripCount);
    const stripEmptyBySpan: Uint8Array = new Uint8Array(stripCount);
    measureIf("rootMerge.register.bounds", (): void => {
      const parentAxis: IAutoMovieViewAxis.IAxis =
        AutoMovieHumanConicLoft.axis(parent);
      const originsX: Float64Array = new Float64Array(ringCount);
      const originsY: Float64Array = new Float64Array(ringCount);
      const originsZ: Float64Array = new Float64Array(ringCount);
      const ringMinX: Float64Array = new Float64Array(ringCount);
      const ringMaxX: Float64Array = new Float64Array(ringCount);
      const ringMinY: Float64Array = new Float64Array(ringCount);
      const ringMaxY: Float64Array = new Float64Array(ringCount);
      const ringMinZ: Float64Array = new Float64Array(ringCount);
      const ringMaxZ: Float64Array = new Float64Array(ringCount);
      const stationRadius: Float64Array = new Float64Array(ringCount);
      const tipCentreShift: number =
        tip?.centre === undefined
          ? 0
          : Math.hypot(tip.centre[0], tip.centre[1]);
      let wallEndRadius: number = 0;
      for (let i: number = 0; i < ringCount; ++i) {
        const s: number = allStations[i]!;
        const frame: IAutoMovieLoftSectionFrame = parentAxis.at(s);
        frames[i] = frame;
        const ox: number = frame.origin[0];
        const oy: number = frame.origin[1];
        const oz: number = frame.origin[2];
        originsX[i] = ox;
        originsY[i] = oy;
        originsZ[i] = oz;
        if (activeResolver === null) {
          stationRadius[i] = Infinity;
          ringMinX[i] = -Infinity;
          ringMaxX[i] = Infinity;
          ringMinY[i] = -Infinity;
          ringMaxY[i] = Infinity;
          ringMinZ[i] = -Infinity;
          ringMaxZ[i] = Infinity;
        } else if (i < wallCount) {
          const input: {
            readonly points: readonly AutoMovieVector2Tuple[];
            readonly tangents: readonly AutoMovieVector2Tuple[];
          } = activeResolver.resolve(s).input;
          const pts: readonly AutoMovieVector2Tuple[] = input.points;
          const tans: readonly AutoMovieVector2Tuple[] = input.tangents;
          const m: number = pts.length;
          let minU: number = Infinity;
          let maxU: number = -Infinity;
          let minV: number = Infinity;
          let maxV: number = -Infinity;
          let maxPt: number = 0;
          let hullExact: boolean = m >= 2 && tans.length === m;
          for (let k: number = 0; k < m; ++k) {
            const p0: AutoMovieVector2Tuple = pts[k]!;
            const u0: number = p0[0];
            const v0: number = p0[1];
            if (u0 < minU) minU = u0;
            if (u0 > maxU) maxU = u0;
            if (v0 < minV) minV = v0;
            if (v0 > maxV) maxV = v0;
            const r: number = Math.hypot(u0, v0);
            if (r > maxPt) maxPt = r;
            if (!hullExact) continue;
            // Every rational quadratic Bézier conic arc with positive weight
            // stays strictly inside the convex hull of `(P_k, Q_k, P_{k+1})`,
            // where `Q_k` is the forward intersection of the endpoint tangents.
            const p1: AutoMovieVector2Tuple = pts[(k + 1) % m]!;
            const t0: AutoMovieVector2Tuple = tans[k]!;
            const t1: AutoMovieVector2Tuple = tans[(k + 1) % m]!;
            const det: number = t1[0] * t0[1] - t0[0] * t1[1];
            if (Math.abs(det) <= 1e-9) {
              hullExact = false;
              continue;
            }
            const du: number = p1[0] - u0;
            const dv: number = p1[1] - v0;
            const alpha: number = (dv * t1[0] - du * t1[1]) / det;
            const beta: number = (t0[0] * dv - t0[1] * du) / det;
            if (!(alpha >= 0 && beta >= 0)) {
              hullExact = false;
              continue;
            }
            const qu: number = u0 + alpha * t0[0];
            const qv: number = v0 + alpha * t0[1];
            if (qu < minU) minU = qu;
            if (qu > maxU) maxU = qu;
            if (qv < minV) minV = qv;
            if (qv > maxV) maxV = qv;
          }
          if (!hullExact) {
            const fallback: number = 2 * maxPt + 1;
            minU = -fallback;
            maxU = fallback;
            minV = -fallback;
            maxV = fallback;
          }
          const reliefMargin: number = reliefMarginAt(s);
          const padRing: number = reliefMargin + 1e-3;
          const ux: number = frame.u[0];
          const uy: number = frame.u[1];
          const uz: number = frame.u[2];
          const vx: number = frame.v[0];
          const vy: number = frame.v[1];
          const vz: number = frame.v[2];
          const uMinX: number = minU * ux;
          const uMaxX: number = maxU * ux;
          const vMinX: number = minV * vx;
          const vMaxX: number = maxV * vx;
          ringMinX[i] =
            ox +
            (uMinX < uMaxX ? uMinX : uMaxX) +
            (vMinX < vMaxX ? vMinX : vMaxX) -
            padRing;
          ringMaxX[i] =
            ox +
            (uMinX > uMaxX ? uMinX : uMaxX) +
            (vMinX > vMaxX ? vMinX : vMaxX) +
            padRing;
          const uMinY: number = minU * uy;
          const uMaxY: number = maxU * uy;
          const vMinY: number = minV * vy;
          const vMaxY: number = maxV * vy;
          ringMinY[i] =
            oy +
            (uMinY < uMaxY ? uMinY : uMaxY) +
            (vMinY < vMaxY ? vMinY : vMaxY) -
            padRing;
          ringMaxY[i] =
            oy +
            (uMinY > uMaxY ? uMinY : uMaxY) +
            (vMinY > vMaxY ? vMinY : vMaxY) +
            padRing;
          const uMinZ: number = minU * uz;
          const uMaxZ: number = maxU * uz;
          const vMinZ: number = minV * vz;
          const vMaxZ: number = maxV * vz;
          ringMinZ[i] =
            oz +
            (uMinZ < uMaxZ ? uMinZ : uMaxZ) +
            (vMinZ < vMaxZ ? vMinZ : vMaxZ) -
            padRing;
          ringMaxZ[i] =
            oz +
            (uMinZ > uMaxZ ? uMinZ : uMaxZ) +
            (vMinZ > vMaxZ ? vMinZ : vMaxZ) +
            padRing;
          const maxAbsU: number =
            Math.abs(minU) > Math.abs(maxU) ? Math.abs(minU) : Math.abs(maxU);
          const maxAbsV: number =
            Math.abs(minV) > Math.abs(maxV) ? Math.abs(minV) : Math.abs(maxV);
          const wallBound: number = Math.hypot(maxAbsU, maxAbsV);
          if (i === wallCount - 1) wallEndRadius = wallBound;
          stationRadius[i] = wallBound + padRing;
        } else {
          const domeR: number =
            wallEndRadius + tipCentreShift + reliefMarginAt(s) + 1;
          stationRadius[i] = domeR;
          ringMinX[i] = ox - domeR;
          ringMaxX[i] = ox + domeR;
          ringMinY[i] = oy - domeR;
          ringMaxY[i] = oy + domeR;
          ringMinZ[i] = oz - domeR;
          ringMaxZ[i] = oz + domeR;
        }
      }

      for (let i: number = 0; i < stripCount; ++i) {
        const ax: number = originsX[i]!;
        const ay: number = originsY[i]!;
        const az: number = originsZ[i]!;
        stripBoundMinX[i] =
          ringMinX[i]! < ringMinX[i + 1]! ? ringMinX[i]! : ringMinX[i + 1]!;
        stripBoundMaxX[i] =
          ringMaxX[i]! > ringMaxX[i + 1]! ? ringMaxX[i]! : ringMaxX[i + 1]!;
        stripBoundMinY[i] =
          ringMinY[i]! < ringMinY[i + 1]! ? ringMinY[i]! : ringMinY[i + 1]!;
        stripBoundMaxY[i] =
          ringMaxY[i]! > ringMaxY[i + 1]! ? ringMaxY[i]! : ringMaxY[i + 1]!;
        stripBoundMinZ[i] =
          ringMinZ[i]! < ringMinZ[i + 1]! ? ringMinZ[i]! : ringMinZ[i + 1]!;
        stripBoundMaxZ[i] =
          ringMaxZ[i]! > ringMaxZ[i + 1]! ? ringMaxZ[i]! : ringMaxZ[i + 1]!;
        const rA: number = stationRadius[i]!;
        if (Number.isFinite(rA)) {
          // Every quad in strip i requires lowRing vertex a within REGISTER_SPAN_MM
          // of at least one centre; if the entire low ring lies beyond that radius
          // from all centres, the strip is provably empty.
          let nearAny: boolean = false;
          const limit: number = REGISTER_SPAN_MM + rA;
          const limitSq: number = limit * limit;
          for (let cIdx: number = 0; cIdx < centres.length; ++cIdx) {
            const o: readonly number[] = centres[cIdx]!;
            const dx: number = ax - o[0]!;
            const dy: number = ay - o[1]!;
            const dz: number = az - o[2]!;
            if (dx * dx + dy * dy + dz * dz <= limitSq) {
              nearAny = true;
              break;
            }
          }
          if (!nearAny) stripEmptyBySpan[i] = 1;
        }
      }
    });

    let cachedPart: IAutoMovieViewPart | null = null;
    function ensurePart(): IAutoMovieViewPart {
      if (cachedPart !== null) return cachedPart;
      // Sampling only reads uniform `REGISTER_PHASES`, never `chain.phases`,
      // so stripping `turn` avoids wasted phase-turn scans bit-identically.
      cachedPart = measureIf(
        "rootMerge.register.partBuild",
        (): IAutoMovieViewPart =>
          AutoMovieHumanConicLoft.part(
            parent.turn === undefined ? parent : { ...parent, turn: undefined },
            stations,
            activeResolver ?? resolver,
          ),
      );
      return cachedPart;
    }

    let cachedWallSampler: IHumanSplineRingSampler | null = null;
    let cachedFullSampler: IHumanSplineRingSampler | null = null;
    function ensureFullSampler(): IHumanSplineRingSampler {
      if (cachedFullSampler !== null) return cachedFullSampler;
      const part: IAutoMovieViewPart = ensurePart();
      const loft: IAutoMovieViewLoft.IResult = measureIf(
        "rootMerge.register.loftCreate",
        (): IAutoMovieViewLoft.IResult => AutoMovieCoreViewLoft.create(part),
      );
      if (loft.chain === null)
        throw new Error("root merge: " + parent.name + " does not loft");
      const direct: IAutoMovieLoftViewSource.IResult | null =
        AutoMovieCoreLoftViewSource.create(part);
      cachedFullSampler = prepareHumanSplineRingSampler(
        loft.chain,
        REGISTER_PHASES,
        direct !== null && direct.success ? direct.value : undefined,
        direct !== null && direct.success ? part.axis : undefined,
      );
      return cachedFullSampler;
    }
    function ensureWallSampler(): IHumanSplineRingSampler {
      if (cachedFullSampler !== null) return cachedFullSampler;
      if (cachedWallSampler !== null) return cachedWallSampler;
      const part: IAutoMovieViewPart = ensurePart();
      const direct: IAutoMovieLoftViewSource.IResult | null =
        AutoMovieCoreLoftViewSource.create(part);
      if (direct !== null && direct.success && stations.length >= 2) {
        const firstS: number = stations[0]!;
        const lastS: number = stations[stations.length - 1]!;
        const zeroCoef: number[] = new Array<number>(2 * part.order).fill(0);
        let lightChain: IAutoMovieLoftChain = {
          name: part.name,
          basis: "spline",
          order: part.order,
          rule: "polar",
          samples: part.samples,
          layers: [
            {
              y: firstS,
              frame: part.axis.at(firstS),
              coefficients: zeroCoef,
              slopes: zeroCoef,
            },
            {
              y: lastS,
              frame: part.axis.at(lastS),
              coefficients: zeroCoef,
              slopes: zeroCoef,
            },
          ],
          ...(part.reliefs === undefined ? {} : { reliefs: part.reliefs }),
        };
        lightChain = AutoMovieCoreLoftFrameSource.retain(lightChain, part.axis);
        lightChain = AutoMovieCoreLoftSectionSource.retain(
          lightChain,
          direct.value,
        );
        cachedWallSampler = prepareHumanSplineRingSampler(
          lightChain,
          REGISTER_PHASES,
          direct.value,
          part.axis,
        );
        return cachedWallSampler;
      }
      return ensureFullSampler();
    }

    const ringCache: (Float64Array | undefined)[] = new Array<
      Float64Array | undefined
    >(ringCount);
    function ringAt(index: number): Float64Array {
      const existing: Float64Array | undefined = ringCache[index];
      if (existing !== undefined) return existing;
      const s: number = allStations[index]!;
      if (
        activeResolver !== null &&
        index < wallCount &&
        !hasReliefAt(s)
      ) {
        const direct: Float64Array | null = measureIf(
          "rootMerge.register.directRing",
          (): Float64Array | null =>
            sampleHumanConicRing(
              activeResolver.resolve(s).input,
              frames[index]!,
              REGISTER_PHASES,
            ),
        );
        if (direct !== null) {
          ringCache[index] = direct;
          return direct;
        }
      }
      const sampler: IHumanSplineRingSampler =
        index < wallCount ? ensureWallSampler() : ensureFullSampler();
      const out: Float64Array = measureIf(
        "rootMerge.register.ringSample",
        (): Float64Array => sampler.sample(s),
      );
      ringCache[index] = out;
      return out;
    }

    interface IRingStrip {
      readonly minX: number;
      readonly maxX: number;
      readonly minY: number;
      readonly maxY: number;
      readonly minZ: number;
      readonly maxZ: number;
      readonly data: Float64Array;
    }
    const stripCache: (IRingStrip | null | undefined)[] = new Array<
      IRingStrip | null | undefined
    >(stripCount);
    const spanSq: number = REGISTER_SPAN_MM * REGISTER_SPAN_MM;
    const pad: number = 1e-9;

    function buildStrip(i: number): IRingStrip | null {
      const lowRing: Float64Array = ringAt(i);
      const highRing: Float64Array = ringAt(i + 1);
      const buf: number[] = [];
      let minX: number = Infinity;
      let maxX: number = -Infinity;
      let minY: number = Infinity;
      let maxY: number = -Infinity;
      let minZ: number = Infinity;
      let maxZ: number = -Infinity;
      for (let k: number = 0; k < REGISTER_PHASES; ++k) {
        const j: number = (k + 1) % REGISTER_PHASES;
        const offK: number = 3 * k;
        const offJ: number = 3 * j;
        const ax: number = lowRing[offK]!;
        const ay: number = lowRing[offK + 1]!;
        const az: number = lowRing[offK + 2]!;
        let far: boolean = true;
        for (let cIdx: number = 0; cIdx < centres.length; ++cIdx) {
          const o: readonly number[] = centres[cIdx]!;
          const dx: number = ax - o[0]!;
          const dy: number = ay - o[1]!;
          const dz: number = az - o[2]!;
          if (dx * dx + dy * dy + dz * dz <= spanSq) {
            far = false;
            break;
          }
        }
        if (far) continue;
        const bx: number = highRing[offK]!;
        const by: number = highRing[offK + 1]!;
        const bz: number = highRing[offK + 2]!;
        const dxPt: number = highRing[offJ]!;
        const dyPt: number = highRing[offJ + 1]!;
        const dzPt: number = highRing[offJ + 2]!;
        const gx: number = lowRing[offJ]!;
        const gy: number = lowRing[offJ + 1]!;
        const gz: number = lowRing[offJ + 2]!;
        if (ax < minX) minX = ax;
        if (ax > maxX) maxX = ax;
        if (bx < minX) minX = bx;
        if (bx > maxX) maxX = bx;
        if (dxPt < minX) minX = dxPt;
        if (dxPt > maxX) maxX = dxPt;
        if (gx < minX) minX = gx;
        if (gx > maxX) maxX = gx;
        if (ay < minY) minY = ay;
        if (ay > maxY) maxY = ay;
        if (by < minY) minY = by;
        if (by > maxY) maxY = by;
        if (dyPt < minY) minY = dyPt;
        if (dyPt > maxY) maxY = dyPt;
        if (gy < minY) minY = gy;
        if (gy > maxY) maxY = gy;
        if (az < minZ) minZ = az;
        if (az > maxZ) maxZ = az;
        if (bz < minZ) minZ = bz;
        if (bz > maxZ) maxZ = bz;
        if (dzPt < minZ) minZ = dzPt;
        if (dzPt > maxZ) maxZ = dzPt;
        if (gz < minZ) minZ = gz;
        if (gz > maxZ) maxZ = gz;
        const cx: number = dxPt - ax;
        const cy: number = dyPt - ay;
        const cz: number = dzPt - az;
        buf.push(
          ax,
          ay,
          az,
          bx - ax,
          by - ay,
          bz - az,
          cx,
          cy,
          cz,
          ax,
          ay,
          az,
          cx,
          cy,
          cz,
          gx - ax,
          gy - ay,
          gz - az,
        );
      }
      if (buf.length === 0) return null;
      return {
        minX: minX - pad,
        maxX: maxX + pad,
        minY: minY - pad,
        maxY: maxY + pad,
        minZ: minZ - pad,
        maxZ: maxZ + pad,
        data: Float64Array.from(buf),
      };
    }

    const candIdx: Int32Array = new Int32Array(stripCount);
    const candMinT: Float64Array = new Float64Array(stripCount);

    return (
      origin: AutoMovieVector3Tuple,
      direction: AutoMovieVector3Tuple,
    ): number | null => {
      const ox: number = origin[0];
      const oy: number = origin[1];
      const oz: number = origin[2];
      const dx: number = direction[0];
      const dy: number = direction[1];
      const dz: number = direction[2];
      const dirLen: number = Math.hypot(dx, dy, dz);
      if (dirLen === 0) return null;
      const invX: number = dx !== 0 ? 1 / dx : 0;
      const invY: number = dy !== 0 ? 1 / dy : 0;
      const invZ: number = dz !== 0 ? 1 / dz : 0;
      // Collect candidate strips whose exact planar conic-hull world AABB
      // intersects the positive ray and traverse them front-to-back by exact
      // ray-AABB entry distance `minT`, so once the nearest hit `best` is
      // found every strip with `minT > best + 1e-9` breaks early without
      // lazily building or sampling rings.
      let candCount: number = 0;
      for (let sIdx: number = 0; sIdx < stripCount; ++sIdx) {
        if (stripEmptyBySpan[sIdx] === 1) continue;
        let tNear: number = 0;
        let tFar: number = Infinity;
        if (dx === 0) {
          if (ox < stripBoundMinX[sIdx]! || ox > stripBoundMaxX[sIdx]!)
            continue;
        } else {
          const tx1: number = (stripBoundMinX[sIdx]! - ox) * invX;
          const tx2: number = (stripBoundMaxX[sIdx]! - ox) * invX;
          const loX: number = tx1 < tx2 ? tx1 : tx2;
          const hiX: number = tx1 < tx2 ? tx2 : tx1;
          if (loX > tNear) tNear = loX;
          if (hiX < tFar) tFar = hiX;
          if (tNear > tFar) continue;
        }
        if (dy === 0) {
          if (oy < stripBoundMinY[sIdx]! || oy > stripBoundMaxY[sIdx]!)
            continue;
        } else {
          const ty1: number = (stripBoundMinY[sIdx]! - oy) * invY;
          const ty2: number = (stripBoundMaxY[sIdx]! - oy) * invY;
          const loY: number = ty1 < ty2 ? ty1 : ty2;
          const hiY: number = ty1 < ty2 ? ty2 : ty1;
          if (loY > tNear) tNear = loY;
          if (hiY < tFar) tFar = hiY;
          if (tNear > tFar) continue;
        }
        if (dz === 0) {
          if (oz < stripBoundMinZ[sIdx]! || oz > stripBoundMaxZ[sIdx]!)
            continue;
        } else {
          const tz1: number = (stripBoundMinZ[sIdx]! - oz) * invZ;
          const tz2: number = (stripBoundMaxZ[sIdx]! - oz) * invZ;
          const loZ: number = tz1 < tz2 ? tz1 : tz2;
          const hiZ: number = tz1 < tz2 ? tz2 : tz1;
          if (loZ > tNear) tNear = loZ;
          if (hiZ < tFar) tFar = hiZ;
          if (tNear > tFar) continue;
        }
        let pos: number = candCount;
        while (pos > 0 && candMinT[pos - 1]! > tNear) {
          candMinT[pos] = candMinT[pos - 1]!;
          candIdx[pos] = candIdx[pos - 1]!;
          --pos;
        }
        candMinT[pos] = tNear;
        candIdx[pos] = sIdx;
        ++candCount;
      }
      let best: number | null = null;
      for (let c: number = 0; c < candCount; ++c) {
        if (best !== null && candMinT[c]! > best + 1e-9) break;
        const sIdx: number = candIdx[c]!;
        let strip: IRingStrip | null | undefined = stripCache[sIdx];
        if (strip === undefined) {
          strip = buildStrip(sIdx);
          stripCache[sIdx] = strip;
        }
        if (strip === null) continue;
        let tMin: number = 0;
        let tMax: number = best ?? Infinity;
        if (dx === 0) {
          if (ox < strip.minX || ox > strip.maxX) continue;
        } else {
          const tx1: number = (strip.minX - ox) * invX;
          const tx2: number = (strip.maxX - ox) * invX;
          const loX: number = tx1 < tx2 ? tx1 : tx2;
          const hiX: number = tx1 < tx2 ? tx2 : tx1;
          if (loX > tMin) tMin = loX;
          if (hiX < tMax) tMax = hiX;
          if (tMin > tMax) continue;
        }
        if (dy === 0) {
          if (oy < strip.minY || oy > strip.maxY) continue;
        } else {
          const ty1: number = (strip.minY - oy) * invY;
          const ty2: number = (strip.maxY - oy) * invY;
          const loY: number = ty1 < ty2 ? ty1 : ty2;
          const hiY: number = ty1 < ty2 ? ty2 : ty1;
          if (loY > tMin) tMin = loY;
          if (hiY < tMax) tMax = hiY;
          if (tMin > tMax) continue;
        }
        if (dz === 0) {
          if (oz < strip.minZ || oz > strip.maxZ) continue;
        } else {
          const tz1: number = (strip.minZ - oz) * invZ;
          const tz2: number = (strip.maxZ - oz) * invZ;
          const loZ: number = tz1 < tz2 ? tz1 : tz2;
          const hiZ: number = tz1 < tz2 ? tz2 : tz1;
          if (loZ > tMin) tMin = loZ;
          if (hiZ < tMax) tMax = hiZ;
          if (tMin > tMax) continue;
        }
        const data: Float64Array = strip.data;
        for (let off: number = 0; off < data.length; off += 9) {
          const ax: number = data[off]!;
          const ay: number = data[off + 1]!;
          const az: number = data[off + 2]!;
          const ex: number = data[off + 3]!;
          const ey: number = data[off + 4]!;
          const ez: number = data[off + 5]!;
          const fx: number = data[off + 6]!;
          const fy: number = data[off + 7]!;
          const fz: number = data[off + 8]!;
          const qx: number = dy * fz - dz * fy;
          const qy: number = dz * fx - dx * fz;
          const qz: number = dx * fy - dy * fx;
          const det: number = ex * qx + ey * qy + ez * qz;
          if (det === 0) continue;
          const wx: number = ox - ax;
          const wy: number = oy - ay;
          const wz: number = oz - az;
          const u: number = (wx * qx + wy * qy + wz * qz) / det;
          if (u < 0 || u > 1) continue;
          const rx: number = wy * ez - wz * ey;
          const ry: number = wz * ex - wx * ez;
          const rz: number = wx * ey - wy * ex;
          const v: number = (dx * rx + dy * ry + dz * rz) / det;
          if (v < 0 || u + v > 1) continue;
          const h: number = (fx * rx + fy * ry + fz * rz) / det;
          if (h > 0 && (best === null || h < best)) best = h;
        }
      }
      return best;
    };
  }

  /** How far from a place, and along the parent from its end, its wall is read, mm. */
  const REGISTER_SPAN_MM: number = 130;

  /** Phases of each ring the parent is cast against as, and rings of its closed end. */
  const REGISTER_PHASES: number = 240;
  const REGISTER_RINGS: number = 24;
}
