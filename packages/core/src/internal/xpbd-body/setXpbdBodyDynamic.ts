import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";

/** Change the body's mobility and drop its pending kinematic pose. */
export function setXpbdBodyDynamic(
  body: AutoMovieCoreXpbdBody,
  dynamic: boolean,
): void {
  body.dynamic = dynamic;
  body.next = undefined;
}
