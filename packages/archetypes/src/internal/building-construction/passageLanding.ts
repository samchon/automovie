import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieEnvironmentModule,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { PassageEndpoint } from "./PassageEndpoint";

/**
 * Center on a physical opening's admitted clear section or use the ordinary
 * anchor.
 */
export function passageLanding(
  context: IAutoMovieEnvironmentModule.IContext,
  endpoint: PassageEndpoint,
  width: number,
  height: number | undefined,
): IAutoMovieTransform {
  if (typeof endpoint === "string") return context.anchor(endpoint);
  const id: string = endpoint.opening;
  const left: IAutoMovieTransform = context.anchor(`${id}/clear/left`);
  const right: IAutoMovieTransform = context.anchor(`${id}/clear/right`);
  const head: IAutoMovieTransform = context.anchor(`${id}/clear/head`);
  const span: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    right.translation,
    left.translation,
  );
  const widthAtOpening: number = Math.hypot(span.x, span.z);
  const heightAtOpening: number = head.translation.y - left.translation.y;
  if (
    width > widthAtOpening + 1e-9 ||
    (height !== undefined && height > heightAtOpening + 1e-9)
  )
    throw new Error(
      `passage "${context.id}" does not fit the clear section of opening "${id}"`,
    );
  return {
    ...left,
    translation: AutoMovieEngineVector3.add(
      left.translation,
      AutoMovieEngineVector3.scale(span, 0.5),
    ),
  };
}
