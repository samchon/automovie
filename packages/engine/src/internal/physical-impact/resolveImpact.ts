import type {
  AutoMovieImpactKind,
  IAutoMovieImpact,
  IAutoMovieImpactBodyState,
  IAutoMovieVector3,
} from "@automovie/interface";

import { EMBED_SPEED } from "./EMBED_SPEED";
import { THROUGH_SPEED } from "./THROUGH_SPEED";
import { THROUGH_TRANSFER } from "./THROUGH_TRANSFER";
import { assertImpactBody } from "./assertImpactBody";
import { add } from "../vectors/vector3";
import { create } from "../vectors/vector3";
import { dot } from "../vectors/vector3";
import { normalize } from "../vectors/vector3";
import { scale } from "../vectors/vector3";
import { subtract } from "../vectors/vector3";

export function resolveImpact(
  a: IAutoMovieImpactBodyState,
  b: IAutoMovieImpactBodyState,
  normal: IAutoMovieVector3,
): IAutoMovieImpact {
  /*
   * Resolve a collision between bodies `a` and `b` across unit contact `normal`
   * (pointing from `a` to `b`) into an abstracted IAutoMovieImpact.
   *
   * Impulse is the textbook normal response, `jn = (1+e)·closing / (1/mₐ +
   * 1/m_b)`, but the **effective restitution and a qualitative kind** come from a
   * cheap, deterministic material heuristic rather than a contact solver: a fast
   * strike into a soft, penetrable body **embeds** (no rebound) or, if very fast
   * and very soft, passes **through** (only a fraction of the momentum
   * transfers); a hard, bouncy pair **bounces**; otherwise it **deflects**.
   * Bodies already separating yield a pure `deflect` with no impulse.
   */
  assertImpactBody("a", a);
  assertImpactBody("b", b);

  const normalLengthSq: number = dot(normal, normal);
  if (normalLengthSq === 0)
    throw new RangeError("impact normal must be non-zero");

  const n: IAutoMovieVector3 = normalize(normal);
  const vRel: IAutoMovieVector3 = subtract(
    b.velocity,
    a.velocity,
  ); // b relative to a
  const vRelN: number = dot(vRel, n);
  const closing: number = -vRelN; // > 0 when approaching

  if (closing <= 0)
    return {
      normal: n,
      speed: 0,
      impulse: create(0, 0, 0),
      velocityA: a.velocity,
      velocityB: b.velocity,
      kind: "deflect",
    };

  const e: number = a.restitution * b.restitution;
  let kind: AutoMovieImpactKind;
  if (b.penetrability >= 0.6 && closing >= EMBED_SPEED)
    kind =
      b.penetrability >= 0.85 && closing >= THROUGH_SPEED ? "through" : "embed";
  else if (e >= 0.5 && b.hardness >= 0.5) kind = "bounce";
  else kind = "deflect";

  // effective restitution + how much of the impulse actually lands
  const eEff: number = kind === "bounce" ? e : 0;
  const transfer: number = kind === "through" ? THROUGH_TRANSFER : 1;

  const invSum: number = 1 / a.mass + 1 / b.mass;
  const jn: number = (transfer * (1 + eEff) * closing) / invSum;
  const impulse: IAutoMovieVector3 = scale(n, jn);

  return {
    normal: n,
    speed: closing,
    impulse,
    velocityA: subtract(
      a.velocity,
      scale(n, jn / a.mass),
    ),
    velocityB: add(
      b.velocity,
      scale(n, jn / b.mass),
    ),
    kind,
  };
}
