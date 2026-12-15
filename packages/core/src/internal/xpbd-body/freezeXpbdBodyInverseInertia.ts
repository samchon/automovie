import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import { freezeXpbdInertiaMap } from "../xpbd-dynamics/freezeXpbdInertiaMap";
import { prepareXpbdBodyInverseInertia } from "./prepareXpbdBodyInverseInertia";

/** Capture the current inverse inertia for the substep. */
export function freezeXpbdBodyInverseInertia(
  body: AutoMovieCoreXpbdBody,
): void {
  body.frozen = freezeXpbdInertiaMap(
    prepareXpbdBodyInverseInertia(body),
  );
}
