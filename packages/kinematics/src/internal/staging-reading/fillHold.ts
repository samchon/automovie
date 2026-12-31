import type { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieDirections,
  IAutoMovieFrameReference,
} from "@automovie/interface";

import type { IReading } from "./IReading";
import type { PlainFrame } from "./PlainFrame";
import type { PlainStatement } from "./PlainStatement";
import { bodyLayout } from "./bodyLayout";

/**
 * Give a relation that states no directions those of its sites: of `a`, then of `b`. When
 * neither states any, all six are held.
 */
export function fillHold(
  reading: IReading,
  statement: PlainStatement,
): PlainStatement {
  if (statement.type !== "relation" || statement.hold !== undefined)
    return statement;
  return {
    ...statement,
    hold: (siteHold(statement.a) ?? siteHold(statement.b) ?? {}) as NonNullable<typeof statement.hold>,
  };

  function siteHold(frame: PlainFrame): IAutoMovieDirections | undefined {
    let inner: PlainFrame | IAutoMovieFrameReference = frame;
    while (inner.type === "offset") inner = inner.from;
    const body: number | undefined = inner.type === "body"
      ? reading.bodies.get(inner.body)
      : undefined;
    const layout: AutoMovieGeometryRigReadingOperations.IRigLayout | null = body === undefined
      ? null
      : bodyLayout(reading, body);
    if (layout === null || inner.type !== "body" || inner.frame === undefined)
      return undefined;
    const site = layout.names.frames.get(inner.frame);
    return site?.kind === "site"
      ? layout.rig.sites![site.index]!.holds
      : undefined;
  }
}
