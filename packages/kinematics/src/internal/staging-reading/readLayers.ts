import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedLayer,
  IAutoMovieResolvedRig,
  IAutoMovieStagedLayer,
  IAutoMovieStagingLayer,
} from "@automovie/interface";

import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import { bodyLayout } from "./bodyLayout";
import { entryFrameNames } from "./entryFrameNames";
import { findBody } from "./findBody";
import { findMoment } from "./findMoment";
import { readFrame } from "./readFrame";
import { resolveFrame } from "./resolveFrame";

/** Read the matter that lies over the links of a body. What cannot be read is told and left out. */
export function readLayers(
  reading: IReading,
  reader: IReadingEntry,
  body: number,
  layers: readonly IAutoMovieStagingLayer[],
): readonly IAutoMovieResolvedLayer[] {
  const { report } = reading;
  const layout: AutoMovieGeometryRigReadingOperations.IRigLayout | null = bodyLayout(reading, body);
  if (layout === null) return [];
  const seenIds: Set<string> = new Set<string>();
  return layers.flatMap((layer, number): readonly IAutoMovieResolvedLayer[] => {
    const segments: AutoMovieGeometryRigReadingOperations.ReadingPath = [...reader.segments, "layers", number];
    const { id, on, parts, material, repose, patches = [], lays = [], by } = layer;
    if (seenIds.has(id))
      AutoMovieGeometryRigReadingOperations.addFinding(report, {
        kind: "duplicate", segments: [...segments, "id"], value: id, expected: "An id of its own",
        reason: `Two layers are called "${id}".`, fix: "Rename one of them.",
      });
    seenIds.add(id);
    AutoMovieGeometryRigReadingOperations.checkNumber(report, [...segments, "repose"], repose, { above: 0, most: 180, unit: "deg" });
    const bearer: IAutoMovieResolvedRig.IFixed | null = AutoMovieGeometryRigReadingOperations.readRigFrame(
      layout,
      report,
      [...segments, "on"],
      on,
    );
    if (bearer === null) return [];
    const { link }: { readonly link: number } = bearer;
    return [{
      id,
      link,
      ...(parts === undefined ? {} : { parts }),
      material,
      repose,
      patches: patches.map((patch, index) => readPatch(patch, [...segments, "patches", index], link)),
      lays: lays.flatMap((lay, index) => readLay(lay, [...segments, "lays", index])),
      by: by === undefined
        ? null
        : by.flatMap((taker, index) => readTaker(taker, [...segments, "by", index], link)),
    }];
  });

  function readPatch(
    { depth, within }: IAutoMovieStagingLayer.IPatch,
    segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
    link: number,
  ): IAutoMovieStagedLayer.IPatch {
    AutoMovieGeometryRigReadingOperations.checkNumber(report, [...segments, "depth"], depth, {
      above: 0,
      unit: "m",
    });
    if (within === undefined) return { depth, within: null };
    const { site, radius } = within;
    AutoMovieGeometryRigReadingOperations.checkNumber(report, [...segments, "within", "radius"], radius, {
      above: 0,
      unit: "m",
    });
    const at: AutoMovieGeometryRigReadingOperations.ReadingPath = [...segments, "within", "site"];
    const found: IAutoMovieResolvedRig.IFixed | null = AutoMovieGeometryRigReadingOperations.readRigFrame(
      layout!,
      report,
      at,
      site,
    );
    if (found === null) return { depth, within: null };
    if (found.link !== link)
      AutoMovieGeometryRigReadingOperations.addFinding(report, {
        kind: "conflict", segments: at, value: site, expected: "A site on the link that bears the layer",
        reason: `"${site}" is on another link.`, fix: "Name a site of that link, or state a layer for the other one.",
      });
    return { depth, within: { place: found.transform.position, radius } };
  }

  function readLay(
    { during, at, radius, volume, of }: IAutoMovieStagingLayer.ILay,
    segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  ): readonly IAutoMovieResolvedLayer.ILay[] {
    AutoMovieGeometryRigReadingOperations.checkNumber(report, [...segments, "radius"], radius, {
      above: 0,
      unit: "m",
    });
    AutoMovieGeometryRigReadingOperations.checkNumber(report, [...segments, "volume"], volume, {
      above: 0,
      unit: "m3",
    });
    const begin: number = findMoment(reading, reader, during.from, [
      ...segments,
      "during",
      "from",
    ]);
    const end: number = during.to === null
      ? 1
      : findMoment(reading, reader, during.to, [...segments, "during", "to"]);
    if (begin === end && begin >= 0)
      AutoMovieGeometryRigReadingOperations.addFinding(report, {
        kind: "range", segments: [...segments, "during"], expected: "A begin before the end",
        reason: "Matter cannot be laid down in no time.", fix: "Let it last.",
      });
    const frame: IAutoMovieResolvedFrame | null = resolveFrame(
      entryFrameNames(reading, reader),
      report,
      [...segments, "at"],
      readFrame(reading, reader, [...segments, "at"], at),
    );
    const origin: IAutoMovieResolvedLayer.IOrigin | null = of === undefined
      ? null
      : readOrigin(of, [...segments, "of"]);
    if (frame === null) return [];
    if (frame.type !== "fixed") {
      AutoMovieGeometryRigReadingOperations.addFinding(report, {
        kind: "unsupported",
        segments: [...segments, "at"],
        value: at.type,
        expected: "A frame that is rigid in a link or in the world",
        reason: "The place from which the matter comes follows no link.",
        fix: "Name a site of the hand or tool that lays it down.",
      });
      return [];
    }
    return [
      {
        begin,
        end,
        from: { body: frame.body, link: frame.link },
        place: frame.transform.position,
        radius,
        volume,
        of: origin,
      },
    ];
  }

  function readOrigin(
    { body: name, layer }: IAutoMovieStagingLayer.IOrigin,
    segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  ): IAutoMovieResolvedLayer.IOrigin | null {
    const found: number = findBody(
      report,
      reading.bodies,
      [...segments, "body"],
      name,
    );
    if (found < 0) return null;
    const known: readonly string[] = (reading.staging.bodies[found]!.layers ?? []).map(
      ({ id }): string => id,
    );
    const number: number = known.indexOf(layer);
    if (number >= 0) return { body: found, layer: number };
    AutoMovieGeometryRigReadingOperations.refuseName(
      report,
      [...segments, "layer"],
      layer,
      `a layer of "${name}"`,
      known,
    );
    return null;
  }

  function readTaker(
    { body: name, links }: IAutoMovieStagingLayer.ITaker,
    segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
    bearer: number,
  ): readonly IAutoMovieStagedLayer.ILink[] {
    const taker: number = findBody(
      report,
      reading.bodies,
      [...segments, "body"],
      name,
    );
    const own: AutoMovieGeometryRigReadingOperations.IRigLayout | null = taker < 0
      ? null
      : bodyLayout(reading, taker);
    if (own === null) return [];
    const numbers: readonly number[] = links === undefined
      ? own.links.map((_, link): number => link)
      : links.flatMap((link, index): readonly number[] => {
          const found: IAutoMovieResolvedRig.IFixed | null = AutoMovieGeometryRigReadingOperations.readRigFrame(
            own,
            report,
            [...segments, "links", index],
            link,
          );
          return found === null ? [] : [found.link];
        });
    return numbers.flatMap((link) => (taker === body && link === bearer
      ? []
      : [{ body: taker, link }]));
  }
}
