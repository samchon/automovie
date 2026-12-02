import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineRandom,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanSkill,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionHumanVariationProfile,
  IAutoMovieMotionHumanVariationProfiled,
  IAutoMovieProficiency,
} from "@automovie/interface";

import { HUMAN_VARIATION_DRAW_TRUNCATE } from "../compose/internal/HUMAN_VARIATION_DRAW_TRUNCATE";
import { prepareHumanVariationDrawNormals } from "../compose/internal/humanVariationDrawNormals";
import { prepareHumanCurve } from "../compose/prepared/prepareHumanCurve";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { HumanSkill } from "../skill/internal/HumanSkill";
import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";
import { HUMAN_REACTION_BANDS } from "../compose/internal/HUMAN_REACTION_BANDS";
import { prepareHumanReactionSeconds } from "../compose/internal/humanReactionSeconds";

/**
 * How skill, style and chance shape a performer's movements: every measured
 * quantity a law declares, and the mechanisms the motor-control literature
 * finds change with skill.
 *
 * A law declares only cited novice-to-elite ranges
 * (`IAutoMovieMotionHumanVariation.IRange`) and, through its discipline, the
 * skill differences its own studies measured; this owner computes the rest. A
 * quantity is its range read at the performer's skill, then moved by the
 * character's style and the trial's scatter. The character draw uses their
 * style seed and the quantity. The trial draw uses the take seed, subject,
 * action, occurrence and quantity. That separation preserves an individual
 * motor signature across repeats (Słowiński et al. 2016). The mechanisms are:
 *
 * - variability that falls with skill: a declared scatter (Bril et al. 2010)
 *   and impulse variability's endpoint scatter `k D / T` (Schmidt et al.
 *   1979);
 * - corrective submovements: a primary submovement that undershoots and
 *   scatters, corrected until it lands on the goal (Meyer et al. 1988), so a
 *   novice's movement is less smooth than an elite's (Hogan and Sternad
 *   2009);
 * - freezing and release of degrees of freedom, and the proximal-to-distal
 *   sequence of a kinetic chain (Bernstein 1967; Vereijken et al. 1992;
 *   Putnam 1993);
 * - speed and accuracy: an aimed movement's time by Fitts's law with a
 *   skill-dependent intercept and slope (Fitts 1954; MacKenzie 1992), and its
 *   scatter;
 * - anticipation: postural preparation and the quiet eye before a movement
 *   (Aruin and Latash 1995; Vickers 1996);
 * - reaction: the time from a stimulus to the answer's onset, positive and
 *   skewed toward long times, differing between people and between one
 *   person's trials (Luce 1986; Woods et al. 2015).
 *
 * Use `quantity` for every number a law states that differs with skill (a
 * place's spread, an amplitude, a hold): declare its cited range and read it
 * here, never as a bare constant. Use the mechanism readers inside a command
 * that plans an aimed reach (`submovements`, `accuracy`), a kinetic chain
 * (`coordination`), a movement's preparation (`anticipation`) or a wait on
 * a stimulus (`reaction`). A phase's length needs none of these:
 * `AutoMovieMotionHumanPhases` applies the performer's timing itself. A
 * discipline's own measured differences
 * (`IAutoMovieMotionHumanVariation.IDiscipline`) reach every reader through
 * the law's `discipline`.
 *
 * Every read is closed form and deterministic: the same seed gives the same
 * value, different seeds stay within the truncated scatter, and no refusal
 * depends on the seed. Each returns the report entries of the ranges it read,
 * which the reading command adds to its part's `variations`.
 *
 * The example reads a hammer stroke's amplitude: an illustrative 0.30 m for a
 * novice and 0.22 m for an elite, marked provisional until measured, with
 * Bril et al. 2010's 12 % and 3 % trial-to-trial scatter. The command that
 * strokes by `amplitude.value` lists `amplitude.use` in its part's
 * `variations`.
 *
 * @example
 *   const amplitude = AutoMovieMotionHumanVariation.quantity(context, {
 *     range: {
 *       key: "strike.amplitude",
 *       novice: 0.3,
 *       elite: 0.22,
 *       unit: "m",
 *       source: {
 *         type: "provisional",
 *         missing: "a measured novice and elite hammer stroke amplitude",
 *       },
 *       scatter: [0.12, 0.03],
 *     },
 *   });
 */
export namespace AutoMovieMotionHumanVariation {
  /**
   * Every mechanism's generic range, each reaction sense's included: the shape
   * of {@link MECHANISMS}.
   */
  export interface IMechanismRanges
    extends Required<
      Omit<IAutoMovieMotionHumanVariation.IMechanisms, "reaction">
    > {
    /** The generic simple reaction band of each sense. */
    reaction: Readonly<Required<IAutoMovieMotionHumanVariation.IReactions>>;
  }

