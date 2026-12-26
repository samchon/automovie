import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { HumanGirthMiss } from "./HumanGirthMiss";
import type { IHumanGirths } from "./IHumanGirths";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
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
 */
export function prepareHumanLimbTube(
  form: IHumanLimbForm, joints: readonly AutoMovieVector3Tuple[], front: AutoMovieVector3Tuple,
  body: IHumanGirths, miss?: HumanGirthMiss, line?: AutoMovieVector3Tuple, guard: boolean = false, first: number = 0,
): IHumanLimbTube {
  const lay = (stations: IHumanLimbForm["stations"], told?: HumanGirthMiss): IHumanLimbTube =>
    prepareHumanLimbFit({ ...form, stations }, body, told, first)(joints, front, line, guard);
  if (!form.stations.some(({ across }) => across)) return lay(form.stations, miss);
  let shares: readonly number[] = form.stations.map(() => 1);
  let before: readonly number[] = [];
  let step: number = 1;
  for (let round: number = 1; ; ++round) {
    const misses: Parameters<HumanGirthMiss>[] = [];
    const tube: IHumanLimbTube = lay(form.stations.map(({ girth, ...station }, i) => ({
      ...station, girth: Object.fromEntries(Object.entries(girth).map(([tape, share]) => [tape, share * shares[i]!])),
    })), (...one) => misses.push(one));
    const square: Parameters<HumanGirthMiss>[] = [];
    const short: readonly number[] = form.stations.map(({ across, girth, place }) => {
      if (!across) return 0;
      const asked: number = Object.entries(girth).reduce((sum, [tape, share]) => sum + share * (body[tape as keyof IHumanGirths] as number), 0);
      const drawn: number = tapeHumanAcross(tube, joints, place);
      if (Math.abs(asked - drawn) >= EVEN) square.push([Object.keys(girth).join(" with "), place, asked, drawn]);
      return asked / drawn - 1;
    });
    const moved: readonly number[] = short.map((one, i) => one - (before[i] ?? 0));
    const way: number = dot(moved, moved);
    // Where the last step moved no tape, another one would not either.
    if (round === ROUNDS || square.length === 0 || way === 0) {
      for (const one of [...misses, ...square]) miss?.(...one);
      return tube;
    }
    // Two tapes that lie close share their sections, so a full step on each goes past or stays short of both.
    // Source: the dynamic relaxation of Aitken, as https://arxiv.org/abs/1312.5561 states it for coupled solvers.
    if (round > 1) step *= -dot(before, moved) / way;
    before = short;
    shares = shares.map((share, i) => share + step * short[i]!);
  }
}

function dot(a: readonly number[], b: readonly number[]): number {
  return a.reduce((sum, one, i) => sum + one * b[i]!, 0);
}

/** A tape square to the bone agrees to this many millimetres. No tailor reads a tape so closely. */
const EVEN: number = 0.05;
/** The tape of a leaning section changes with its neighbours too. Two more fits meet it on an average arm, and four on the heaviest. */
const ROUNDS: number = 5;
