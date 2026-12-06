import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { prepareXpbdBodyInverseInertia } from "./prepareXpbdBodyInverseInertia";
import { freezeXpbdInertiaMap } from "../xpbd-dynamics/freezeXpbdInertiaMap";

/** Capture the current inverse inertia for the substep. */
export function freezeXpbdBodyInverseInertia(
  body: AutoMovieEngineXpbdBody,
): void {
  body.frozen = freezeXpbdInertiaMap(
    prepareXpbdBodyInverseInertia(body),
  );
}