  /**
   * The generic ranges of the mechanisms, replaced one by one by a
   * discipline's own (`IAutoMovieMotionHumanVariation.IDiscipline.mechanisms`).
   */
  export const MECHANISMS: Readonly<IMechanismRanges> = {
    submovements: {
      key: "variation.impulse",
      novice: 0.012,
      elite: 0.004,
      unit: "s",
      source: {
        type: "provisional",
        missing:
          "the impulse variability constant k of Schmidt et al. 1979's k D / T measured for novices and elites of one task",
      },
      axis: "path",
    },
    freezing: {
      key: "variation.freezing",
      novice: 0.5,
      elite: 0,
      unit: "",
      source: {
        type: "provisional",
        missing:
          "the distal joints' excursion novices keep against elites' in one task (Vereijken et al. 1992 report the direction)",
      },
      axis: "sequencing",
    },
    lag: {
      key: "variation.lag",
      novice: 0,
      elite: 0.1,
      unit: "",
      source: {
        type: "provisional",
        missing:
          "the onset lag between consecutive segments of a kinetic chain as a share of the movement, by skill (Putnam 1993 reports the sequence)",
      },
      axis: "sequencing",
    },
    quietEye: {
      key: "variation.quietEye",
      novice: 0.357,
      elite: 0.972,
      unit: "s",
      source: {
        type: "cited",
        citation:
          "Vickers 1996, J Exp Psychol Hum Percept Perform 22:342, near-expert and expert basketball free throws",
      },
      axis: "anticipation",
    },
    anticipation: {
      key: "variation.anticipation",
      novice: 0.03,
      elite: 0.1,
      unit: "s",
      source: {
        type: "provisional",
        missing:
          "the onset of anticipatory postural adjustments before a voluntary movement by skill (Aruin and Latash 1995 place it about 50 ms before)",
      },
      axis: "anticipation",
    },
    intercept: {
      key: "variation.intercept",
      novice: 0.2,
      elite: 0.1,
      unit: "s",
      source: {
        type: "provisional",
        missing:
          "Fitts's intercept a for aimed reaching by novices and elites of one task (MacKenzie 1992 reports a for trained subjects only)",
      },
      axis: "speed",
    },
    slope: {
      key: "variation.slope",
      novice: 0.16,
      elite: 0.1,
      unit: "s",
      source: {
        type: "provisional",
        missing:
          "Fitts's slope b in seconds per bit for aimed reaching by novices and elites of one task",
      },
      axis: "speed",
    },
    undershoot: {
      key: "variation.undershoot",
      novice: 0.07,
      elite: 0.03,
      unit: "",
      source: {
        type: "provisional",
        missing:
          "the primary submovement's undershoot by skill (Elliott, Helsen and Chua 2001 report it as a share of the distance)",
      },
      axis: "path",
    },
    coupling: {
      key: "variation.coupling",
      novice: 0.9,
      elite: 0.3,
      unit: "",
      source: {
        type: "provisional",
        missing:
          "the cross-correlation of a chain's joint angles by skill (Vereijken et al. 1992 report its fall with practice)",
      },
      axis: "sequencing",
    },
    reaction: HUMAN_REACTION_BANDS,
  };

  /**
   * The smallest goal width an aimed movement's time reads, metres: a point
   * goal is reached within this tolerance, so Fitts's index stays finite.
   */
  export const POINT: number = 0.01;

  /**
   * The endpoint tolerance of a movement in free space, metres: a movement
   * with no goal to stop on ends anywhere within it, so its time follows
   * Fitts's law at this width.
   */
  export const FREE: number = 0.1;
  /**
   * The share of a quantity's scatter variance that is the performer's own
   * style, the same in every repeat; the rest is each instance's.
   */
  export const STYLE: number = 0.5;

  /**
   * The most submovements an aimed movement takes: the primary and its
   * corrections.
   */
  export const STROKES: number = 4;

  /**
   * A measured quantity for this performer and occurrence: its range read at
   * the performer's skill on the range's axis (`path` when absent), moved
   * by the performer's style and the instance's scatter.
   *
   * Use it for every number a law states that differs with skill; a constant
   * that does not differ with skill belongs in `AutoMovieMotionHumanDefaults`
   * instead, and a categorical count in {@link choice}.
   *
   * The scatter is the range's coefficient of variation at that skill; a share
   * of its variance (the range's `style`, `STYLE` when absent) is the
   * character's draw, keyed by the character's style seed and the quantity. The
   * take seed and subject id identify that character draw when no style seed is
   * given. The rest is the trial's scatter, keyed by the take seed, subject,
   * action, instance, quantity and repeat (`repeat`, 0 when absent). Each draw
   * is a standard normal truncated at two spreads.
   *
   * A refusal never depends on the seed: an owner that judges a varied
   * quantity's feasibility judges its nominal value (the range read at the
   * skill, with no draw), and shrinks the spread until the two-spread
   * envelope fits the feasible bound, as {@link offset} does. No refusal.
   *
   * @param context The occurrence's context, whose skill, performer and
   *   draws apply.
   * @param props The declared range, the skill to read it at and the
   *   repeat.
   * @returns The value and its report entry.
   */
  export function quantity(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanVariation.IQuantity,
  ): IAutoMovieMotionHumanVariation.IQuantified {
    const skill: IAutoMovieMotionHumanSkill = props.skill ?? context.skill;
    const range: IAutoMovieMotionHumanVariation.IRange = props.range;
    const mean: number = read(skill, range);
    const cv: number = scatter(skill, range);
    const value: number =
      cv === 0
        ? mean
        : mean * (1 + cv * prepareDraw(context, range)(props.repeat ?? 0));
    return { value, use: { key: range.key, value, source: range.source } };
  }

