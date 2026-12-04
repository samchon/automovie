import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanF1Placement,
  IAutoMovieHumanSegmentJoint,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { AutoMovieHumanF1Placement } from "./AutoMovieHumanF1Placement";
import { AutoMovieHumanPathRuns } from "./AutoMovieHumanPathRuns";
import { AutoMovieHumanSegmentFrame } from "./AutoMovieHumanSegmentFrame";

/**
 * How the trunk's length from the hip centres' midpoint to suprasternale
 * (`pelvisToThorax`) enters f1. The trunk, the neck and the head are one family
 * on one straight path (`axisFloor` to `axisCrown`), so the length does not
 * stretch the family's stations: it moves suprasternale along that path, and
 * the material map of the path says where each trunk station stands at the
 * person.
 *
 * The map follows the measured covariation of the trunk's landmarks, not one
 * ratio. In ANSUR II, a landmark's height above trochanterion regressed on the
 * trochanterion-to-suprasternale length rises by more than its share of that
 * length: iliocristale by 0.46 of the change at a share of 0.31, the tenth rib
 * by 0.57 at 0.44, the chest point by 0.72 at 0.67 and the axilla by 0.88 at
 * 0.81. The acromion moves with suprasternale
 * (`docs/sources/ansur-ii-trunk-ratios.md`, women, as f1). Each landmark is a
 * corner of the map at its share of f1's run, where the trunk moves by the
 * slope times the change; between corners the move is linear, and each corner
 * is rounded over `WINDOW_MM` either side so the map is C2 (`map`). Below the
 * hip centres the pelvis is rigid. Above suprasternale the thorax translates.
 *
 * The neck's length (`thoraxToHead`, suprasternale to the bitragion midpoint)
 * moves the head along the same path, and the neck between them stretches as
 * one ramp from suprasternale's level up to the head's underside, where the
 * head stands rigid. That underside is oblique: the jaw's lower border in front
 * (the menton) and the skull's base behind (the occiput), with the mastoid and
 * the ear lobe between (`NECK`). In ANSUR II cervicale moves 0.50 of the neck's
 * change at 0.38 of its length, near the uniform ramp's share at the back. A
 * level section cannot hold an oblique ramp, so the map ramps the neck to the
 * side's level, and two reliefs along the path, one in front and one behind,
 * carry each phase's ramp to its own top (`reliefs`). They vanish under the
 * ears, where the side's level is the top.
 *
 * Trochanterion stands in for the hip centres, as the greater trochanter's top
 * is level with the femoral head's centre. Every share, slope and window is
 * read on women; one person cannot test them, so they are provisional for the
 * cross-person campaign (#3205).
 *
 * Either length moves its far origin along the path, not along the stored
 * offset (`offset`). A longer trunk is taller, not leaning further forward:
 * scaled as a vector, the offset's forward part would push the thorax and the
 * head forward with the length and tilt the path.
 *
 * Whatever the thorax carries below suprasternale is carried by the same map,
 * so it stays on the wall it was laid on (`carry`, `local`): the breast's and
 * the humerus's joint centres, and the thorax's own datums. Carried rigidly
 * with suprasternale instead, the arm's root at station 520 stands 11.5 mm off
 * the wall beneath it at a tenth more length
 * (`docs/techniques/centres-and-paths.md`).
 */
export namespace AutoMovieHumanF1TrunkLength {
  /** One corner of the trunk's material map. */
  export interface IAnchor {
    /** The landmark, by its ANSUR II name. */
    name: string;

    /**
     * Its share of f1's run from the hip centres' midpoint to suprasternale:
     * ANSUR II women's mean height over the mean length.
     */
    share: number;

    /**
     * How far it moves per millimetre of the run's change: ANSUR II women's
     * regression slope.
     */
    slope: number;
  }

  /**
   * The map's corners between the hip centres and suprasternale, in order up
   * the trunk. The data are ANSUR II women, 1,986 subjects, heights above
   * trochanterion regressed on the trochanterion-to-suprasternale length
   * (`docs/sources/ansur-ii-trunk-ratios.md`, "Landmark heights against the
   * trunk's length").
   */
  export const ANCHORS: readonly IAnchor[] = [
    { name: "iliocristale", share: 0.3105, slope: 0.4627 },
    { name: "tenth rib", share: 0.4355, slope: 0.5719 },
    { name: "chest point", share: 0.6737, slope: 0.7247 },
    { name: "axilla", share: 0.8128, slope: 0.8848 },
  ];

