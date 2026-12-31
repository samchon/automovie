import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigBend,
  IAutoMovieRigSite,
} from "@automovie/interface";

import { findHoldingLink } from "./findHoldingLink";
import { listLinksBehind } from "./listLinksBehind";

/** Find the way of every chain through the tree and test what it states. */
export function readRigEnds(
  layout: AutoMovieGeometryRigReadingOperations.IRigLayout,
  report: AutoMovieGeometryRigReadingOperations.IReadingReport,
): readonly IAutoMovieResolvedRig.IEnd[] {
  const { rig, names, links, places, whole } = layout;
  const known = (sort: "link" | "site"): readonly string[] =>
    Array.from(names.frames).flatMap(
      ([name, { kind }]): readonly string[] => (kind === sort ? [name] : []),
    );
  return (rig.ends ?? []).map((
    end,
    index: number,
  ): IAutoMovieResolvedRig.IEnd => {
    const segments: AutoMovieGeometryRigReadingOperations.ReadingPath = ["ends", index];
    const [from, site] = [names.frames.get(end.from), names.frames.get(end.site)];
    if (from?.kind !== "link")
      AutoMovieGeometryRigReadingOperations.refuseName(report, [...segments, "from"], end.from, "a link", known("link"));
    if (site?.kind !== "site")
      AutoMovieGeometryRigReadingOperations.refuseName(report, [...segments, "site"], end.site, "a site", known("site"));
    AutoMovieGeometryRigReadingOperations.checkRotation(report, [...segments, "rest", "rotation"], end.rest.rotation);
    const first: number = from?.kind === "link" ? places[from.index]! : -1;
    const on: IAutoMovieRigSite.IOwner | null = site?.kind === "site" ? rig.sites![site.index]!.on : null;
    const last: number = on === null ? -1 : ((on.type === "loose" ? readHolder([...segments, "site"], end.site, on.id) : AutoMovieGeometryRigReadingOperations.readRigFrame(layout, report, [...segments, "site"], end.site)?.link) ?? -1);
    const way: readonly number[] = whole && first >= 0 && last >= 0 ? readWay(segments, end.from, end.site, first, last) : [];
    const coordinates: readonly number[] = way.flatMap((
      link: number,
    ): readonly number[] =>
      Array.from({ length: links[link]!.count }, (_, axis: number): number => links[link]!.first + axis));
    const bend: number = end.bend ? readBend(end.bend, [...segments, "bend"], way) : -1;
    AutoMovieGeometryRigReadingOperations.checkNumber(report, [...segments, "cadence"], end.cadence, { above: 0, unit: "1/s" });
    AutoMovieGeometryRigReadingOperations.checkNumber(report, [...segments, "push"], end.push, { above: 0, unit: "N" });
    if (end.hangs && way.length > 0 && coordinates.length === 0)
      refuse([...segments, "hangs"], true, "A joint between both that can move", `"${end.site}" is rigid in "${end.from}" and cannot hang.`, "Remove hangs.", true);
    const rigid: boolean = on?.type !== "loose";
    return {
      from: first, site: site?.kind === "site" ? site.index : -1,
      links: Int32Array.from(rigid ? way : []), coordinates: Int32Array.from(rigid ? coordinates : []), bend: rigid ? bend : -1,
    };
  });

  /** The link that moves the loose part of a site. */
  function readHolder(
    segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
    site: string,
    loose: string,
  ): number | null {
    const link: number | null = findHoldingLink(layout, loose);
    if (link === -1)
      AutoMovieGeometryRigReadingOperations.addFinding(report, {
        kind: "unsupported", segments, value: site, expected: "A site whose matter a link holds",
        reason: `"${site}" follows "${loose}", which no link holds, so no joint moves it.`, fix: "Fix the part to a link, or name another site.",
      });
    return link;
  }

  function readWay(
    segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
    from: string,
    site: string,
    first: number,
    last: number,
  ): readonly number[] {
    const way: readonly number[] | null = listLinksBehind(links, first, last);
    if (way && way.length > 0) return way;
    refuse(
      [...segments, "from"],
      from,
      "A link nearer to the root than that of the site",
      way
        ? `"${from}" itself carries "${site}", so no joint lies between them.`
        : `"${site}" does not lie behind "${from}".`,
      "Name the link from which the chain begins.",
    );
    return [];
  }

  function readBend(
    bend: IAutoMovieRigBend,
    segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
    way: readonly number[],
  ): number {
    const joint = names.coordinates.get(bend.joint);
    const joints: readonly number[] = way.map(
      (link: number): number => links[link]!.joint,
    );
    if (
      joint?.kind !== "joint" ||
      (way.length > 0 &&
      joints.includes(joint.index) === false)
    )
      AutoMovieGeometryRigReadingOperations.refuseName(report, [...segments, "joint"], bend.joint, "a joint between the begin of the chain and its site", joints.map((
        one: number,
      ): string => rig.joints![one]!.id));
    if (bend.type !== "table")
      AutoMovieGeometryRigReadingOperations.checkDirection(report, [...segments, "direction"], bend.direction);
    else {
      const seen: Set<string> = new Set<string>();
      if (bend.rows.length === 0)
        refuse([...segments, "rows"], 0, "One row at least", "The table is empty.", "State a measured place.");
      bend.rows.forEach((
        { place: { x, y, z }, direction },
        row: number,
      ): void => {
        AutoMovieGeometryRigReadingOperations.checkDirection(report, [...segments, "rows", row, "direction"], direction);
        if (seen.has(`${x} ${y} ${z}`))
          refuse([...segments, "rows", row, "place"], [x, y, z], "Each place once", "An earlier row has this place.", "Remove one of both rows.");
        seen.add(`${x} ${y} ${z}`);
      });
    }
    return joint?.kind === "joint"
      ? (way.find((link: number): boolean => links[link]!.joint === joint.index) ?? -1)
      : -1;
  }

  function refuse(
    segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
    value: string | number | boolean | readonly number[],
    expected: string,
    reason: string,
    fix: string,
    warning: boolean = false,
  ): void {
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
      kind: typeof value === "string" ? "reference" : "range",
      segments,
      value,
      expected,
      reason,
      fix,
      warning,
    });
  }
}