  /**
   * A categorical quantity for this occurrence: one of its options, drawn
   * by weight once per instance (keyed like a range's instance draw), such
   * as how many cycles a listener's nod takes.
   *
   * @param context The occurrence's context.
   * @param props The options and their weights.
   * @returns The value and its report entry.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` with no option or a
   *   weight that is not positive (axis `options`).
   */
  export function choice(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanVariation.IChoice,
  ): IAutoMovieMotionHumanVariation.IQuantified {
    if (
      props.options.length === 0 ||
      props.options.some(
        (o: IAutoMovieMotionHumanVariation.IOption): boolean => !(o.weight > 0),
      )
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "options",
        value: props.options.length,
        reason: "a choice needs at least one option, each with a positive weight",
        fix: "give the options positive weights",
      });
    const total: number = props.options.reduce(
      (sum: number, o: IAutoMovieMotionHumanVariation.IOption): number =>
        sum + o.weight,
      0,
    );
    const u: number =
      context.random(`variation/${props.key}/choice`).float(0) * total;
    // The first option whose running weight passes the draw; the last when
    // rounding leaves the draw at the total.
    let below: number = 0;
    let picked: IAutoMovieMotionHumanVariation.IOption =
      props.options[props.options.length - 1]!;
    for (const option of props.options) {
      below += option.weight;
      if (u < below) {
        picked = option;
        break;
      }
    }
    return {
      value: picked.value,
      use: { key: props.key, value: picked.value, source: props.source },
    };
  }

  /**
   * A seeded offset around a nominal value for this occurrence: an aimed
   * hand's endpoint error, a released prop's scatter, a landing's spread.
   *
   * Use it wherever an owner varies a place or an amount by a deviation it has
   * read (`accuracy(...).scatter`), so no owner draws randomness itself. Each
   * component is a standard normal truncated at two spreads, drawn once per
   * instance and keyed by `key`; the deviation is shrunk by one factor of at
   * most 1 until the largest offset the truncation allows fits `bound`, so no
   * value piles up at the bound and a refusal judged on the nominal value
   * never depends on the seed.
   *
   * @param context The occurrence's context, whose draws apply.
   * @param props The key, the deviation, the bound and the dimensions.
   * @returns The offset and its report entry.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on a negative deviation
   *   or bound (axis `deviation` or `bound`); give 0 or more.
   */
  export function offset(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanVariation.IOffset,
  ): IAutoMovieMotionHumanVariation.IOffsetted {
    nonNegative("deviation", props.deviation, "");
    nonNegative("bound", props.bound, "");
    const reach: number =
      HUMAN_VARIATION_DRAW_TRUNCATE * Math.sqrt(props.dimensions);
    const sigma: number =
      props.deviation * Math.min(1, props.bound / (reach * props.deviation || 1));
    const normals: number[] =
      sigma === 0
        ? Array.from({ length: props.dimensions }, (): number => 0)
        : prepareHumanVariationDrawNormals(props.dimensions)({
            random: context.random(`variation/${props.key}/offset`),
            index: 0,
          });
    const offset: number[] = normals.map((z: number): number => sigma * z);
    return {
      offset,
      use: {
        key: props.key,
        value: Math.hypot(...offset),
        source: {
          type: "derived",
          formula:
            "a standard normal per component truncated at TRUNCATE spreads, times the caller's deviation shrunk to fit its bound",
          from: [],
        },
      },
    };
  }

  /**
   * A discipline's fault, weighed for this performer and occurrence: the
   * fault's shape, a part of tracks, scaled by how strongly and whether the
   * fault appears.
   *
   * Use it for every movement that marks a lack of skill in a discipline (a
   * guard that drops after a punch, a head lifted to breathe): build the
   * fault's shape from owner commands as the full fault, and pass it here; the
   * law never sees the weight. The weight is the fault's `weight` range read
   * at the skill and moved by the performer's style (the same in every
   * repeat), times 0 or 1 by the instance's draw against its `chance` range;
   * every track's weight is multiplied by it, and at 0 the part has no
   * track. The part reports `<key>.weight` and `<key>.chance` in its
   * variations. Feasibility is judged on the part at full weight, so no
   * refusal depends on the seed.
   *
   * @param context The occurrence's context, whose discipline declares the
   *   fault.
   * @param props The fault's key and shape.
   * @returns The weighed part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on a key the discipline
   *   does not declare (axis `key`; declare the fault in the discipline's
   *   `faults`), or a part with anything but tracks and their inputs (events,
   *   contacts, claims, holds, wears, mounts, drives, launches, cues, weapons,
   *   forces, limits, a wielded tool, named modifiers, flights or an end),
   *   which cannot be weighed (axis `part`; build the fault
   *   from tracks only).
   */
  export function fault(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanVariation.IFaultProps,
  ): IAutoMovieMotionHumanPreparedPart {
    const declared: readonly IAutoMovieMotionHumanVariation.IFault[] =
      (props.discipline ?? context.discipline)?.faults ?? [];
    const found: IAutoMovieMotionHumanVariation.IFault | undefined =
      declared.find(
        (f: IAutoMovieMotionHumanVariation.IFault): boolean =>
          f.key === props.key,
      );
    if (found === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "key",
        value: props.key,
        feasible: {
          kind: "alternatives",
          values: declared.map(
            (f: IAutoMovieMotionHumanVariation.IFault): string => f.key,
          ),
        },
        reason: `the discipline declares no fault "${props.key}"`,
        fix: "declare the fault in the discipline's faults, or name a declared one",
      });
    const part: IAutoMovieMotionHumanPreparedPart = props.part;
    if (
      part.events.length !== 0 ||
      part.contacts.length !== 0 ||
      part.claims.length !== 0 ||
      part.holds.length !== 0 ||
      part.wears.length !== 0 ||
      part.mounts.length !== 0 ||
      part.drives.length !== 0 ||
      part.launches.length !== 0 ||
      part.cues.length !== 0 ||
      part.weapons.length !== 0 ||
      part.forces.length !== 0 ||
      part.limits.length !== 0 ||
      part.wields !== undefined ||
      (part.modifiers?.length ?? 0) !== 0 ||
      part.flights !== 0 ||
      part.ends !== undefined ||
      part.tracks.some(
        ({ type }: IAutoMovieMotionHumanPreparedTrack): boolean =>
          type === "limb" || type === "prop" || type === "aim",
      )
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "part",
        value: props.key,
        reason: `the fault "${props.key}" carries more than tracks, which a weight cannot scale`,
        fix: "build the fault's shape from tracks only",
      });
    const skill: IAutoMovieMotionHumanSkill = props.skill ?? context.skill;
    const strength: number = Math.min(
      1,
      Math.max(
        0,
        quantity(context, { range: { ...found.weight, style: 1 }, skill })
          .value,
      ),
    );
    const chance: number =
      found.chance === undefined ? 1 : read(skill, found.chance);
    const appears: boolean =
      context.random(`variation/${props.key}/chance`).float(0) < chance;
    const weight: number = appears ? strength : 0;
    // A weight scales a track's weight curve, a polynomial, coefficient by
    // coefficient; a track at full weight takes the weight as one held key.
    return {
      ...part,
      tracks:
        weight === 0
          ? []
          : part.tracks.map(
              (
                track: IAutoMovieMotionHumanPreparedTrack,
              ): IAutoMovieMotionHumanPreparedTrack => ({
                ...track,
                weight:
                  track.weight === undefined
                    ? prepareHumanCurve({
                        type: "scalar",
                        keys: [{ type: "stop", time: track.start, value: weight }],
                      })
                    : {
                        ...track.weight,
                        coefficients: track.weight.coefficients.map(
                          (value: number): number => value * weight,
                        ),
                      },
              }),
            ),
      inputs: weight === 0 ? [] : part.inputs,
      variations: [
        ...part.variations,
        {
          key: `${props.key}.weight`,
          value: weight,
          source: found.weight.source,
        },
        {
          key: `${props.key}.chance`,
          value: chance,
          source: (found.chance ?? found.weight).source,
        },
      ],
    };
  }

  /**
   * An aimed movement as a primary submovement and its corrections (Meyer et
   * al. 1988, the optimised submovement model).
   *
   * The primary submovement covers the distance less the undershoot
   * (`MECHANISMS.undershoot`). While the error left exceeds half the goal's
   * width, a correction covers it with its own undershoot; the last submovement
   * lands on the goal. Every submovement, the primary included, takes the time
   * the performer's aimed movement of its size takes ({@link accuracy}), as the
   * optimised submovement model times each one, and the submovements are laid
   * end to end and scaled into the movement's duration, each minimum-jerk over
   * its own window, so a short movement hurries its primary and its corrections
   * alike. Each is scattered by impulse variability `k D / T` over its own
   * aimed time (Schmidt et al. 1979; `MECHANISMS.submovements`). A novice, with
   * larger `k` and undershoot, makes more corrections and a less smooth
   * movement than an elite (Hogan and Sternad 2009).
   *
   * @param context The occurrence's context.
   * @param props The movement's key, distance, goal width and duration.
   * @returns The submovements and the progress they add up to.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on a negative distance
   *   or goal width (axis `distance` or `target`), or a duration that is not
   *   positive (axis `duration`).
   */
  export function submovements(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanVariation.ISubmovements,
  ): IAutoMovieMotionHumanVariation.IMovement {
    nonNegative("distance", props.distance, "m");
    nonNegative("target", props.target, "m");
    positive("duration", props.duration);
    const skill: IAutoMovieMotionHumanSkill = props.skill ?? context.skill;
    const own: IAutoMovieMotionHumanVariation.IMechanisms | undefined =
      mechanisms(context, props.discipline);
    const impulse: IAutoMovieMotionHumanVariation.IRange =
      own?.submovements ?? MECHANISMS.submovements;
    const k: number = read(skill, impulse);
    const undershoot: IAutoMovieMotionHumanVariation.IRange =
      own?.undershoot ?? MECHANISMS.undershoot;
    const under: number = read(skill, undershoot);
    const fitts: IFitts = prepareLaw(own, skill);
    const uses: IAutoMovieMotionHumanVariation.IUse[] = [
      { key: impulse.key, value: k, source: impulse.source },
      { key: undershoot.key, value: under, source: undershoot.source },
      ...fitts.uses,
    ];
    if (props.distance === 0)
      return movement([{ amplitude: 0, duration: props.duration }], uses);
    // Each submovement aims at the error left, short by the undershoot and
    // scattered by impulse variability, in the performer's own aimed time for
    // that error, the primary as every correction (Meyer et al. 1988). Timed
    // by the whole duration while its corrections took their own times, a
    // primary was left the smaller share the shorter the duration: a held
    // mug's 178 mm carry over 0.265 s got 59% of it.
    const durationOf: (distance: number) => number = fitts.prepareDuration(
      props.target,
    );
    const drawn: (index: number) => number = prepareInstance(
      context,
      `${props.key}/stroke`,
    );
    const goal: number = props.target / 2;
    const kept: number = 1 - under;
    const strokes: ISpan[] = [];
    let left: number = props.distance;
    for (let i: number = 0; i < STROKES; ++i) {
      const duration: number = durationOf(Math.abs(left));
      if (i === STROKES - 1 || Math.abs(left) <= goal) {
        strokes.push({ amplitude: left, duration });
        break;
      }
      const sigma: number = (k * Math.abs(left)) / duration;
      const covered: number = left * kept + sigma * drawn(i);
      strokes.push({ amplitude: covered, duration });
      left -= covered;
      if (Math.abs(left) <= goal) break;
    }
    // A primary that already lands within the goal is the whole movement; a
    // correction otherwise closes the residual on the goal.
    const last: ISpan = strokes.at(-1)!;
    const residual: number =
      props.distance -
      strokes.reduce((sum: number, s: ISpan): number => sum + s.amplitude, 0);
    last.amplitude += residual;
    return movement(
      strokes.map((s: ISpan): ISpan => ({
        amplitude: s.amplitude / props.distance,
        duration: s.duration,
      })),
      uses,
    );
  }

  /**
   * How a performer recruits a chain of segments, proximal to distal: a
   * novice freezes the distal segments and moves the chain as one coupled
   * block, an elite releases them and starts each after the one before it
   * (Bernstein 1967; Vereijken et al. 1992; Putnam 1993).
   *
   * Segment `i` of `n` keeps `1 - f i / (n - 1)` of its excursion, `f` the
   * frozen share (`MECHANISMS.freezing`); it starts `i l T` seconds after the
   * movement, `l` the lag share (`MECHANISMS.lag`) and `T` its duration; the
   * coupling is `MECHANISMS.coupling` at the skill. All three read the `sequencing`
   * axis.
   *
   * @param context The occurrence's context.
   * @param props The number of segments and the movement's duration.
   * @returns The gains, onsets and coupling.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on fewer than one
   *   segment (axis `segments`) or a duration that is not positive (axis
   *   `duration`).
   */
  export function coordination(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanVariation.ICoordination,
  ): IAutoMovieMotionHumanVariation.ICoordinated {
    if (!(props.segments >= 1 && Number.isInteger(props.segments)))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "segments",
        value: props.segments,
        feasible: {
          kind: "range",
          minimum: 1,
          maximum: null,
          unit: "",
          whole: true,
        },
        reason: `a chain of ${props.segments} segments`,
        fix: "give the chain one or more whole segments",
      });
    positive("duration", props.duration);
    const skill: IAutoMovieMotionHumanSkill = props.skill ?? context.skill;
    const own: IAutoMovieMotionHumanVariation.IMechanisms | undefined =
      mechanisms(context, props.discipline);
    const freezing: IAutoMovieMotionHumanVariation.IRange =
      own?.freezing ?? MECHANISMS.freezing;
    const lagging: IAutoMovieMotionHumanVariation.IRange =
      own?.lag ?? MECHANISMS.lag;
    const frozen: number = read(skill, freezing);
    const lag: number = read(skill, lagging);
    const coupled: IAutoMovieMotionHumanVariation.IRange =
      own?.coupling ?? MECHANISMS.coupling;
    const coupling: number = read(skill, coupled);
    const last: number = Math.max(1, props.segments - 1);
    return {
      gains: Array.from(
        { length: props.segments },
        (_: unknown, i: number): number => 1 - (frozen * i) / last,
      ),
      delays: Array.from(
        { length: props.segments },
        (_: unknown, i: number): number => i * lag * props.duration,
      ),
      coupling,
      uses: [
        { key: freezing.key, value: frozen, source: freezing.source },
        { key: lagging.key, value: lag, source: lagging.source },
        { key: coupled.key, value: coupling, source: coupled.source },
      ],
    };
  }

  /**
   * An aimed movement's time and endpoint scatter at the performer's skill.
   *
   * Use it to size a reach's phase (phases read it for an aimed length) or
   * to judge how far a fast movement strays. The time is Fitts's law in its
   * Shannon form, `a + b log2(D / W + 1)` (Fitts 1954; MacKenzie 1992), with
   * the intercept `a` and slope `b` read at the skill on the `speed` axis
   * (`MECHANISMS.intercept`, `MECHANISMS.slope`) and `W` the goal's width,
   * at least `POINT`. The scatter is impulse variability's `k D / T` over
   * that time (Schmidt et al. 1979; `MECHANISMS.submovements`), so a novice
   * is slower and strays more, and a faster movement strays more.
   *
   * @param context The occurrence's context.
   * @param props The distance and the goal's width.
   * @returns The time, the scatter and the ranges read.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on a negative distance
   *   or goal width (axis `distance` or `target`); give 0 or more metres.
   */
  export function accuracy(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanVariation.IAccuracy,
  ): IAutoMovieMotionHumanVariation.IAccurate {
    nonNegative("distance", props.distance, "m");
    nonNegative("target", props.target, "m");
    const skill: IAutoMovieMotionHumanSkill = props.skill ?? context.skill;
    const own: IAutoMovieMotionHumanVariation.IMechanisms | undefined =
      mechanisms(context, props.discipline);
    const impulse: IAutoMovieMotionHumanVariation.IRange =
      own?.submovements ?? MECHANISMS.submovements;
    const k: number = read(skill, impulse);
    const fitts: IFitts = prepareLaw(own, skill);
    const duration: number = fitts.prepareDuration(props.target)(
      props.distance,
    );
    return {
      duration,
      scatter: (k * props.distance) / duration,
      uses: [{ key: impulse.key, value: k, source: impulse.source }, ...fitts.uses],
    };
  }

  /**
   * A movement in free space at the performer's skill: a swing out of the
   * way, a return to the side, with no goal to stop on.
   *
   * Use it for a transported phase; for a movement that stops on a goal use
   * {@link accuracy}. The time is the performer's Fitts law at the free
   * endpoint tolerance `FREE`, `a + b log2(D / FREE + 1)`.
   *
   * @param context The occurrence's context.
   * @param props The distance; the goal's width is ignored.
   * @returns The time, no scatter, and the ranges read.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on a negative distance
   *   (axis `distance`); give 0 or more metres.
   */
  export function transport(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanVariation.IAccuracy,
  ): IAutoMovieMotionHumanVariation.IAccurate {
    nonNegative("distance", props.distance, "m");
    const skill: IAutoMovieMotionHumanSkill = props.skill ?? context.skill;
    const fitts: IFitts = prepareLaw(
      mechanisms(context, props.discipline),
      skill,
    );
    return {
      duration: fitts.prepareDuration(FREE)(props.distance),
      scatter: 0,
      uses: fitts.uses,
    };
  }

  /**
   * How early a performer prepares a movement: the posture's anticipatory
   * adjustment before it (Aruin and Latash 1995; `MECHANISMS.anticipation`)
   * and the quiet eye's duration on its target (Vickers 1996;
   * `MECHANISMS.quietEye`), both longer for an elite, on the `anticipation`
   * axis.
   *
   * Use it to start a movement's postural preparation or a look's quiet eye
   * before the movement. Skill sets both leads; the seed changes nothing. No
   * refusal.
   *
   * @param context The occurrence's context.
   * @param props The discipline and the skill.
   * @returns The two leads.
   */
  export function anticipation(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanVariation.IAnticipation,
  ): IAutoMovieMotionHumanVariation.IAnticipated {
    const skill: IAutoMovieMotionHumanSkill = props.skill ?? context.skill;
    const own: IAutoMovieMotionHumanVariation.IMechanisms | undefined =
      mechanisms(context, props.discipline);
    const preparing: IAutoMovieMotionHumanVariation.IRange =
      own?.anticipation ?? MECHANISMS.anticipation;
    const resting: IAutoMovieMotionHumanVariation.IRange =
      own?.quietEye ?? MECHANISMS.quietEye;
    const posture: number = read(skill, preparing);
    const gaze: number = read(skill, resting);
    return {
      posture,
      gaze,
      uses: [
        { key: preparing.key, value: posture, source: preparing.source },
        { key: resting.key, value: gaze, source: resting.source },
      ],
    };
  }

  /**
   * How long a performer takes to answer a stimulus it waits for: a partner's
   * move it follows, a word of command it starts on, a push it feels.
   *
   * Use it wherever a law or an owner waits on a stimulus and its author
   * states no delay, so no owner draws a reaction itself; name the sense the
   * stimulus reaches (`sense`, sight when absent) and what it is (`stimulus`,
   * such as the partner's instant or goal), and give each further reaction to
   * the same stimulus its own `repeat`, so two waits in one act differ while
   * the performer's style holds. The range is that sense's
   * band of `MECHANISMS.reaction`, read on its axis (`reaction`), unless the
   * discipline states its own band. The generic bands are a simple reaction
   * the same at every skill, since simple reaction time does not differ with
   * sport skill (Kida, Oda and Matsumura 2005): 0.213 s seen (Woods et al.
   * 2015), 0.183 s heard and 0.197 s felt, by each sense's within-subject
   * ratio to sight (Shelton and Kumar 2010; Forster et al. 2002). A
   * discipline whose studies measured a skill difference, such as a combat
   * sport's choice reaction, replaces a band with its own citation.
   *
   * A reaction time is positive and skewed toward long times (Luce 1986), so
   * the draw is log-normal with the band's mean and coefficient of variation:
   * the performer's style and the instance's scatter, each a standard normal
   * truncated at two spreads, are combined by the
   * band's `style` share and taken as the log's deviation. The generic bands
   * thus give from about 0.10 s heard to 0.37 s seen, with no floor: a
   * response faster than about 0.1 s anticipates the stimulus rather than
   * reacts to it, which is the author's to state. The same seed gives the same
   * time. No refusal.
   *
   * @param context The occurrence's context.
   * @param props The stimulus's sense and name, the repeat, the discipline
   *   and the skill.
   * @returns The reaction time and the band read.
   */
  export function reaction(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanVariation.IReaction,
  ): IAutoMovieMotionHumanVariation.IReacted {
    const skill: IAutoMovieMotionHumanSkill = props.skill ?? context.skill;
    const sense: keyof IAutoMovieMotionHumanVariation.IReactions =
      props.sense ?? "seen";
    const bands: IAutoMovieMotionHumanVariation.IReactions | undefined =
      mechanisms(context, props.discipline)?.reaction;
    const range: IAutoMovieMotionHumanVariation.IRange =
      sense === "seen"
        ? (bands?.seen ?? MECHANISMS.reaction.seen)
        : sense === "heard"
          ? (bands?.heard ?? MECHANISMS.reaction.heard)
          : (bands?.touch ?? MECHANISMS.reaction.touch);
    const duration: number = prepareHumanReactionSeconds(
      skill,
      range,
    )(
      prepareDraw(
        context,
        range,
        props.stimulus === undefined
          ? range.key
          : `${range.key}:${props.stimulus}`,
      )(props.repeat ?? 0),
    );
    return {
      delay: duration,
      uses: [{ key: range.key, value: duration, source: range.source }],
    };
  }

  /**
   * Read a body type's gait, stoop, width, speed and proportions.
   *
   * Give the result's gait to `AutoMovieMotionHumanBase.travel`, or the profile
   * itself to `AutoMovieMotionHumanStep.locomote`. For one measured quantity use
   * `quantity`.
   *
   * The values come from measured gait data and scale with the performer's size by
   * dynamic similarity. Skill moves them within the measured range, and the seed
   * draws the performer's own values.
   *
   * Modeled on Anny `8f35dc2`, `src/anny/models/phenotype.py`: age and body-type
   * parameters. Source: Sutherland et al. 1980 (children); Judge et al. 1996
   * (elderly); Nolan et al. 2003 (prosthetic); Foti et al. 2000 (pregnant); DeVita
   * and Hortobágyi 2003 (obese).
   *
   * @param context The occurrence's context, whose body, skill and draws apply.
   * @param props The body type and its details.
   * @returns The gait, posture and proportions.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `age`, `week` or `bmi`
   *   outside the measured range, with it: give one inside.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function profile(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanVariationProfile,
  ): IAutoMovieMotionHumanVariationProfiled {
    // Calls AutoMovieMotionHumanVariation.quantity.
    return pendingAuthoringMember(
      "AutoMovieMotionHumanVariation.profile",
      [context, props],
    );
  }
}

/*
 * One submovement before it is scaled into its movement.
 */