  /**
   * The half window, mm, over which the map's slope turns at each corner. A
   * landmark's height scatters about its regression by 12.5 to 20.7 mm residual
   * SD (women), so the map cannot place its turns more sharply than that. It
   * must also stay under half the least gap between corners (63.8 mm,
   * iliocristale to the tenth rib on f1).
   */
  export const WINDOW_MM: number = 20;

  /** F1's trunk path: its start, its unit direction and its length. */
  const FLOOR: AutoMovieVector3Tuple = AutoMovieHumanF1Placement.point(
    "axisFloor",
  );
  const TANGENT: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.unit(
    AutoMovieHumanSegmentFrame.sub(
      AutoMovieHumanF1Placement.point("axisCrown"),
      FLOOR,
    ),
  );

  /**
   * F1's station of the hip centres' midpoint (the pelvis's origin) on the
   * trunk path, mm.
   */
  export const HIP: number = AutoMovieHumanSegmentFrame.dot(
    AutoMovieHumanSegmentFrame.sub(
      AutoMovieHumanF1Placement.frame("pelvis").origin,
      FLOOR,
    ),
    TANGENT,
  );

  /** F1's station of suprasternale (the thorax's origin), mm. */
  export const SUPRASTERNALE: number = AutoMovieHumanSegmentFrame.dot(
    AutoMovieHumanSegmentFrame.sub(
      AutoMovieHumanF1Placement.frame("thorax").origin,
      FLOOR,
    ),
    TANGENT,
  );

  /** F1's station of the bitragion midpoint (the head's origin), mm. */
  export const BITRAGION: number = AutoMovieHumanSegmentFrame.dot(
    AutoMovieHumanSegmentFrame.sub(
      AutoMovieHumanF1Placement.frame("head").origin,
      FLOOR,
    ),
    TANGENT,
  );

  /** F1's trunk path length, mm. */
  export const END: number = AutoMovieHumanPathRuns.length([
    FLOOR,
    AutoMovieHumanF1Placement.point("axisCrown"),
  ]);

  /**
   * The head's underside on f1, where the neck's ramp ends and the head stands
   * rigid above it.
   */
  export interface INeck {
    /**
     * Under the chin, at the median front (phase 0): the menton, the chin's
     * lowest point, mm of station.
     */
    front: number;

    /**
     * Under the ears (phase a right angle either side): below the ear lobe,
     * over the mastoid, mm of station.
     */
    side: number;

    /**
     * At the median back (phase pi): the occiput, level with the bitragion
     * midpoint, mm of station.
     */
    back: number;

    /**
     * The phases, radians from the front, between which the top stands at
     * `side`. Toward the front and the back the top turns to `front` and `back`
     * by the quintic smoothstep in the phase, C2 at both ends.
     */
    flat: readonly [number, number];
  }

  /**
   * F1's neck top. The menton is the station where the trunk's front extreme
   * leaves the throat for the chin, 703 mm between the knots at 696 and 716
   * (`docs/techniques/centres-and-paths.md`). The side stands 16 mm under
   * f1's lowest ear point (the helix, 771.2 mm at 81 degrees), so the ear and
   * its root ride the head. The back is the bitragion midpoint's level, where
   * the occiput turns out from the nape. The side's flat band spans the ear.
   * These are f1's readings and provisional estimates, not population values.
   */
  export const NECK: INeck = {
    front: 703,
    side: 755,
    back: BITRAGION,
    flat: [(80 * Math.PI) / 180, (100 * Math.PI) / 180],
  };

