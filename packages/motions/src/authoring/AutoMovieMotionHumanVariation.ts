import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanSkill,
  IAutoMovieMotionHumanVariation,
  IAutoMovieProficiency,
} from "@automovie/interface";

import { AutoMovieMotionHumanVariationDraw } from "../compose/internal/AutoMovieMotionHumanVariationDraw";
import { motionHumanTiming } from "../compose/internal/motionHumanTiming";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { HumanSkill } from "../skill/internal/HumanSkill";

/**
 * How skill, style and chance shape a performer's movements: every measured
 * quantity a law declares, and the mechanisms the motor-control literature
 * finds change with skill.
 *
 * A law declares only cited novice-to-elite ranges
 * (`IAutoMovieMotionHumanVariation.IRange`) and, through its discipline, the
 * skill differences its own studies measured; this owner computes the rest.
 * A quantity is its range read at the performer's skill, then moved by the
 * performer's style (a draw keyed by the film's seed, the performer and the
 * quantity, the same in every action) and by the instance's scatter (a draw
 * keyed further by the action and its instance), so a performer repeats an
 * action recognisably, yet never identically, and two performers differ
 * (an individual motor signature, Słowiński et al. 2016). The mechanisms are:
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
 * - speed and accuracy: an aimed movement's time by Fitts's law at the
 *   performer's pace (Fitts 1954), and its scatter;
 * - anticipation: postural preparation and the quiet eye before a movement
 *   (Aruin and Latash 1995; Vickers 1996).
 *
 * Use `quantity` for every number a law states that differs with skill (a
 * place's spread, an amplitude, a hold): declare its cited range and read it
 * here, never as a bare constant. Use the mechanism readers inside a command
 * that plans an aimed reach (`submovements`, `accuracy`), a kinetic chain
 * (`coordination`) or a movement's preparation (`anticipation`). A phase's
 * length needs none of these: `AutoMovieMotionHumanPhases` applies the
 * performer's timing itself. A discipline's own measured differences
 * (`IAutoMovieMotionHumanVariation.IDiscipline`) reach every reader through
 * the law's `discipline`.
 *
 * Every read is closed form and deterministic: the same seed gives the same
 * value, different seeds stay within the truncated scatter, and no refusal
 * depends on the seed. Each returns the report entries of the ranges it read,
 * which the reading command adds to its part's `variations`.
 */
