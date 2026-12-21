import { AutoMovieGeometryIllinois } from "@automovie/geometry";
import type {
  IAutoMovieHumanHeadLayout,
  IAutoMovieHumanHeadTape,
  IAutoMovieHumanHeadTapeBrow,
  IAutoMovieHumanHeadTapeSource,
} from "@automovie/interface";

import { humanHeadTapeBrowMaximum } from "../head-tape-brow/humanHeadTapeBrowMaximum";
import { humanHeadTapeSourceOf } from "../head-tape-source/humanHeadTapeSourceOf";

/**
 * Close the retained 1.6..6 cranial diagonal-transfer family on its actual
 * tape. The factory must preserve all four guide curves, public calipers and
 * the original neck/face field below nasion while changing cranial fullness.
 * Ear attachment points must come from that unchanged material region.
 * Existing G supplies the fixed anterior-seat convention independently of the
 * tape target, and posterior tape search stays on the cranial vault above
 * nasion (the occiput station where cranial fullness varies), avoiding
 * downward-tilted oblique cuts across the tape-invariant face/neck below
 * nasion.
 *
 * Cost: every residual is a member whose path maximum needs many complete
 * path measurements. The closure therefore tracks the maximum by
 * continuation between members and certifies only the final member with the
 * complete search (see `solve`), instead of scanning every member completely;
 * the public target, the 1e-8 mm allowance and every refusal are unchanged,
 * and a failed certification repeats the former complete procedure.
 */
export function humanHeadTapeClose(
  plan: IAutoMovieHumanHeadLayout,
  factory: IAutoMovieHumanHeadTape.CloseFactory,
  attachments: readonly IAutoMovieHumanHeadTape.P2[],
  symmetry: "none" | "sagittal" = "none",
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
    symmetry,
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

/**
 * One scalar closure of the family against the public tape.
 *
 * The family's path length increases with the cranial power over the
 * retained 1.6..6 range, so the residual `length - tape` changes sign across
 * it. Its root is found by the engine's Illinois regula falsi
 * (`AutoMovieGeometryIllinois`; Dowell and Jarratt, BIT 11, 1971), which keeps the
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
  symmetry: "none" | "sagittal" = "none",
): IAutoMovieHumanHeadTape.IResult | null {
  const trials: Map<number, Trial> = new Map();
  let best: Trial | null = null;
  let upper: Trial | undefined;
  function trial(power: number): Trial {
    const previous: Trial | undefined = trials.get(power);
    if (previous !== undefined) return previous;
    const member: IAutoMovieHumanHeadTape.IMember = factory(power);
    const reader: IAutoMovieHumanHeadTapeSource.IReader =
      humanHeadTapeSourceOf(member.part);
    function maximum(
      search: IAutoMovieHumanHeadTapeBrow.Mode,
    ): IAutoMovieHumanHeadTape.IPath {
      return humanHeadTapeBrowMaximum(
        reader,
        member.plan.nasion,
        member.plan.landmarks.glabella[1],
        attachments,
        (upper ?? best)?.path.coordinates,
        search,
        symmetry,
        true,
      );
    }
    let path: IAutoMovieHumanHeadTape.IPath = maximum(
      best === null ? "complete" : mode,
    );
    // A lower posterior maximum can persist while the fuller vault creates
    // a longer path near the brow. Confirm a short upper endpoint and track
    // the branch that actually brackets the target from above.
    const missed: boolean = power === 6 &&
      mode === "continued" &&
      path.lengthMm < plan.tape;
    if (missed) path = maximum("complete");
    const current: Trial = { ...member, power, path };
    if ((missed || upper !== undefined) && path.lengthMm >= plan.tape)
      upper = current;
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
  AutoMovieGeometryIllinois.root(
    (power: number): number => trial(power).path.lengthMm - plan.tape,
    1.6,
    6,
    allowance,
    40,
  );
  const selected: Trial = (best as Trial | null) ?? low;
  if (Math.abs(selected.path.lengthMm - plan.tape) > allowance) {
    if (mode === "continued") return null;
    throw new Error(
      `Actual head tape scalar solve is unresolved: ${selected.path.lengthMm} versus ${plan.tape}`,
    );
  }

  // The published path is the complete search's strictly interior maximum
  // on the selected member, whatever search tracked it during the closure.
  const certified: IAutoMovieHumanHeadTape.IPath =
    mode === "complete" && selected.path.coordinates[1] > 2e-7
      ? selected.path
      : humanHeadTapeBrowMaximum(
          humanHeadTapeSourceOf(selected.part),
          selected.plan.nasion,
          selected.plan.landmarks.glabella[1],
          attachments,
          selected.path.coordinates,
          "complete",
          symmetry,
          false,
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

/**
 * One accepted trial and its numerical path maximum.
 */
type Trial = IAutoMovieHumanHeadTape.IMember & {
  power: number;
  path: IAutoMovieHumanHeadTape.IPath;
};