interface ISpan {
  /*
   * The distance it covers: metres, or a share of the movement's distance
   * once scaled.
   */
  amplitude: number;

  /*
   * Its own seconds, before the movement's are shared out.
   */
  duration: number;
}

/*
 * A performer's Fitts law: the intercept and slope read at the skill, and the
 * time of a movement of a distance to a goal of a width.
 */
interface IFitts {
  /*
   * The time of a movement to a goal of a width by its distance, seconds.
   */
  prepareDuration: (width: number) => (distance: number) => number;

  /*
   * The two ranges read.
   */
  uses: readonly IAutoMovieMotionHumanVariation.IUse[];
}

/*
 * The performer's Fitts law in its Shannon form, the goal at least `POINT`
 * wide.
 */
function prepareLaw(
  own: IAutoMovieMotionHumanVariation.IMechanisms | undefined,
  skill: IAutoMovieMotionHumanSkill,
): IFitts {
  const intercept: IAutoMovieMotionHumanVariation.IRange =
    own?.intercept ?? AutoMovieMotionHumanVariation.MECHANISMS.intercept;
  const slope: IAutoMovieMotionHumanVariation.IRange =
    own?.slope ?? AutoMovieMotionHumanVariation.MECHANISMS.slope;
  const a: number = read(skill, intercept);
  const b: number = read(skill, slope);
  return {
    prepareDuration: (width: number): ((distance: number) => number) => {
      const goal: number = Math.max(AutoMovieMotionHumanVariation.POINT, width);
      return (distance: number): number =>
        a + b * Math.log2(distance / goal + 1);
    },
    uses: [
      { key: intercept.key, value: a, source: intercept.source },
      { key: slope.key, value: b, source: slope.source },
    ],
  };
}

