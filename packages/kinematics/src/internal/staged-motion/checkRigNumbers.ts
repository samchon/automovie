import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { INumberReports } from "./INumberReports";
import type { ReportDamage } from "./ReportDamage";
import { checkRigTree } from "./checkRigTree";
import { isWhole } from "./isWhole";
import { numberReports } from "./numberReports";

/**
 * Test that every number of an admitted rig names a member that exists.
 *
 * Links that were left out are tested with the others, whether the rig has them again or only
 * keeps them beside it. Nothing but a link, a coordinate and a coupling is ever left out, so the
 * symmetries keep the lengths of the rig without them.
 */
export function checkRigNumbers(
  rig: IAutoMovieResolvedRig,
  segments: readonly (string | number)[],
  report: ReportDamage,
): void {
  const { whole } = rig;
  const again: boolean = isWhole(rig);
  const [links, coordinates, sites, ends] = [
    rig.links.length,
    rig.coordinates.length,
    rig.sites.length,
    rig.ends.length,
  ];
  const { point, points, equal }: INumberReports = numberReports(
    segments,
    report,
  );
  checkRigTree(rig, again ? whole!.first.link : links, segments, report);
  if (whole) {
    const path: readonly (string | number)[] = ["whole", "first"];
    const { link, coordinate, coupling } = whole.first;
    if (again) {
      point([...path, "link"], link, links);
      point([...path, "coordinate"], coordinate, coordinates + 1);
      point([...path, "coupling"], coupling, rig.couplings.length + 1);
    } else {
      equal([...path, "link"], link, links);
      equal([...path, "coordinate"], coordinate, coordinates);
      equal([...path, "coupling"], coupling, rig.couplings.length);
      checkRigTree(whole, link, [...segments, "whole"], report);
    }
  }
  rig.sites.forEach((site, number) => {
    point(["sites", number, "link"], site.link, links, true);
    point(
      ["sites", number, "loose"],
      site.loose,
      rig.rig.loose?.length ?? 0,
      true,
    );
    if (site.carried)
      point(["sites", number, "carried", "link"], site.carried.link, links);
  });
  rig.restPairs?.forEach(({ from, to }, number) => {
    point(["restPairs", number, "from"], from, sites);
    point(["restPairs", number, "to"], to, sites);
  });
  rig.shares.forEach((share, number) => {
    points(["shares", number, "coordinates"], share.coordinates, coordinates);
    if (share.shares)
      equal(["shares", number, "shares"], share.shares.length, share.coordinates.length);
  });
  rig.ends.forEach((end, number) => {
    const path: readonly (string | number)[] = ["ends", number];
    point([...path, "from"], end.from, links);
    point([...path, "site"], end.site, sites);
    points([...path, "links"], end.links, links);
    points([...path, "coordinates"], end.coordinates, coordinates);
    point([...path, "bend"], end.bend, links, true);
  });
  rig.carriers.forEach((carrier, number) => {
    point(["carriers", number, "link"], carrier.link, links);
    points(["carriers", number, "ends"], carrier.ends, ends);
  });
  rig.symmetries.forEach((symmetry, number) => {
    const path: readonly (string | number)[] = ["symmetries", number];
    const counts: Readonly<Record<"links" | "sites" | "ends" | "coordinates", number>> = {
      links: whole?.first.link ?? links,
      sites,
      ends,
      coordinates: whole?.first.coordinate ?? coordinates,
    };
    for (const key of ["links", "sites", "ends", "coordinates"] as const) {
      equal([...path, key], symmetry[key].length, counts[key]);
      points([...path, key], symmetry[key], counts[key]);
    }
    equal([...path, "factors"], symmetry.factors.length, counts.coordinates);
    equal([...path, "offsets"], symmetry.offsets.length, counts.coordinates);
  });
}
