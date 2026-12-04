import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { turnXpbdBody } from "./turnXpbdBody";

/** Apply a positional impulse with opposite gains to the two bodies. */
export function applyXpbdPositionPair(
  first: AutoMovieEngineXpbdBody,
  second: AutoMovieEngineXpbdBody | null,
  p: IAutoMovieVector3,
  armA: IAutoMovieVector3,
  armB: IAutoMovieVector3,
): void {
  move(first, p, armA, 1);
  if (second !== null) move(second, p, armB, -1);
}

function move(
  body: AutoMovieEngineXpbdBody,
  p: IAutoMovieVector3,
  arm: IAutoMovieVector3,
  sign: number,
): void {
  if (!body.dynamic) return;
  body.center = AutoMovieEngineVector3.add(
    body.center,
    AutoMovieEngineVector3.scale(p, sign * body.inverseMass()),
  );
  turnXpbdBody(
    body,
    body.frozenInverseInertia(AutoMovieEngineVector3.cross(arm, p)),
    sign,
  );
}