/*
 * A range read at a skill on its axis.
 */
function read(
  skill: IAutoMovieMotionHumanSkill,
  range: IAutoMovieMotionHumanVariation.IRange,
): number {
  const axis: IAutoMovieProficiency.Axis = range.axis ?? "path";
  return HumanSkill.quantity(skill, axis, range.novice, range.elite);
}

/*
 * The discipline's own ranges of the mechanisms, which replace the generic
 * ones.
 */
function mechanisms(
  context: IAutoMovieMotionHumanActionContext,
  discipline: IAutoMovieMotionHumanVariation.IDiscipline | undefined,
): IAutoMovieMotionHumanVariation.IMechanisms | undefined {
  return (discipline ?? context.discipline)?.mechanisms;
}

/*
 * A range's coefficient of variation at a skill, on the range's axis; 0 when
 * it declares no scatter.
 */
function scatter(
  skill: IAutoMovieMotionHumanSkill,
  range: IAutoMovieMotionHumanVariation.IRange,
): number {
  return range.scatter === undefined
    ? 0
    : HumanSkill.quantity(
        skill,
        range.axis ?? "path",
        range.scatter[0],
        range.scatter[1],
      );
}

/*
 * A range's combined draw in units of its scatter: the performer's style draw,
 * keyed by the range, and the repeat's instance draw, keyed by `key` (the
 * range's own unless a reader names a stimulus), weighed by the range's style
 * share so the sum has unit variance before truncation.
 */
