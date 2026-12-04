import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";

/** Change the body's mobility and drop its pending kinematic pose. */
export function setXpbdBodyDynamic(
  body: AutoMovieEngineXpbdBody,
  dynamic: boolean,
): void {
  body.dynamic = dynamic;
  body.next = undefined;
}
