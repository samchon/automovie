import {
  AutoMovieGeometryRigReadingOperations,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieFrameBody,
  IAutoMovieResolvedFrame,
  IAutoMovieRigSite,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IMadeRig } from "../rig-making/IMadeRig";
import type { IFrameNames } from "./IFrameNames";
import { findBody } from "./findBody";
import { placeOnSurface } from "./placeOnSurface";

/** Find the link or the loose part and the place in it that a frame of a rig means. */
export function resolveBodyFrame(
  names: IFrameNames,
  report: AutoMovieGeometryRigReadingOperations.IReadingReport,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  frame: IAutoMovieFrameBody,
): IAutoMovieResolvedFrame | null {
  if (frame.surface !== undefined && frame.surface !== "ground" && frame.surface !== "patch") {
    AutoMovieGeometryRigReadingOperations.refuseName(
      report, [...segments, "surface"], frame.surface, "a place surface", ["ground", "patch"],
    );
    return null;
  }
  // A surface location may give findings at the occurrence that asks for it.
  return frame.at !== undefined || !names.fixed
    ? read(names, report, segments, frame)
    : names.fixed(frame.body, frame.frame, () => read(names, report, segments, frame), frame.surface);
}

function read(
  names: IFrameNames,
  report: AutoMovieGeometryRigReadingOperations.IReadingReport,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  frame: IAutoMovieFrameBody,
): IAutoMovieResolvedFrame | null {
  const { at } = frame;
  const body: number = findBody(
    report,
    names.bodies,
    [...segments, "body"],
    frame.body,
  );
  const layout: AutoMovieGeometryRigReadingOperations.IRigLayout | null = body < 0
    ? null
    : names.layoutOf(body);
  if (layout === null) return null;
  const { surfaces } = layout.rig as IMadeRig;
  const name = frame.surface === undefined
    ? frame.frame
    : frame.frame !== undefined && surfaces && Object.hasOwn(surfaces, frame.frame)
      ? surfaces[frame.frame]![frame.surface]
      : undefined;
  const found = frame.frame === undefined && frame.surface === undefined
    ? { kind: "link" as const, index: layout.places.indexOf(0) }
    : name === undefined ? undefined : layout.names.frames.get(name);
  if (found === undefined || found.kind === "loose") {
    AutoMovieGeometryRigReadingOperations.refuseName(
      report,
      [...segments, "frame"],
      frame.frame ?? frame.surface!,
      `a link or a site of "${frame.body}"`,
      layout.names.frames.keys(),
    );
    return null;
  }
  if (found.kind === "link") {
    if (at !== undefined)
      AutoMovieGeometryRigReadingOperations.addFinding(report, {
        kind: "unsupported", segments: [...segments, "at"], expected: "A site", reason: "A link has no surface, so it has no place on one.",
        fix: "Name a site, or an offset from the link.",
      });
    return at === undefined
      ? {
          type: "fixed",
          body,
          link: layout.places[found.index]!,
          site: -1,
          transform: AutoMovieGeometryRigReadingOperations.IDENTITY,
        }
      : null;
  }
  const site: IAutoMovieRigSite = layout.rig.sites![found.index]!;
  const place: IAutoMovieRigidTransform | null = at === undefined
    ? AutoMovieGeometryRigReadingOperations.IDENTITY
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
          : AutoMovieGeometryRigidTransform.prepareCompose(site.on.frame)(place),
      };
}
