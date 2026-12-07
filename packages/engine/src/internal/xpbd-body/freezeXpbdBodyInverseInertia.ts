import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { freezeXpbdInertiaMap } from "../xpbd-dynamics/freezeXpbdInertiaMap";
import { prepareXpbdBodyInverseInertia } from "./prepareXpbdBodyInverseInertia";

/** Capture the current inverse inertia for the substep. */
export function freezeXpbdBodyInverseInertia(
  body: AutoMovieEngineXpbdBody,
): void {
  body.frozen = freezeXpbdInertiaMap(
    prepareXpbdBodyInverseInertia(body),
  );
}