function prepareDraw(
  context: IAutoMovieMotionHumanActionContext,
  range: IAutoMovieMotionHumanVariation.IRange,
  key: string = range.key,
): (repeat: number) => number {
  const share: number = range.style ?? AutoMovieMotionHumanVariation.STYLE;
  const instance: (repeat: number) => number = prepareInstance(context, key);
  if (share === 0) return instance;
  const own: number = style(context, range.key);
  if (share === 1) return (): number => own;
  const styled: number = Math.sqrt(share) * own;
  const scattered: number = Math.sqrt(1 - share);
  return (repeat: number): number => styled + scattered * instance(repeat);
}

/*
 * A character's truncated normal draw. A bound character seed keeps the draw
 * across shots, including shots that use a different subject id. The original
 * take- and subject-keyed stream still drives callers without a style seed.
 */
function style(
  context: IAutoMovieMotionHumanActionContext,
  key: string,
): number {
  return prepareHumanVariationDrawNormals(1)({
    random:
      context.styleSeed === undefined
        ? HumanSkill.stream(context.skill, context.subject, "style", 0, key)
        : AutoMovieEngineRandom.createRandom(
            AutoMovieEngineRandom.deriveSeed(context.styleSeed, "style", key),
          ),
    index: 0,
  })[0]!;
}

