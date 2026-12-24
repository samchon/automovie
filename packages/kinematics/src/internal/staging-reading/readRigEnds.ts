import type { IAutoMovieResolvedRig, IAutoMovieRigBend } from "@automovie/interface";

import type { IReadingReport } from "./IReadingReport";
import type { IRigLayout } from "./IRigLayout";
import type { ReadingPath } from "./ReadingPath";
import { addFinding } from "./addFinding";
import { checkDirection } from "./checkDirection";
import { checkNumber } from "./checkNumber";
import { checkRotation } from "./checkRotation";
import { listLinksBehind } from "./listLinksBehind";
import { readRigFrame } from "./readRigFrame";
import { refuseName } from "./refuseName";

/** Find the way of every chain through the tree and test what it states. */
export function readRigEnds(layout: IRigLayout, report: IReadingReport): readonly IAutoMovieResolvedRig.IEnd[] {
  const { rig, names, links, places, whole } = layout;
  const known = (sort: "link" | "site"): readonly string[] =>
    Array.from(names.frames).flatMap(([name, { kind }]): readonly string[] => (kind === sort ? [name] : []));
  return (rig.ends ?? []).map((end, index: number): IAutoMovieResolvedRig.IEnd => {
    const segments: ReadingPath = ["ends", index];
    const [from, site] = [names.frames.get(end.from), names.frames.get(end.site)];
    if (from?.kind !== "link") refuseName(report, [...segments, "from"], end.from, "a link", known("link"));
    if (site?.kind !== "site") refuseName(report, [...segments, "site"], end.site, "a site", known("site"));
    checkRotation(report, [...segments, "rest", "rotation"], end.rest.rotation);
    const first: number = from?.kind === "link" ? places[from.index]! : -1;
    const last: number = site?.kind === "site" ? readRigFrame(layout, report, [...segments, "site"], end.site)?.link ?? -1 : -1;
    const way: readonly number[] = whole && first >= 0 && last >= 0 ? readWay(segments, end.from, end.site, first, last) : [];
    const coordinates: readonly number[] = way.flatMap((link: number): readonly number[] =>
      Array.from({ length: links[link]!.count }, (_, axis: number): number => links[link]!.first + axis));
    const bend: number = end.bend ? readBend(end.bend, [...segments, "bend"], way) : -1;
    checkNumber(report, [...segments, "cadence"], end.cadence, { above: 0, unit: "1/s" });
    checkNumber(report, [...segments, "push"], end.push, { above: 0, unit: "N" });
    if (end.hangs && way.length > 0 && coordinates.length === 0)
      refuse([...segments, "hangs"], true, "A joint between both that can move", `"${end.site}" is rigid in "${end.from}" and cannot hang.`, "Remove hangs.", true);
    return {
      from: first, site: site?.kind === "site" ? site.index : -1,
      links: Int32Array.from(way), coordinates: Int32Array.from(coordinates), bend,
    };
  });

  function readWay(segments: ReadingPath, from: string, site: string, first: number, last: number): readonly number[] {
    const way: readonly number[] | null = listLinksBehind(links, first, last);
    if (way && way.length > 0) return way;
    refuse([...segments, "from"], from, "A link nearer to the root than that of the site",
      way ? `"${site}" stands on "${from}" itself, so no joint lies between them.` : `"${site}" does not lie behind "${from}".`,
      "Name the link from which the chain begins.");
    return [];
  }

  function readBend(bend: IAutoMovieRigBend, segments: ReadingPath, way: readonly number[]): number {
    const joint = names.coordinates.get(bend.joint);
    const joints: readonly number[] = way.map((link: number): number => links[link]!.joint);
    if (joint?.kind !== "joint" || (way.length > 0 && joints.includes(joint.index) === false))
      refuseName(report, [...segments, "joint"], bend.joint, "a joint between the begin of the chain and its site", joints.map((one: number): string => rig.joints![one]!.id));
    if (bend.type !== "table") checkDirection(report, [...segments, "direction"], bend.direction);
    else {
      const seen: Set<string> = new Set<string>();
      if (bend.rows.length === 0) refuse([...segments, "rows"], 0, "One row at least", "The table is empty.", "State a measured place.");
      bend.rows.forEach(({ place: { x, y, z }, direction }, row: number): void => {
        checkDirection(report, [...segments, "rows", row, "direction"], direction);
        if (seen.has(`${x} ${y} ${z}`)) refuse([...segments, "rows", row, "place"], [x, y, z], "Each place once", "An earlier row has this place.", "Remove one of both rows.");
        seen.add(`${x} ${y} ${z}`);
      });
    }
    return joint?.kind === "joint" ? way.find((link: number): boolean => links[link]!.joint === joint.index) ?? -1 : -1;
  }

  function refuse(segments: ReadingPath, value: string | number | boolean | readonly number[], expected: string, reason: string, fix: string, warning: boolean = false): void {
    addFinding(report, { kind: typeof value === "string" ? "reference" : "range", segments, value, expected, reason, fix, warning });
  }
}
