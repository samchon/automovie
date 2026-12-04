import { AutoMovieEngineXpbdInertia } from "../../physics/AutoMovieEngineXpbdInertia";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { prepareXpbdBodyInverseInertia } from "./prepareXpbdBodyInverseInertia";

/** Capture the current inverse inertia for the substep. */
export function freezeXpbdBodyInverseInertia(
  body: AutoMovieEngineXpbdBody,
): void {
  body.frozen = AutoMovieEngineXpbdInertia.freeze(
    prepareXpbdBodyInverseInertia(body),
  );
}