/*
 * The instance's draw of a quantity: a truncated standard normal keyed by the
 * film's seed, the performer, the action, its instance, the key and the index
 * (a repeat, or a submovement).
 */
function prepareInstance(
  context: IAutoMovieMotionHumanActionContext,
  key: string,
): (index: number) => number {
  const normals: ReturnType<typeof prepareHumanVariationDrawNormals> =
    prepareHumanVariationDrawNormals(1);
  return (index: number): number =>
    normals({ random: context.random(`variation/${key}/${index}`), index: 0 })[0]!;
}

/*
 * A movement from its submovements laid end to end, each scaled into the
 * movement's duration.
 */
function movement(
  parts: readonly ISpan[],
  uses: readonly IAutoMovieMotionHumanVariation.IUse[],
): IAutoMovieMotionHumanVariation.IMovement {
  const total: number = parts.reduce(
    (sum: number, p: ISpan): number => sum + p.duration,
    0,
  );
  const last: number = parts.length - 1;
  const ends: readonly number[] = parts.reduce(
    (ends: readonly number[], p: ISpan): readonly number[] => [
      ...ends,
      (ends.at(-1) ?? 0) + p.duration / total,
    ],
    [],
  );
  const strokes: IAutoMovieMotionHumanVariation.IStroke[] = parts.map(
    (p: ISpan, i: number): IAutoMovieMotionHumanVariation.IStroke => ({
      start: i === 0 ? 0 : ends[i - 1]!,
      end: i === last ? 1 : ends[i]!,
      amplitude: p.amplitude,
    }),
  );
  // What the submovements before each one cover.
  const before: readonly number[] = strokes.reduce(
    (
      sums: readonly number[],
      s: IAutoMovieMotionHumanVariation.IStroke,
    ): readonly number[] => [...sums, sums.at(-1)! + s.amplitude],
    [0],
  );
  function startAt(index: number): number {
    return strokes[index]!.start;
  }
  const firstAfter: (ratio: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(strokes.length, startAt);
  const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return {
    strokes,
    ratio: (ratio: number): number => {
      const i: number = Math.max(0, firstAfter(ratio) - 1);
      const { start, end, amplitude } = strokes[i]!;
      return (
        before[i]! +
        amplitude *
          (end > start
            ? share((ratio - start) / (end - start))
            : ratio >= start
              ? 1
              : 0)
      );
    },
    uses,
  };
}

/*
 * Refuses a negative length on its axis.
 */
function nonNegative(axis: string, value: number, unit: string): void {
  if (!(value >= 0))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis,
      value,
      feasible: { kind: "range", minimum: 0, maximum: null, unit },
      reason: `a ${axis} of ${value}${unit === "" ? "" : " " + unit}`,
      fix: `give the ${axis} as 0 or more${unit === "m" ? " metres" : unit === "" ? "" : " " + unit}`,
    });
}

/*
 * Refuses a duration that is not positive on its axis.
 */
function positive(axis: string, value: number): void {
  if (!(value > 0))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis,
      value,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: null,
        unit: "s",
        open: "minimum",
      },
      reason: `a movement of ${value} s`,
      fix: "give the movement a positive duration in seconds",
    });
}
