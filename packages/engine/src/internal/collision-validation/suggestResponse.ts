import {
  IAutoMovieVector3,
  type IAutoMovieCollisionResponse,
} from "@automovie/interface";

import { BONE_INDEX } from "../skeleton-bones/BONE_INDEX";
import { dot } from "../vectors/vector3/dot";
import { subtract } from "../vectors/vector3/subtract";
import { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";
import { FALLBACK_NORMAL } from "./FALLBACK_NORMAL";
import type { IPenetration } from "./IPenetration";
import type { ISuggestResponseProps } from "./ISuggestResponseProps";
import { impactBody } from "./impactBody";
import { velocity } from "./velocity";

export function suggestResponse(
  props: ISuggestResponseProps,
  penetrations: IPenetration[],
  rate: number,
  posesA: readonly (readonly IAutoMovieVector3[])[],
  posesB: readonly (readonly IAutoMovieVector3[])[],
  gain: number,
): IAutoMovieCollisionResponse {
  const deepest: IPenetration = [...penetrations].sort(
    (x: IPenetration, y: IPenetration): number => y.depth - x.depth,
  )[0]!;
  const prev: number = Math.max(0, deepest.frame - 1);
  const velA: IAutoMovieVector3 = velocity(
    posesA,
    deepest.frame,
    prev,
    BONE_INDEX[deepest.from],
    rate,
  );
  const velB: IAutoMovieVector3 = velocity(
    posesB,
    deepest.frame,
    prev,
    BONE_INDEX[deepest.otherFrom],
    rate,
  );

  const rawNormal: IAutoMovieVector3 = subtract(
    deepest.pointB,
    deepest.pointA,
  );
  const normal: IAutoMovieVector3 =
    dot(rawNormal, rawNormal) > 0
      ? rawNormal
      : FALLBACK_NORMAL;

  return AutoMovieEnginePhysics.suggestCollisionResponse({
    a: impactBody(props.a.body, velA, props.a.node),
    b: impactBody(props.b.body, velB, props.b.node),
    normal,
    gainDegPerImpulse: gain,
    chain: [deepest.otherFrom],
    skeleton: props.b.skeleton,
  });
}
