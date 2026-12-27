import { measureOutside } from "../outside-influence/measureOutside";
import { sameInput } from "../span-recalling/sameInput";
import type { IMovement } from "./IMovement";
import type { ITimed } from "./ITimed";
import { playMovement } from "./playMovement";

/**
 * Replay the result of a closed step whose only writes were to its own stated curves.
 * A new root, correction, mass, lock, moving frame or contact needs the full route.
 * Reassemble on today's other curves and measure the outside again. In particular,
 * neither the first play's forces nor its whole-scene check can become the answer.
 */
export function restoreStep(
  timed: ITimed,
  step: number,
  movement: IMovement,
  before: IMovement,
  after: IMovement,
): IMovement | null {
  const bodies = new Set(timed.steps[step]!.stretches.map(({ body }) => body));
  const own = ({ body }: { readonly body: number }): boolean => bodies.has(
    body,
  );
  if (movement.outside.loads.some(({ forces }) => forces.some(own)) ||
      movement.masses.some(({ bodies: group }) => group.some((body) => bodies.has(body))) ||
      movement.gaps?.some(({ a, b }) => own(a) || own(b))) return null;
  const retained = (
    { led, taken, corrections, raised, moved, masses, runs, gaps, rests, sunk, resumed }: IMovement,
  ) =>
    ({
      led,
      taken,
      corrections,
      raised,
      moved,
      masses,
      runs,
      gaps,
      rests,
      sunk,
      resumed,
    });
  if (!sameInput(retained(before), retained(after)) ||
      !sameInput(before.stated.filter(own), movement.stated.filter(own)) ||
      !sameInput(before.pieces.filter(own), movement.pieces.filter(own)) ||
      after.stated.some((one, index) => !own(one) && !sameInput(one, before.stated[index]))) return null;
  const results = new Map(
    after.stated.filter(own).map((one) => [one.body, one]),
  );
  const played = playMovement(timed, {
    ...movement,
    stated: movement.stated.map((one) => results.get(one.body) ?? one),
  });
  if (
    !played.success ||
    !sameInput(played.value.pieces.filter(own), after.pieces.filter(own))
  )
    return null;
  return {
    ...played.value,
    outside: measureOutside(timed, played.value, [...bodies], movement.outside),
  };
}
