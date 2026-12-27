import { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type { IAutoMovieResolvedSite } from "@automovie/interface";

import { checkSiteOnLoose } from "./checkSiteOnLoose";
import { checkSurface } from "./checkSurface";
import { refuseMaterial } from "./refuseMaterial";

/** Find the owners of all sites and test their surfaces and what they bear. */
export function readRigSites(
  layout: Reading.IRigLayout,
  report: Reading.IReadingReport,
): readonly IAutoMovieResolvedSite[] {
  const { rig, names, places } = layout;
  return (rig.sites ?? []).map((
    { id, on, surface, material, rolls, turns, holds, load, pull },
    index: number,
  ): IAutoMovieResolvedSite => {
    const segments: Reading.ReadingPath = ["sites", index];
    const owner: Reading.IRigPart<"link" | "site" | "loose"> | undefined = names.frames.get(on.id);
    const known: boolean = owner?.kind === on.type;
    if (known === false)
      Reading.refuseName(report, [...segments, "on", "id"], on.id, on.type === "link" ? "a link" : "a loose part",
        Array.from(names.frames).flatMap((
          [name, { kind }],
        ): readonly string[] => (kind === on.type ? [name] : [])));
    if (known && on.type === "loose")
      checkSiteOnLoose(report, [...segments, "on"], on, rig.loose![owner!.index]!);
    if (on.type === "link")
      Reading.checkRotation(report, [...segments, "on", "frame", "rotation"], on.frame.rotation);
    checkSurface(layout, report, [...segments, "surface"], surface, known && on.type === "link" ? owner!.index : -1);
    if (material !== undefined && names.materials.has(material) === false)
      refuseMaterial(layout, report, [...segments, "material"], material);
    Reading.checkDirection(report, [...segments, "rolls"], rolls);
    Reading.checkDirection(report, [...segments, "turns", "about"], turns?.about);
    Reading.checkNumber(report, [...segments, "turns", "count"], turns?.count, { least: 2, whole: true });
    if (holds)
      Reading.checkRigHold(report, [...segments, "holds"], holds, true);
    Reading.checkNumber(report, [...segments, "load"], load, { above: 0, unit: "N" });
    Reading.checkNumber(report, [...segments, "pull"], pull, { above: 0, unit: "N" });
    return {
      id,
      link: known && on.type === "link" ? places[owner!.index]! : -1,
      loose: known && on.type === "loose" ? owner!.index : -1,
    };
  });
}