  /**
   * A trunk segment's offset at a person's length: the thorax's from the pelvis
   * (`pelvisToThorax`) or the head's from the thorax (`thoraxToHead`). Its part
   * along the trunk path is solved so the offset's length is the field, and
   * its part square to the path is kept.
   *
   * @param segment The segment whose offset it is, `thorax` or `head`.
   * @param offset F1's stored offset in the parent's frame, mm.
   * @param length The person's length, mm.
   * @returns The person's offset, or the stored one when the length is f1's.
   */
  export function offset(
    segment: "thorax" | "head",
    offset: AutoMovieVector3Tuple,
    length: number,
  ): AutoMovieVector3Tuple {
    const tangent: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.toLocalDirection(
      AutoMovieHumanF1Placement.frame(
        segment === "thorax" ? "pelvis" : "thorax",
      ),
      TANGENT,
    );
    const along: number = AutoMovieHumanSegmentFrame.dot(offset, tangent);
    const square: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.sub(
      offset,
      AutoMovieHumanSegmentFrame.scale(tangent, along),
    );
    const across: number = AutoMovieHumanSegmentFrame.dot(square, square);
    if (length * length <= across)
      throw new Error(
        segment +
          " length " +
          length +
          " mm is shorter than its offset square to the trunk path",
      );
    const next: number = Math.sqrt(length * length - across);
    return next === along
      ? offset
      : AutoMovieHumanSegmentFrame.add(
          square,
          AutoMovieHumanSegmentFrame.scale(tangent, next),
        );
  }

  /**
   * The trunk path's material map at a person: f1's trunk station to the
   * person's, C2. Its move is the sum of three parts, each exact outside its
   * own stretch: the hip centres' shift; the trunk's change carried
   * piecewise-linearly through the hip centres, every anchor and suprasternale,
   * each corner rounded over `WINDOW_MM` either side; and the neck's change
   * carried by one ramp from suprasternale to the neck's side top. Below the
   * hip centres' window only the shift moves a station, above suprasternale's
   * window the trunk's whole change, and above the neck's top the neck's too,
   * so the pelvis and the head stand rigid and one change never leaks into the
   * other's stretch.
   *
   * @param frames The person's segment frames, unposed.
   * @returns The map; the shared identity for f1's frames or whenever the
   *   trunk's ends are f1's.
   */
  export function map(
    frames: IAutoMovieHumanF1Placement.IFrames,
    crown?: AutoMovieVector3Tuple,
  ): AutoMovieHumanPathRuns.IMap {
    if (frames === AutoMovieHumanF1Placement.REFERENCE && crown === undefined)
      return AutoMovieHumanPathRuns.identity;
    const read: IReading = reading(frames, crown);
    if (
      read.shift === 0 &&
      read.trunk === 0 &&
      read.neck === 0 &&
      read.head === 0
    )
      return AutoMovieHumanPathRuns.identity;
    function jet(s: number): [number, number, number] {
      const t: [number, number, number] = trunkMove(s);
      const n: [number, number, number] = neckMove(s);
      const h: [number, number, number] = headMove(s);
      return [
        s +
          read.shift +
          read.trunk * t[0] +
          read.neck * n[0] +
          read.head * h[0],
        1 + read.trunk * t[1] + read.neck * n[1] + read.head * h[1],
        read.trunk * t[2] + read.neck * n[2] + read.head * h[2],
      ];
    }
    return Object.assign((s: number): number => jet(s)[0], { jet });
  }

  /**
   * The neck's reliefs at a person: one in front and one behind, each a height
   * along the person's trunk path that carries the map's level ramp to the
   * ramp ending at each phase's own top (`NECK`). Empty at f1's neck length.
   *
   * @param frames The person's segment frames, unposed.
   * @returns The reliefs to add to the trunk's.
   */
  export function reliefs(
    frames: IAutoMovieHumanF1Placement.IFrames,
  ): IAutoMovieLoftRelief[] {
    if (frames === AutoMovieHumanF1Placement.REFERENCE) return [];
    const read: IReading = reading(frames);
    if (read.neck === 0) return [];
    return unitNets().map(
      (net: IAutoMovieLoftRelief): IAutoMovieLoftRelief => ({
        ...net,
        axis: [read.tangent[0], read.tangent[1], read.tangent[2]],
        heights: net.heights.map((h: number): number => h * read.neck),
      }),
    );
  }