export namespace AutoMovieMotionHumanVariation {
  /**
   * The generic ranges of the mechanisms, replaced one by one by a
   * discipline's own (`IAutoMovieMotionHumanVariation.IDiscipline.mechanisms`).
   */
  export const MECHANISMS: Readonly<
    Required<IAutoMovieMotionHumanVariation.IMechanisms>
  > = {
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
   * the performer's skill (`HumanSkill.quantity` on the range's axis), moved
   * by the performer's style and the instance's scatter.
   *
   * The scatter is the range's coefficient of variation at that skill; a
   * share of its variance (the range's `style`, `STYLE` when absent) is the
   * performer's draw, keyed by the
   * film's seed, the performer and the key, and the rest the instance's,
   * keyed further by the action and its instance. Each draw is a standard
   * normal truncated at `AutoMovieMotionHumanVariationDraw.TRUNCATE` spreads.
   *
   * @param context The occurrence's context, whose skill, performer and
   *   draws apply.
   * @param props The declared range and the skill to read it at.
   * @returns The value and its report entry.
   */
  export function quantity(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanVariation.IQuantity,
  ): IAutoMovieMotionHumanVariation.IQuantified {
    const skill: IAutoMovieMotionHumanSkill = props.skill ?? context.skill;
    const range: IAutoMovieMotionHumanVariation.IRange = props.range;
    const mean: number = read(skill, range);
    const cv: number =
      range.scatter === undefined
        ? 0
        : HumanSkill.quantity(
            skill,
            range.axis ?? "path",
            range.scatter[0],
            range.scatter[1],
          );
    const share: number = range.style ?? STYLE;
    const value: number =
      cv === 0
        ? mean
        : mean *
          (1 +
            cv *
              (Math.sqrt(share) * style(context, range.key) +
                Math.sqrt(1 - share) * instance(context, range.key, 0)));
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
    let below: number = 0;
    const picked: IAutoMovieMotionHumanVariation.IOption =
      props.options.find(
        (o: IAutoMovieMotionHumanVariation.IOption): boolean =>
          u < (below += o.weight),
      ) ?? props.options.at(-1)!;
    return {
      value: picked.value,
      use: { key: props.key, value: picked.value, source: props.source },
    };
  }

  /**
   * An aimed movement as a primary submovement and its corrections (Meyer et   * al. 1988, the optimised submovement model).
   *
   * The primary submovement covers the distance less the undershoot
   * (`UNDERSHOOT`), scattered by impulse variability `k D / T` (Schmidt et
   * al. 1979; `MECHANISMS.submovements`). While the error left exceeds half
   * the goal's width, a correction covers it with its own undershoot and
   * scatter, in the time an aimed movement of that size takes
   * (`motionHumanTiming.aimed`); the last submovement lands on the goal. The
   * submovements are laid end to end and scaled into the movement's
   * duration, each minimum-jerk over its own window, so a novice, with larger
   * `k` and undershoot, makes more corrections and a less smooth movement
   * than an elite (Hogan and Sternad 2009).
   *
   * @param context The occurrence's context.
   * @param props The movement's key, distance, goal width and duration.
   * @returns The submovements and the progress they add up to.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on a negative distance
   *   or goal width (axis `distance` or `target`), or a duration that is not
   *   positive (axis `seconds`).
   */
  export function submovements(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanVariation.ISubmovements,
  ): IAutoMovieMotionHumanVariation.IMovement {
    nonNegative("distance", props.distance, "m");
    nonNegative("target", props.target, "m");
    positive("seconds", props.seconds);
    const skill: IAutoMovieMotionHumanSkill = props.skill ?? context.skill;
    const impulse: IAutoMovieMotionHumanVariation.IRange = mechanism(
      context,
      props.discipline,
      "submovements",
    );
    const k: number = read(skill, impulse);
    const under: number = read(skill, UNDERSHOOT);
    const uses: IAutoMovieMotionHumanVariation.IUse[] = [
      { key: impulse.key, value: k, source: impulse.source },
      { key: UNDERSHOOT.key, value: under, source: UNDERSHOOT.source },
    ];
    if (props.distance === 0)
      return movement([{ amplitude: 0, seconds: props.seconds }], uses);
    // Each submovement aims at the error left, short by the undershoot and
    // scattered by impulse variability over its own time.
    const strokes: ISpan[] = [];
    let left: number = props.distance;
    for (let i: number = 0; i < STROKES; ++i) {
      const seconds: number =
        i === 0
          ? props.seconds
          : motionHumanTiming.aimed(Math.abs(left), props.target);
      if (i === STROKES - 1 || Math.abs(left) <= props.target / 2) {
        strokes.push({ amplitude: left, seconds });
        break;
      }
      const sigma: number = (k * Math.abs(left)) / seconds;
      const covered: number =
        left * (1 - under) +
        sigma * instance(context, `${props.key}/stroke`, i);
      strokes.push({ amplitude: covered, seconds });
      left -= covered;
      if (Math.abs(left) <= props.target / 2) break;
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
        seconds: s.seconds,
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
   * coupling is `COUPLING` at the skill. All three read the `sequencing`
   * axis.
   *
   * @param context The occurrence's context.
   * @param props The number of segments and the movement's duration.
   * @returns The gains, onsets and coupling.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on fewer than one
   *   segment (axis `segments`) or a duration that is not positive (axis
   *   `seconds`).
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
    positive("seconds", props.seconds);
    const skill: IAutoMovieMotionHumanSkill = props.skill ?? context.skill;
    const freezing: IAutoMovieMotionHumanVariation.IRange = mechanism(
      context,
      props.discipline,
      "freezing",
    );
    const lagging: IAutoMovieMotionHumanVariation.IRange = mechanism(
      context,
      props.discipline,
      "lag",
    );
    const frozen: number = read(skill, freezing);
    const lag: number = read(skill, lagging);
    const coupling: number = read(skill, COUPLING);
    const last: number = Math.max(1, props.segments - 1);
    return {
      gains: Array.from(
        { length: props.segments },
        (_: unknown, i: number): number => 1 - (frozen * i) / last,
      ),
      onsets: Array.from(
        { length: props.segments },
        (_: unknown, i: number): number => i * lag * props.seconds,
      ),
      coupling,
      uses: [
        { key: freezing.key, value: frozen, source: freezing.source },
        { key: lagging.key, value: lag, source: lagging.source },
        { key: COUPLING.key, value: coupling, source: COUPLING.source },
      ],
    };
  }

  /**
   * An aimed movement's time and endpoint scatter at the performer's skill:
   * the time an aimed movement of that distance and goal width takes by
   * Fitts's law (Fitts 1954; `motionHumanTiming.aimed`, written for a
   * trained performer) at the performer's pace (`PACE` on the `speed` axis,
   * relative to the trained level), and impulse
   * variability's scatter `k D / T` over that time (Schmidt et al. 1979), so
   * a faster movement scatters more.
   *
   * @param context The occurrence's context.
   * @param props The distance and the goal's width.
   * @returns The time and the scatter.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on a negative distance
   *   or goal width (axis `distance` or `target`).
   */
  export function accuracy(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanVariation.IAccuracy,
  ): IAutoMovieMotionHumanVariation.IAccurate {
    nonNegative("distance", props.distance, "m");
    nonNegative("target", props.target, "m");
    const skill: IAutoMovieMotionHumanSkill = props.skill ?? context.skill;
    const impulse: IAutoMovieMotionHumanVariation.IRange = mechanism(
      context,
      props.discipline,
      "submovements",
    );
    const k: number = read(skill, impulse);
    const pace: number = read(skill, PACE) / read(TRAINED, PACE);
    const seconds: number =
      motionHumanTiming.aimed(props.distance, props.target) * pace;
    return {
      seconds,
      scatter: (k * props.distance) / seconds,
      uses: [
        { key: impulse.key, value: k, source: impulse.source },
        { key: PACE.key, value: pace, source: PACE.source },
      ],
    };
  }

  /**
   * How early a performer prepares a movement: the posture's anticipatory
   * adjustment before it (Aruin and Latash 1995; `MECHANISMS.anticipation`)
   * and the quiet eye's duration on its target (Vickers 1996;
   * `MECHANISMS.quietEye`), both longer for an elite, on the `anticipation`
   * axis.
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
    const preparing: IAutoMovieMotionHumanVariation.IRange = mechanism(
      context,
      props.discipline,
      "anticipation",
    );
    const resting: IAutoMovieMotionHumanVariation.IRange = mechanism(
      context,
      props.discipline,
      "quietEye",
    );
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
  seconds: number;
}

/*
 * The trained performer, the skill the movement-time law is written for.
 */
const TRAINED: IAutoMovieMotionHumanSkill = HumanSkill.resolve(
  { level: "trained" },
  "trained",
);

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
 * A mechanism's range: the discipline's own, else the generic one.
 */
function mechanism(
  context: IAutoMovieMotionHumanActionContext,
  discipline: IAutoMovieMotionHumanVariation.IDiscipline | undefined,
  name: keyof IAutoMovieMotionHumanVariation.IMechanisms,
): IAutoMovieMotionHumanVariation.IRange {
  return (
    (discipline ?? context.discipline)?.mechanisms?.[name] ??
    AutoMovieMotionHumanVariation.MECHANISMS[name]
  );
}

/*
 * The performer's style draw of a quantity: a truncated standard normal keyed
 * by the film's seed, the performer and the key, the same in every action.
 */
function style(
  context: IAutoMovieMotionHumanActionContext,
  key: string,
): number {
  return AutoMovieMotionHumanVariationDraw.normals(
    {
      random: HumanSkill.stream(
        context.skill,
        context.subject,
        "style",
        0,
        key,
      ),
      index: 0,
    },
    1,
  )[0]!;
}

/*
 * The instance's draw of a quantity: a truncated standard normal keyed by the
 * film's seed, the performer, the action, its instance and the key.
 */
function instance(
  context: IAutoMovieMotionHumanActionContext,
  key: string,
  index: number,
): number {
  return AutoMovieMotionHumanVariationDraw.normals(
    { random: context.random(`variation/${key}/${index}`), index: 0 },
    1,
  )[0]!;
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
    (sum: number, p: ISpan): number => sum + p.seconds,
    0,
  );
  let at: number = 0;
  const strokes: IAutoMovieMotionHumanVariation.IStroke[] = parts.map(
    (p: ISpan): IAutoMovieMotionHumanVariation.IStroke => {
      const from: number = at;
      at += p.seconds / total;
      return { from, to: at, amplitude: p.amplitude };
    },
  );
  strokes[strokes.length - 1] = { ...strokes.at(-1)!, to: 1 };
  return {
    strokes,
    progress: (share: number): number =>
      strokes.reduce(
        (sum: number, s: IAutoMovieMotionHumanVariation.IStroke): number =>
          sum +
          s.amplitude *
            (s.to > s.from
              ? AutoMovieEngineMotionSampling.minimumJerkShare(
                  (share - s.from) / (s.to - s.from),
                )
              : share >= s.from
                ? 1
                : 0),
        0,
      ),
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
      reason: `a ${axis} of ${value} ${unit}`,
      fix: `give the ${axis} as 0 or more ${unit === "m" ? "metres" : unit}`,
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
     