import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type {
  IAutoMovieFrameBody,
  IAutoMovieResolvedFrame,
  IAutoMovieRigSite,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { IDENTITY } from "./IDENTITY";
import type { IFrameNames } from "./IFrameNames";
import type { IReadingReport } from "./IReadingReport";
import type { IRigLayout } from "./IRigLayout";
import type { ReadingPath } from "./ReadingPath";
import { addFinding } from "./addFinding";
import { findBody } from "./findBody";
import { placeOnSurface } from "./placeOnSurface";
import { refuseName } from "./refuseName";

/** Find the link or the loose part and the place in it that a frame of a rig means. */
export function resolveBodyFrame(
  names: IFrameNames,
  report: IReadingReport,
  segments: ReadingPath,
  frame: IAutoMovieFrameBody,
): IAutoMovieResolvedFrame | null {
  const { at } = frame;
  const body: number = findBody(
    report,
    names.bodies,
    [...segments, "body"],
    frame.body,
  );
  const layout: IRigLayout | null = body < 0 ? null : names.layoutOf(body);
  if (layout === null) return null;
  const found = frame.frame === undefined
    ? { kind: "link" as const, index: layout.places.indexOf(0) }
    : layout.names.frames.get(frame.frame);
  if (found === undefined || found.kind === "loose") {
    refuseName(
      report,
      [...segments, "frame"],
      frame.frame!,
      `a link or a site of "${frame.body}"`,
      layout.names.frames.keys(),
    );
    return null;
  }
  if (found.kind === "link") {
    if (at !== undefined)
      addFinding(report, {
        kind: "unsupported", segments: [...segments, "at"], expected: "A site", reason: "A link has no surface, so it has no place on one.",
        fix: "Name a site, or an offset from the link.",
      });
    return at === undefined
      ? {
          type: "fixed",
          body,
          link: layout.places[found.index]!,
          site: -1,
          transform: IDENTITY,
        }
      : null;
  }
  const site: IAutoMovieRigSite = layout.rig.sites![found.index]!;
  const place: IAutoMovieRigidTransform | null = at === undefined
    ? IDENTITY
    : placeOnSurface(layout, report, [...segments, "at"], site, at);
  if (place === null) return null;
  return site.on.type === "loose"
    ? { type: "loose", body, site: found.index, transform: place }
    : {
        type: "fixed",
        body,
        site: found.index,
        link: layout.places[layout.names.frames.get(site.on.id)!.index]!,
        transform: at === undefined
          ? site.on.frame
          : Rigid.prepareCompose(site.on.frame)(place),
      };
}