  /**
   * The material station a person's trunk station comes from: the map's
   * preimage, by bisection over the path, since the map rises everywhere.
   *
   * @param m The trunk's material map.
   * @param station A station on the person's path, mm.
   * @returns F1's station that the map carries there, mm, within 1e-9 mm.
   */
  export function preimage(m: AutoMovieHumanPathRuns.IMap, station: number): number {
    if (m === AutoMovieHumanPathRuns.identity) return station;
    let [lo, hi]: [number, number] = [
      Math.min(0, station) - END,
      Math.max(END, station) + END,
    ];
    while (hi - lo > 1e-9) {
      const mid: number = (lo + hi) / 2;
      if (m(mid) < station) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  }

  /**
   * The chain with the thorax's children below suprasternale carried by the
   * trunk's map: each joint centre's offset in the thorax's frame moved along
   * the path by what the map leaves it short of suprasternale's own move.
   * f1's chain, or a chain whose trunk is f1's, is returned as given.
   *
   * @param chain The person's chain after its segment lengths.
   * @returns The chain with the thorax's carried children.
   */
  export function carry(
    chain: readonly IAutoMovieHumanSegmentJoint[],
  ): readonly IAutoMovieHumanSegmentJoint[] {
    const frames: IAutoMovieHumanF1Placement.IFrames = AutoMovieHumanF1Placement.frames(
      undefined,
      chain,
    );
    const m: AutoMovieHumanPathRuns.IMap = map(frames);
    if (m === AutoMovieHumanPathRuns.identity) return chain;
    return chain.map(
      (joint: IAutoMovieHumanSegmentJoint): IAutoMovieHumanSegmentJoint =>
        joint.parent !== "thorax" || joint.name === "head"
          ? joint
          : {
              ...joint,
              offset: AutoMovieHumanSegmentFrame.add(
                joint.offset,
                lag(
                  frames,
                  m,
                  AutoMovieHumanF1Placement.frame(joint.name).origin,
                ),
              ),
            },
    );
  }

  /**
   * A thorax datum's local coordinates at a person: its stored coordinates
   * moved along the path as `carry` moves a joint centre.
   *
   * @param name The datum's name in `AutoMovieHumanF1Placing.POINTS`; it must
   *   stand in the thorax's frame.
   * @param local Its stored local coordinates, mm.
   * @param chain The person's chain.
   * @returns Its local coordinates at the person.
   */
  export function local(
    name: string,
    local: AutoMovieVector3Tuple,
    chain: readonly IAutoMovieHumanSegmentJoint[],
  ): AutoMovieVector3Tuple {
    const frames: IAutoMovieHumanF1Placement.IFrames = AutoMovieHumanF1Placement.frames(
      undefined,
      chain,
    );
    const m: AutoMovieHumanPathRuns.IMap = map(frames);
    return m === AutoMovieHumanPathRuns.identity
      ? local
      : AutoMovieHumanSegmentFrame.add(
          local,
          lag(frames, m, AutoMovieHumanF1Placement.point(name)),
        );
  }

  /**
   * How far the map leaves a point of f1's thorax behind the thorax's own move,
   * in the person's thorax frame, mm: its station's move less the thorax's, the
   * hip centres' shift and the trunk's change, along the person's path. The
   * neck's change does not move the thorax, though its ramp's window reaches a
   * little below suprasternale.
   */
  function lag(
    frames: IAutoMovieHumanF1Placement.IFrames,
    m: AutoMovieHumanPathRuns.IMap,
    point: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    const read: IReading = reading(frames);
    const s: number = AutoMovieHumanSegmentFrame.dot(
      AutoMovieHumanSegmentFrame.sub(point, FLOOR),
      TANGENT,
    );
    const short: number = m(s) - s - (read.shift + read.trunk);
    return AutoMovieHumanSegmentFrame.toLocalDirection(
      AutoMovieHumanF1Placement.frame("thorax", frames),
      AutoMovieHumanSegmentFrame.scale(read.tangent, short),
    );
  }

  /** The run from the hip centres to suprasternale on f1, mm. */
  const RUN: number = SUPRASTERNALE - HIP;

  /**
   * The trunk's corners on f1, mm: the hip centres, every anchor and
   * suprasternale.
   */
  const CORNERS: readonly number[] = [
    HIP,
    ...ANCHORS.map((a: IAnchor): number => HIP + a.share * RUN),
    SUPRASTERNALE,
  ];

  /** The trunk's move per millimetre of its change at each corner. */
  const MOVES: readonly number[] = [
    0,
    ...ANCHORS.map((a: IAnchor): number => a.slope),
    1,
  ];

  /*
   * The trunk's move per millimetre of its change at an f1 station, with its
   * first two derivatives: 0 below the hip centres' window, 1 above
   * suprasternale's.
   */
  function trunkMove(s: number): [number, number, number] {
    const out: [number, number, number] = [0, 0, 0];
    let before: number = 0;
    for (let k: number = 0; k < CORNERS.length; ++k) {
      const after: number =
        k + 1 < CORNERS.length
          ? (MOVES[k + 1]! - MOVES[k]!) / (CORNERS[k + 1]! - CORNERS[k]!)
          : 0;
      const r: [number, number, number] = AutoMovieHumanPathRuns.rounded(
        s,
        CORNERS[k]!,
        WINDOW_MM,
      );
      for (let d: number = 0; d < 3; ++d)
        out[d] = out[d]! + (after - before) * r[d]!;
      before = after;
    }
    return out;
  }

  /**
   * Where the neck's level ramp turns level again on f1, mm: a window under the
   * side's top.
   */
  const NECK_END: number = NECK.side - WINDOW_MM;

  /**
   * Where the neck's level ramp turns from level on f1, mm: a window over
   * suprasternale, so a neck's change moves nothing below suprasternale. The
   * arm's root loop reaches 621.9 mm on the trunk, and its level solve refuses
   * any change of the wall under it
   * (`docs/techniques/centres-and-paths.md`).
   */
  const NECK_START: number = SUPRASTERNALE + WINDOW_MM;

  /**
   * Where the head's height starts to stretch on f1, mm: the cranial vault over
   * the ears. The ear reaches 820.7 mm and the nose's band 801.2 mm on f1's
   * trunk path, so the window under this station clears both, and the face,
   * the eyes, the ears and the nose stand rigid on the head.
   */
  export const VAULT: number = 845;
  /*
   * The neck's level move per millimetre of its change at an f1 station, with
   * its first two derivatives: 0 up to suprasternale, 1 from the neck's side
   * top up.
   */
  function neckMove(s: number): [number, number, number] {
    const a: [number, number, number] = AutoMovieHumanPathRuns.rounded(
      s,
      NECK_START,
      WINDOW_MM,
    );
    const b: [number, number, number] = AutoMovieHumanPathRuns.rounded(
      s,
      NECK_END,
      WINDOW_MM,
    );
    const run: number = NECK_END - NECK_START;
    return [(a[0] - b[0]) / run, (a[1] - b[1]) / run, (a[2] - b[2]) / run];
  }

  /*
   * The head's move per millimetre of its height's change at an f1 station,
   * with its first two derivatives: 0 below the vault's window, rising evenly
   * to 1 at the crown.
   */
  function headMove(s: number): [number, number, number] {
    const r: [number, number, number] = AutoMovieHumanPathRuns.rounded(
      s,
      VAULT,
      WINDOW_MM,
    );
    const run: number = END - VAULT;
    return [r[0] / run, r[1] / run, r[2] / run];
  }

  /**
   * What a person's frames say of the trunk path: its direction and length,
   * and each segment's change along it.
   */
  interface IReading {
    /** The path's unit direction. */
    tangent: AutoMovieVector3Tuple;

    /** The path's length, mm. */
    end: number;

    /** The hip centres' station, mm. */
    hip: number;

    /** Suprasternale's station, mm. */
    suprasternale: number;

    /** The hip centres' move along the path, mm. */
    shift: number;

    /** The change of the hip-to-suprasternale run, mm. */
    trunk: number;

    /** The change of the suprasternale-to-bitragion run, mm. */
    neck: number;

    /** The change of the head's height above the bitragion midpoint, mm. */
    head: number;
  }

  /*
   * The person's trunk path read from the person's frames.
   */
  function reading(
    frames: IAutoMovieHumanF1Placement.IFrames,
    vertex?: AutoMovieVector3Tuple,
  ): IReading {
    const floor: AutoMovieVector3Tuple = AutoMovieHumanF1Placement.point(
      "axisFloor",
      frames,
    );
    const crown: AutoMovieVector3Tuple =
      vertex ?? AutoMovieHumanF1Placement.point("axisCrown", frames);
    const tangent: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.unit(
      AutoMovieHumanSegmentFrame.sub(crown, floor),
    );
    function station(p: AutoMovieVector3Tuple): number {
      return AutoMovieHumanSegmentFrame.dot(
        AutoMovieHumanSegmentFrame.sub(p, floor),
        tangent,
      );
    }
    const hip: number = station(
      AutoMovieHumanF1Placement.frame("pelvis", frames).origin,
    );
    const suprasternale: number = station(
      AutoMovieHumanF1Placement.frame("thorax", frames).origin,
    );
    const bitragion: number = station(
      AutoMovieHumanF1Placement.frame("head", frames).origin,
    );
    const end: number = AutoMovieHumanPathRuns.length([floor, crown]);
    return {
      tangent,
      end,
      hip,
      suprasternale,
      shift: hip - HIP,
      trunk: suprasternale - hip - RUN,
      neck: bitragion - suprasternale - (BITRAGION - SUPRASTERNALE),
      head: end - bitragion - (END - BITRAGION),
    };
  }

  /*
   * The neck's top at a phase, mm of station (`NECK`).
   */
  function top(t: number): number {
    const a: number = Math.abs(Math.atan2(Math.sin(t), Math.cos(t)));
    const [from, to]: readonly [number, number] = NECK.flat;
    if (a <= from)
      return NECK.front + (NECK.side - NECK.front) * smoothstep(a / from);
    if (a <= to) return NECK.side;
    return (
      NECK.side +
      (NECK.back - NECK.side) * smoothstep((a - to) / (Math.PI - to))
    );
  }

  /*
   * The quintic smoothstep on [0, 1].
   */
  function smoothstep(x: number): number {
    return x * x * x * (10 + x * (-15 + 6 * x));
  }

  /*
   * The neck's relief height per millimetre of its change at an f1 station and phase: the ramp that ends at this phase's top, read as the
   * level ramp at the station scaled about suprasternale, less the level ramp itself. Zero below suprasternale, above the top
   * and wherever the top is the side's.
   */
  function correction(s: number, t: number): number {
    const scaled: number =
      SUPRASTERNALE +
      ((s - SUPRASTERNALE) * (NECK.side - SUPRASTERNALE)) /
        (top(t) - SUPRASTERNALE);
    return neckMove(scaled)[0] - neckMove(s)[0];
  }

  /** Control spacing of the neck's nets along the station, mm. */
  const NET_MM: number = 4;

  /** Control spacing of the neck's nets along the phase, radians: 5 degrees. */
  const NET_RAD: number = (5 * Math.PI) / 180;

  /*
   * The neck's two nets per millimetre of change, built once. Each control is the cubic quasi-interpolant of the correction at its
   * Greville point and its neighbours in each direction, `(-f(k - 1) + 8 f(k) - f(k + 1)) / 6`, which reproduces any cubic, and the three
   * outer rings are zero (`IAutoMovieLoftRelief`). The windows reach past where the correction vanishes by three controls.
   */
  function unitNets(): IAutoMovieLoftRelief[] {
    const stations: IAutoMovieLoftRelief.IRange = {
      start: SUPRASTERNALE - 3 * NET_MM,
      end: NECK.back + 3 * NET_MM,
    };
    const [from, to]: readonly [number, number] = NECK.flat;
    function net(
      name: string,
      phases: IAutoMovieLoftRelief.IRange,
    ): IAutoMovieLoftRelief {
      const rows: number =
        Math.ceil((stations.end - stations.start) / NET_MM) + 3;
      const columns: number =
        Math.ceil((phases.end - phases.start) / NET_RAD) + 3;
      function at(k: number, l: number): number {
        return correction(
          stations.start +
            ((k - 1) / (rows - 3)) * (stations.end - stations.start),
          phases.start +
            ((l - 1) / (columns - 3)) * (phases.end - phases.start),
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
          for (let a: number = -1; a <= 1; ++a)
            for (let b: number = -1; b <= 1; ++b)
              h += weights[a + 1]! * weights[b + 1]! * at(k + a, l + b);
          heights.push(h);
        }
      return {
        name,
        stations,
        phases,
        axis: [TANGENT[0], TANGENT[1], TANGENT[2]],
        rows,
        columns,
        heights,
      };
    }
    return [
      net("trunk.neck.front", { start: -to, end: to }),
      net("trunk.neck.back", { start: from, end: 2 * Math.PI - from }),
    ];
  }
}
