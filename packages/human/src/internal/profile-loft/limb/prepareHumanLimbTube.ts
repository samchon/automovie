import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { HumanGirthMiss } from "./HumanGirthMiss";
import type { IHumanGirths } from "./IHumanGirths";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbRest } from "./IHumanLimbRest";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import type { layHumanBack } from "./layHumanBack";
import { prepareHumanLimbFit } from "./prepareHumanLimbFit";
import { tapeHumanAcross } from "./tapeHumanAcross";

/**
 * Lay the skin of a form round one person's bones, with the person's girths. A station whose tape
 * lies across the bone while its section still leans gets the section that this tape asks for.
 *
 * @param joints Joints of the trunk or the limb, in millimetres.
 * @param front Direction that the front axis follows at the first bone.
 * @param miss Told of each girth that the skin does not reach.
 * @param line Way across the limb onto which a form with a lean turns its sections.
 * @param first The first station to fit, of those in the form. The skin before it is not to be read then.
 * @param earlier Where the fit of nearly the same form came to rest. This one starts there and comes to the same skin in fewer rounds.
 */
export function prepareHumanLimbTube(
  form: IHumanLimbForm, joints: readonly AutoMovieVector3Tuple[], front: AutoMovieVector3Tuple,
  body: Partial<IHumanGirths>, miss?: HumanGirthMiss, line?: AutoMovieVector3Tuple, guard: boolean = false, first: number = 0,
  earlier?: IHumanLimbRest, back?: layHumanBack.IArc,
): IHumanLimbTube {
  let rest: IHumanLimbRest | undefined = earlier;
  const lay = (
    stations: IHumanLimbForm["stations"],
    told?: HumanGirthMiss,
  ): IHumanLimbTube =>
    prepareHumanLimbFit({ ...form, stations }, body, told, first, rest, back)(
      joints,
      front,
      line,
      guard,
    );
  const tapes: readonly ITape[] = form.stations.flatMap((
    { across, girth, place },
  ) => (across === undefined ? [] : Object.entries(girth).map((
    [tape, share],
  ) =>
    ({ tape, level: across === true ? place : across, asked: share * (body[tape as keyof IHumanGirths] as number) }))));
  if (tapes.length === 0) return lay(form.stations, miss);
  // A square tape also cuts the skin of the stations beside its own. So its correction belongs to the measure, and every station that has a
  // share of this measure takes it. A greater factor draws a skin round the smaller one, whose tape is never shorter. The reading therefore
  // rises with the factor, a little less than in proportion, and each round comes nearer from the same side.
  let factors: Readonly<Record<string, number>> = {};
  let prevFactors: Readonly<Record<string, number>> = {};
  let prevDrawn: readonly (number | null)[] | undefined;
  for (let round: number = 1;; ++round) {
    const misses: Parameters<HumanGirthMiss>[] = [];
    const tube: IHumanLimbTube = lay(
      form.stations.map(({ girth, ...station }) => ({
        ...station,
        girth: Object.fromEntries(
          Object.entries(girth).map(([tape, share]) => [
            tape,
            share * (factors[tape] ?? 1),
          ]),
        ),
      })),
      (...one) => misses.push(one),
    );
    const missing: number[] = [];
    const drawn = tapes.map(({ level }, i) =>
      tapeHumanAcross(tube, joints, level, (turn) => {
        missing[i] = turn;
      }),
    );
    const short: boolean = tapes.some(
      ({ asked }, i) => drawn[i] !== null && Math.abs(asked - drawn[i]!) >= EVEN,
    );
    if (round === ROUNDS || !short) {
      for (const one of misses) miss?.(...one);
      tapes.forEach(({ tape, level, asked }, i) => {
        const length = drawn[i]!;
        if (drawn[i] === null)
          miss?.missing?.(tape, level, asked, `The plane misses direction ${missing[i]} degrees.`);
        else if (Math.abs(asked - length) >= EVEN)
          miss?.(tape, level, asked, length);
      });
      return { ...tube, tapes: form.stations.flatMap(({ across, place }) => (across === undefined ? [] : [place])) };
    }
    rest = tube.rest;
    const nextFactors: Record<string, number> = { ...factors };
    tapes.forEach(({ tape, asked }, i) => {
      const length: number | null = drawn[i]!;
      if (length === null) return;
      const factor: number = factors[tape] ?? 1;
      const proportional: number = factor * asked / length;
      const prevFactor: number | undefined = prevFactors[tape];
      const prevLength: number | null | undefined = prevDrawn?.[i];
      if (prevFactor !== undefined && prevLength !== null && prevLength !== undefined) {
        const df: number = factor - prevFactor;
        const slope: number = df !== 0 ? (length - prevLength) / df : 0;
        const baseSlope: number = length / factor;
        if (slope > 0.1 * baseSlope && slope < 10 * baseSlope) {
          const secant: number = factor + (asked - length) / slope;
          nextFactors[tape] = Math.max(0.5 * factor, Math.min(1.5 * factor, secant));
          return;
        }
      }
      nextFactors[tape] = proportional;
    });
    prevFactors = factors;
    prevDrawn = drawn;
    factors = nextFactors;
  }
}

/** A tape square to the bone at a place on it, in bones, with its length in millimetres. */
interface ITape {
  readonly tape: string;
  readonly level: number;
  readonly asked: number;
}

/** A tape square to the bone agrees to this many millimetres. No tailor reads a tape so closely. */
const EVEN: number = 0.05;
/** Secant rounds over coupled oblique tapes across a bent shoulder; normal limbs settle in 2-3 rounds. ESTIMATE: calculated, not read. */
const ROUNDS: number = 8;
