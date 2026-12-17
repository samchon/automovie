import type {
  IAutoMovieColor,
  IAutoMovieFlameCue,
  IAutoMovieMesh,
  IAutoMoviePerformShotProps,
  IAutoMovieProfilePoint,
  IAutoMovieSceneNode,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { AutoMovieCoreGeometry } from "../../geometry/primitive/AutoMovieCoreGeometry";
import { powBinary64 } from "../../internal/binary64/binary64Operations";
import { heskestadFlameHeight as internalHeskestadFlameHeight } from "../../internal/flame-physics/heskestadFlameHeight";
import { puffingFrequency as internalPuffingFrequency } from "../../internal/flame-physics/puffingFrequency";
import { appendFlamesArtifact } from "../../internal/shot-artifacts/appendFlamesArtifact";
import { AutoMovieCoreRandom } from "../../random/AutoMovieCoreRandom";

/** Public operations for Auto Movie Engine Flame. */
export namespace AutoMovieCoreFlame {
  /**
   * Admit a shot's flame cues against the staged nodes, the registered models
   * and the shot's practical light bindings, and return detached copies.
   *
   * {@link appendFlamesArtifact} checks each cue with the models and bindings
   * the props hold: an id unique in the shot, a staged node whose model is
   * registered, an emitter that is a fixed affordance of that model, a
   * nonnegative safe-integer seed and a positive size. An open fire also needs
   * a positive Heskestad height and a diameter of at least 0.04 m. An `on`
   * interval is `0 <= start < end <= duration`. `light` names a binding of this
   * shot on the same node and emitter, burning over the same interval, which no
   * other cue names; `emission` is present exactly when `light` is absent, with
   * a positive finite luminance and a valid colour. Findings join `out` under
   * `$input.flames`; on any finding, including an earlier gate's, the result is
   * absent.
   */
  export function admitPerformShotFlames(
    props: Pick<
      IAutoMoviePerformShotProps,
      "flames" | "models" | "practicalLights"
    >,
    nodes: readonly IAutoMovieSceneNode[],
    duration: number,
    out: IAutoMovieViolationAppendSink.IPositiveRangeItems,
  ): IAutoMovieFlameCue[] | undefined {
    if (props.flames === undefined) return undefined;
    appendFlamesArtifact(props.flames, nodes, duration, out, {
      models: props.models ?? [],
      bindings: props.practicalLights ?? [],
    });
    if (out.items.length > 0) return undefined;
    return props.flames.map((cue: IAutoMovieFlameCue): IAutoMovieFlameCue =>
      structuredClone(cue),
    );
  }

  /**
   * Linear sRGB colour of a blackbody at `kelvin`, scaled so its largest
   * channel is 1, for a flame light's colour.
   *
   * Planck's spectral radiance `λ^−5 / (exp(c2 / (λ T)) − 1)`, with the second
   * radiation constant `c2 = hc / k = 1.438777e-2 m·K` (CODATA 2018) and its
   * constant factor dropped because the result is normalized, is weighted by
   * the CIE 1931 2° colour-matching functions in the multi-lobe piecewise
   * Gaussian fit of Wyman, Sloan and Shirley ("Simple analytic approximations
   * to the CIE XYZ color matching functions", JCGT 2(2), 2013, equation 2), at
   * every nanometre from 360 to 830 nm. The tristimulus values are converted
   * with the IEC 61966-2-1 XYZ to linear sRGB matrix. A channel below zero, a
   * chromaticity outside the sRGB gamut, is clamped to zero before scaling.
   *
   * @throws {RangeError} When `kelvin` is not positive.
   */
  export function blackbodyAutoMovieColor(kelvin: number): IAutoMovieColor {
    if (kelvin <= 0)
      throw new RangeError(
        `blackbody temperature must be positive, got ${kelvin}`,
      );
    let x: number = 0;
    let y: number = 0;
    let z: number = 0;
    for (let nm: number = 360; nm <= 830; ++nm) {
      const metres: number = nm * 1e-9;
      const radiance: number =
        1 /
        (powBinary64(metres, 5) *
          (Math.exp(SECOND_RADIATION / (metres * kelvin)) - 1));
      x +=
        radiance *
        (1.056 * lobe(nm, 599.8, 37.9, 31.0) +
          0.362 * lobe(nm, 442.0, 16.0, 26.7) -
          0.065 * lobe(nm, 501.1, 20.4, 26.2));
      y +=
        radiance *
        (0.821 * lobe(nm, 568.8, 46.9, 40.5) +
          0.286 * lobe(nm, 530.9, 16.3, 31.1));
      z +=
        radiance *
        (1.217 * lobe(nm, 437.0, 11.8, 36.0) +
          0.681 * lobe(nm, 459.0, 26.0, 13.8));
    }
    const rgb: number[] = [
      3.2406 * x - 1.5372 * y - 0.4986 * z,
      -0.9689 * x + 1.8758 * y + 0.0415 * z,
      0.0557 * x - 0.204 * y + 1.057 * z,
    ].map((channel: number): number => Math.max(0, channel));
    const peak: number = Math.max(...rgb);
    return {
      r: rgb[0]! / peak,
      g: rgb[1]! / peak,
      b: rgb[2]! / peak,
      a: null,
      hex: null,
    };
  }

  /**
   * The key grid and silhouette areas a flame cue's bound light flickers by.
   *
   * Keys fall at every multiple of 1/120 s in [0, duration], plus the duration
   * and the cue's `on` start and end, merged where they coincide. The grid does
   * not depend on the render's frame rate; 1/120 s divides the frame period of
   * 12, 24, 30 and 60 fps, and gives at least 16 keys per flicker period up to
   * 7.5 Hz, the limit flame admission enforces. `areas[i]` is the flame's
   * silhouette area at `times[i]` from the meridian used by
   * {@link sampleAutoMovieFlame}. `mean` is Ā over the keys inside `on`, or
   * over every key when `on` is omitted. A light whose key inside `on` holds
   * `I_on · A / Ā` averages exactly `I_on` over those keys, and the flame's
   * luminance is `I_on / Ā` in cd/m².
   */
  export function compileAutoMovieFlameFlicker(
    cue: Pick<IAutoMovieFlameCue, "id" | "seed" | "size" | "on">,
    duration: number,
  ): ICompileAutoMovieFlameFlickerResult {
    const count: number = Math.floor(duration * KEY_RATE + 1e-9);
    const set: Set<number> = new Set([
      duration,
      ...(cue.on === undefined ? [] : [cue.on.start, cue.on.end]),
    ]);
    for (let k: number = 0; k <= count; ++k) set.add(k / KEY_RATE);
    const times: number[] = [...set]
      .filter((time: number): boolean => time >= 0 && time <= duration)
      .sort((a: number, b: number): number => a - b);
    const flame: IPreparedFlame = prepareFlame(cue);
    const areas: number[] = times.map((time: number): number =>
      flame.readArea(time),
    );
    const inside: boolean[] = times.map((time: number): boolean =>
      cue.on === undefined ? true : cue.on.start <= time && time < cue.on.end,
    );
    let sum: number = 0;
    let keys: number = 0;
    areas.forEach((area: number, index: number): void => {
      if (!inside[index]) return;
      sum += area;
      keys += 1;
    });
    return { times, areas, inside, mean: sum / keys };
  }

  /**
   * Heskestad's mean luminous flame height of a turbulent diffusion flame, `L =
   * 0.235 Q^(2/5) − 1.02 D`, in metres, for a heat release rate `Q` in kW over
   * a fuel bed of diameter `D` in metres (Heskestad, "Luminous heights of
   * turbulent diffusion flames", Fire Safety Journal 5, 1983).
   *
   * The correlation is fitted to pool and burner fires; it can come out zero or
   * negative for a small fire on a wide bed (5 kW on 0.5 m gives −0.063 m),
   * which flame admission refuses rather than drawing.
   */
  export function heskestadFlameHeight(
    heatRelease: number,
    diameter: number,
  ): number {
    return internalHeskestadFlameHeight(heatRelease, diameter);
  }

  /**
   * Puffing frequency of a buoyant pool fire, `f = 1.5 D^(−1/2)` in hertz for a
   * fuel bed of diameter `D` in metres (Cetegen and Ahmed, "Experiments on the
   * periodic instability of buoyant plumes and pool fires", Combustion and
   * Flame 93, 1993): 0.5 m gives 2.12 Hz.
   */
  export function puffingFrequency(diameter: number): number {
    return internalPuffingFrequency(diameter);
  }

  /**
   * The shape of a flame cue at shot-local `seconds`: its surface mesh in the
   * emitter frame (`+Y` up the flame) and its silhouette area.
   *
   * Every value is a closed form of `seconds` and the cue, with no state
   * between samples, so any order of sampling gives the same flame.
   *
   * - `small`: a closed meridian `r0(s) = R · s^0.5 (1 − s)^1.2 / m` over `s = h
   *   / H` in [0, 1], normalized by its maximum `m` so the widest radius is
   *   `R`, displaced by `1 + 0.08 · n(3 s − 2 t, 0)` where `n` is the cue's
   *   seeded gradient noise (Perlin, "Improving noise", ACM TOG 21(3), 2002).
   *   The noise domain falls with time, so features travel up the flame. The
   *   tip sways sideways by `0.1 H` times noise read at 2 Hz, bending each ring
   *   in proportion to `s²`. An isolated candle flame burns steadily in still
   *   air (Kitahata et al., "Oscillation and synchronization in the combustion
   *   of candles", J. Phys. Chem. A 113, 2009), so a small flame does not
   *   pulse; treating lighter, torch and lantern flames the same way is a
   *   provisional choice, as are the 8 %, 10 % and 2 Hz amounts.
   * - `open`: Heskestad's luminous height `L` from the heat release and the
   *   diameter, pulsing as `L (1 + 0.25 sin(2π f t + φ))` at the puffing
   *   frequency `f = 1.5 D^(−1/2)` (Cetegen and Ahmed 1993) with a seeded phase
   *   `φ`, over a meridian `r0(s) = (D/2)(1 − s)^0.8` displaced by 15 % noise
   *   travelling up at `f` cells per second; the 25 % and 15 % depths are
   *   provisional estimates.
   * - `ember`: a flat disc of the cue's radius facing `+Y`, whose glow factor
   *   `1 + 0.1 n(2 t)` varies at 2 Hz.
   *
   * The silhouette area is twice the integral of the displaced meridian radius
   * over height, by the trapezoid rule on the same samples the mesh revolves,
   * for a flame, and the disc's area times its glow factor for an ember.
   */
  export function sampleAutoMovieFlame(
    cue: Pick<IAutoMovieFlameCue, "id" | "seed" | "size">,
    seconds: number,
  ): ISampleAutoMovieFlameResult {
    return prepareSampleAutoMovieFlame(cue)(seconds);
  }

  /**
   * Prepare a flame's shape reader from its seed and size at this call.
   *
   * Each shot-local second returns its own mesh in the emitter frame and
   * silhouette area. Reads can run in any order. Prepare again to use a
   * different seed or size.
   */
  export function prepareSampleAutoMovieFlame(
    cue: Pick<IAutoMovieFlameCue, "seed" | "size">,
  ): (seconds: number) => ISampleAutoMovieFlameResult {
    const flame: IPreparedFlame = prepareFlame(cue);
    const height: number = cue.size.kind === "small" ? cue.size.height : 0;
    return (seconds: number): ISampleAutoMovieFlameResult =>
      samplePreparedFlame(flame, height, seconds);
  }

  /** The result of `compileAutoMovieFlameFlicker`. */
  export interface ICompileAutoMovieFlameFlickerResult {
    /** Strictly increasing key times, seconds. */
    times: number[];

    /** Silhouette area at each key, square metres. */
    areas: number[];

    /** Whether each key lies inside the cue's `[start, end)` interval. */
    inside: boolean[];

    /** Mean area over the keys inside the interval, square metres. */
    mean: number;
  }

  /** The result of `sampleAutoMovieFlame`. */
  export interface ISampleAutoMovieFlameResult {
    /** Flame surface or ember disc in the emitter frame, `+Y` up the flame. */
    mesh: IAutoMovieMesh;

    /** Silhouette area at the sampled instant, square metres. */
    area: number;
  }

  /** Displace the prepared meridian and revolve it at one shot-local second. */
  function samplePreparedFlame(
    flame: IPreparedFlame,
    height: number,
    seconds: number,
  ): ISampleAutoMovieFlameResult {
    const profile: IAutoMovieProfilePoint[] = [];
    const area: number = flame.readArea(
      seconds,
      (x: number, y: number): void => {
        profile.push({ x, y });
      },
    );
    const mesh: IAutoMovieMesh = AutoMovieCoreGeometry.revolveProfile({
      profile,
      segments: SEGMENTS,
    });

    // Sway bends each ring sideways in proportion to the square of its height.
    const sway: number = SMALL_SWAY * height;
    if (sway > 0) {
      const leanX: number = sway * flame.noise(SMALL_RATE * seconds, 3.5, 0.5);
      const leanZ: number = sway * flame.noise(SMALL_RATE * seconds, 5.5, 0.5);
      for (let v: number = 0; v < mesh.positions.length; v += 3) {
        const s: number = mesh.positions[v + 1]! / height;
        mesh.positions[v] = mesh.positions[v]! + leanX * s * s;
        mesh.positions[v + 2] = mesh.positions[v + 2]! + leanZ * s * s;
      }
    }
    return { mesh, area };
  }

  interface IPreparedFlame {
    noise(x: number, y: number, z: number): number;
    readArea(
      seconds: number,
      append?: (radius: number, height: number) => void,
    ): number;
  }

  /** Prepare seeded noise and the cue's undisplaced meridian. */
  function prepareFlame(
    cue: Pick<IAutoMovieFlameCue, "seed" | "size">,
  ): IPreparedFlame {
    const noise: (x: number, y: number, z: number) => number =
      AutoMovieCoreRandom.createGradientNoise3(
        AutoMovieCoreRandom.deriveSeed(String(cue.seed), "flame"),
      );
    const size: IAutoMovieFlameCue["size"] = cue.size;
    if (size.kind === "ember") {
      const radius: number = size.radius;
      const area: number = Math.PI * radius * radius;
      return {
        noise,
        readArea(
          seconds: number,
          append?: (radius: number, height: number) => void,
        ): number {
          append?.(0, 0);
          append?.(radius, 0);
          return area * (1 + EMBER_GLOW * noise(SMALL_RATE * seconds, 0.5, 0.5));
        },
      };
    }

    let readHeight: (seconds: number) => number;
    let readRadius: (s: number) => number;
    let ripple: number;
    let rate: number;
    if (size.kind === "small") {
      const height: number = size.height;
      readHeight = (): number => height;
      const peak: number = powBinary64(1 / 3.4, 0.5) *
        powBinary64(2.4 / 3.4, 1.2);
      readRadius = (s: number): number =>
        (size.radius * powBinary64(s, 0.5) * powBinary64(1 - s, 1.2)) / peak;
      ripple = SMALL_RIPPLE;
      rate = SMALL_RATE;
    } else {
      rate = puffingFrequency(size.diameter);
      const angularRate: number = 2 * Math.PI * rate;
      const phase: number = Math.PI * (1 + noise(0.5, 0.5, 7.5));
      const height: number = heskestadFlameHeight(
        size.heatRelease,
        size.diameter,
      );
      const radius: number = size.diameter / 2;
      readHeight = (seconds: number): number =>
        height * (1 + PUFF_DEPTH * Math.sin(angularRate * seconds + phase));
      readRadius = (s: number): number => radius * powBinary64(1 - s, 0.8);
      ripple = OPEN_RIPPLE;
    }

    const radii: number[] = Array.from(
      { length: MERIDIAN },
      (_: unknown, i: number): number => readRadius(i / MERIDIAN),
    );
    const hasBase: boolean = size.kind === "open";
    return {
      noise,
      readArea(
        seconds: number,
        append?: (radius: number, height: number) => void,
      ): number {
        const height: number = readHeight(seconds);
        const offset: number = rate * seconds;
        let area: number = 0;
        let previousRadius: number = 0;
        let previousHeight: number = 0;
        // The first span of an open flame closes the mesh across its base.
        if (hasBase) append?.(0, 0);
        for (let i: number = 0; i <= MERIDIAN; ++i) {
          const s: number = i / MERIDIAN;
          const y: number = s * height;
          const radius: number =
            i === MERIDIAN
              ? 0
              : Math.max(
                  0,
                  radii[i]! *
                    (1 + ripple * noise(CELLS_PER_HEIGHT * s - offset, 0.5, 0.5)),
                );
          if (i !== 0 || hasBase)
            area += (previousRadius + radius) * (y - previousHeight);
          append?.(radius, y);
          previousRadius = radius;
          previousHeight = y;
        }
        return area;
      },
    };
  }

  /*
   * Planck's constant times the speed of light over Boltzmann's constant, m·K.
   */
  const SECOND_RADIATION: number = 1.438776877e-2;

  /*
   * One piecewise Gaussian lobe of the fit: width `below` left of `mean`, `above`
   * right of it.
   */
  function lobe(
    nm: number,
    mean: number,
    below: number,
    above: number,
  ): number {
    const t: number = (nm - mean) / (nm < mean ? below : above);
    return Math.exp(-0.5 * t * t);
  }

  /*
   * Keys per second of a flame-bound light's intensity track.
   */
  const KEY_RATE: number = 120;

  /*
   * Meridian samples from the flame's base to its tip.
   */
  const MERIDIAN: number = 16;

  /*
   * Angular segments of the revolved flame surface.
   */
  const SEGMENTS: number = 24;

  /*
   * Highest rate, cycles per second, at which a small flame's sway and an ember's
   * glow advance their noise: a provisional estimate that keeps them inside the
   * practical light key grid's 7.5 Hz limit.
   */
  const SMALL_RATE: number = 2;

  /*
   * Provisional estimate: a small flame's radius varies by up to 8 %.
   */
  const SMALL_RIPPLE: number = 0.08;

  /*
   * Provisional estimate: a small flame's tip sways by up to 10 % of its height.
   */
  const SMALL_SWAY: number = 0.1;

  /*
   * Provisional estimate: an open fire's height swings by 25 % each puff.
   */
  const PUFF_DEPTH: number = 0.25;

  /*
   * Provisional estimate: an open fire's radius varies by up to 15 %.
   */
  const OPEN_RIPPLE: number = 0.15;

  /*
   * Provisional estimate: an ember's glow varies by up to 10 %.
   */
  const EMBER_GLOW: number = 0.1;

  /*
   * Noise lattice cells per flame height, so features are a few per flame.
   */
  const CELLS_PER_HEIGHT: number = 3;
}
