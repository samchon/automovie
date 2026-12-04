import { AutoMovieEngineIllinois } from "@automovie/engine";
import type { IAutoMovieHumanHeadLayout, IAutoMovieHumanHeadTape, IAutoMovieHumanHeadTapeBrow, IAutoMovieHumanHeadTapeSource } from "@automovie/interface";
import { AutoMovieHumanHeadTapeBrow } from "../../../generation/AutoMovieHumanHeadTapeBrow";
import { AutoMovieHumanHeadTapeSource } from "../../../generation/AutoMovieHumanHeadTapeSource";

export function close(
  plan: IAutoMovieHumanHeadLayout,
  factory: IAutoMovieHumanHeadTape.CloseFactory,
  attachments: readonly IAutoMovieHumanHeadTape.P2[],
): IAutoMovieHumanHeadTape.IResult {
  if (
    plan.tape <= 0 ||
    attachments.length === 0 ||
    attachments.some(
      (point: IAutoMovieHumanHeadTape.P2): boolean =>
        point[1] > plan.nasion,
    )
  )
    throw new Error(
      "Head tape needs a positive public target and unchanged below-nasion ear attachment datums",
    );
  const allowance: number = 1e-8 * Math.max(1, plan.scale);

  // A continued closure tracks the path maximum from member to member and
  // certifies the final member by the complete search. Should the complete
  // maximum differ from the tracked one (a different local maximum became
  // the largest), the closure is solved again with the complete search on
  // every member, which is the former procedure.
  const continued: IAutoMovieHumanHeadTape.IResult | null = solve(
    plan,
    factory,
    attachments,
    allowance,
    "continued",
  );
  if (continued !== null) return continued;
  const complete: IAutoMovieHumanHeadTape.IResult | null = solve(
    plan,
    factory,
    attachments,
    allowance,
    "complete",
  );
  if (complete === null)
    throw new Error(
      "Actual head tape complete-search closure did not certify its own final member",
    );
  return complete;
}

/*
 * One scalar closure of the family against the public tape.
 *
 * The family's path length increases with the cranial power over the
 * retained 1.6..6 range, so the residual `length - tape` changes sign across
 * it. Its root is found by the engine's Illinois regula falsi
 * (`AutoMovieEngineIllinois`; Dowell and Jarratt, BIT 11, 1971), which keeps the
 * sign bracket like the former safeguarded secant but replaces its forced
 * bisection on every fourth step by the Illinois halving of a stagnant end,
 * converging superlinearly at this simple root. Each residual is one member
 * with its path maximum; members are memoised by power, and the previous
 * best member's posterior coordinate seeds the next maximum. The final member
 * is re-maximized by the complete search, and the result is published only
 * when that certified length meets the unchanged 1e-8 mm allowance; otherwise
 * null tells the caller to repeat with `complete`.
 */
function solve(
  plan: IAutoMovieHumanHeadLayout,
  factory: (power: number) => IAutoMovieHumanHeadTape.IMember,
  attachments: readonly IAutoMovieHumanHeadTape.P2[],
  allowance: number,
  mode: IAutoMovieHumanHeadTapeBrow.Mode,
): IAutoMovieHumanHeadTape.IResult | null {
  const trials: Map<number, Trial> = new Map();
  let best: Trial | null = null;
  function trial(power: number): Trial {
    const previous: Trial | undefined = trials.get(power);
    if (previous !== undefined) return previous;
    const member: IAutoMovieHumanHeadTape.IMember = factory(power);
    const reader: IAutoMovieHumanHeadTapeSource.IReader =
      AutoMovieHumanHeadTapeSource.of(member.part);
    const current: Trial = {
      ...member,
      power,
      path: AutoMovieHumanHeadTapeBrow.maximum(
        reader,
        member.plan.menton,
        member.plan.landmarks.glabella[1],
        attachments,
        best?.path.coordinates,
        best === null ? "complete" : mode,
      ),
    };
    trials.set(power, current);
    if (
      best === null ||
      Math.abs(current.path.lengthMm - plan.tape) <
        Math.abs(best.path.lengthMm - plan.tape)
    )
      best = current;
    return current;
  }
  const low: Trial = trial(1.6);
  const high: Trial = trial(6);
  if (
    (low.path.lengthMm - plan.tape) *
        (high.path.lengthMm - plan.tape) > 0
  )
    throw new Error(
      `Public head tape has no retained-family bracket: target=${plan.tape}, source lengths=${low.path.lengthMm},${high.path.lengthMm}`,
    );
  AutoMovieEngineIllinois.root(
    (power: number): number => trial(power).path.lengthMm - plan.tape,
    1.6,
    6,
    allowance,
    40,
  );
  const selected: Trial = (best as Trial | null) ?? low;
  if (Math.abs(selected.path.lengthMm - plan.tape) > allowance)
    throw new Error(
      `Actual head tape scalar solve is unresolved: ${selected.path.lengthMm} versus ${plan.tape}`,
    );

  // The published path is the complete search's maximum on the selected
  // member, whatever search tracked it during the closure.
  const certified: IAutoMovieHumanHeadTape.IPath =
    mode === "complete"
      ? selected.path
      : AutoMovieHumanHeadTapeBrow.maximum(
          AutoMovieHumanHeadTapeSource.of(selected.part),
          selected.plan.menton,
          selected.plan.landmarks.glabella[1],
          attachments,
          selected.path.coordinates,
          "complete",
        );
  if (Math.abs(certified.lengthMm - plan.tape) > allowance) return null;
  return {
    plan: selected.plan,
    part: selected.part,
    power: selected.power,
    path: certified,
    targetMm: plan.tape,
  };
}

/*
 * One accepted trial and its numerical path maximum.
 */
type Trial = IAutoMovieHumanHeadTape.IMember & {
  power: number;
  path: IAutoMovieHumanHeadTape.IPath;
};
