import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { ILevelGroup } from "./ILevelGroup";
import type { IMassHeightProgram } from "./IMassHeightProgram";
import type { IMassJump } from "./IMassJump";
import type { IMassSize } from "./IMassSize";
import type { IMassSolution } from "./IMassSolution";
import type { IMassSpan } from "./IMassSpan";
import { cutMassSpans } from "./cutMassSpans";
import { derivePolynomial } from "./derivePolynomial";
import { fallMass } from "./fallMass";
import { flyMass } from "./flyMass";
import { jumpMassState } from "./jumpMassState";
import { keepMassHeight } from "./keepMassHeight";
import { loosenMassHeight } from "./loosenMassHeight";
import { readPolynomial } from "./readPolynomial";
import { solveMassWishes } from "./solveMassWishes";
import { stateMassHeight } from "./stateMassHeight";

/**
 * Find the height of a mass over all phases.
 *
 * It goes first, because the level movement needs the lever that the height gives, and
 * hardly acts back on it. Where nothing asks for a change nothing is solved. Where no height
 * stays within its bounds the nearest one is given, and told.
 *
 * @param rested Whether the spans of the rest behind a free end are given too.
 */
export function solveMassHeight(
  group: ILevelGroup,
  size: IMassSize,
  tolerance: number,
  rested: boolean = false,
): { readonly spans: readonly IMassSpan[]; readonly findings: readonly StagedFinding[] } {
  const { phases, start, end, repeats } = group;
  const kept: IMassSpan[] | undefined = keepMassHeight(
    group,
    cutMassSpans(group, () => 1),
    size.length,
    tolerance,
  );
  const spans: IMassSpan[] = kept ??
    cutMassSpans(group, (phase) => (phases[phase]!.bears ? PARTS : 1));

  const last: IMassSpan = spans[spans.length - 1]!;
  const rests: number = !end && !repeats && phases[last.phase]!.bears
    ? PARTS
    : 0;
  if (kept)
    return { spans: rested && rests ? [...kept, { ...last, begin: last.end, end: last.end + REST * size.time }] : kept, findings: [] };
  const part: number = (REST * size.time) / PARTS;
  const asked: readonly IMassSpan[] = [...spans, ...Array.from({ length: rests }, (
    _,
    index,
  ): IMassSpan => ({
    phase: last.phase, begin: last.end + index * part, end: last.end + (index + 1) * part, height: [],
  }))];
  const program: IMassHeightProgram = stateMassHeight(
    group,
    asked,
    size,
    rests,
  );
  const solution: IMassSolution = solveMassWishes(program);
  const { values, findings } = solution.type === "solved"
    ? { values: solution.values, findings: [] }
    : loosenMassHeight(group, asked, program, size, tolerance);
  if (!values)
    return { spans: (rested ? asked : spans).map((span) => ({ ...span, height: [start.centre.y] })), findings };

  const entry: IMassJump = jumpMassState(phases[0]!, "y");
  let place: number = entry.kept * start.centre.y + entry.place;
  let speed: number = repeats
    ? values[1]!
    : entry.kept * start.velocity.y + entry.speed;
  return { findings, spans: (rested ? asked : spans).map((
    span,
    index,
  ): IMassSpan => {
    const pushed: readonly [number, number] | null = program.pushes[index]!;
    const h: number = span.end - span.begin;
    const height: number[] = pushed
      ? [place, speed, values[pushed[0]]! / 2, (values[pushed[1]]! - values[pushed[0]]!) / (6 * h)]
      : flyMass(place, speed, fallMass(group, span).y);
    // A flight goes on from its own begin, and contacts from what was solved.
    [place, speed] = pushed || asked[index + 1]?.phase !== span.phase
      ? [values[2 * index + 2]!, values[2 * index + 3]!]
      : [readPolynomial(height, h), readPolynomial(derivePolynomial(height), h)];
    return { ...span, height };
  }) };
}

/**
 * Parts of a phase with contacts whose height changes. Trials with 8 kept 240 of 240
 * random jumps and landings within their loads between the knots too.
 */
const PARTS: number = 8;

/** Length of the rest behind a free end, in the time constant of the mass. What is left of a speed then is 5 %. */
const REST: number = 3;
