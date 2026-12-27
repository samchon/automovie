import type { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { INumberReports } from "./INumberReports";
import type { ReportDamage } from "./ReportDamage";
import { numberReports } from "./numberReports";
import { pointsAt } from "./pointsAt";

/**
 * Test that every number of the links, coordinates and couplings of a rig names a member that
 * exists.
 *
 * @param behind Number of the first link that was left out of the rig, or that of its links.
 */
export function checkRigTree(
  rig: Pick<IAutoMovieResolvedRig, "rig" | "links" | "coordinates" | "couplings">,
  behind: number,
  segments: readonly (string | number)[],
  report: ReportDamage,
): void {
  const { length: links } = rig.links;
  const { length: coordinates } = rig.coordinates;
  const { point, points, equal, paired }: INumberReports = numberReports(
    segments,
    report,
  );

  rig.links.forEach((link, number) => {
    const path: readonly (string | number)[] = ["links", number];
    if (number === 0 ? link.parent !== -1 : !pointsAt(link.parent, number))
      return report([...segments, ...path, "parent"], link.parent, number === 0 ? "-1 for the root" : `The number of an earlier link than ${number}`);
    // What was left out stands behind all others, so only a parent among it ends behind it.
    const above: number = number === 0 || (number >= behind && link.parent < behind)
      ? links - 1
      : rig.links[link.parent]!.last;
    const most: number = pointsAt(above, links) ? above : links - 1;
    if (!pointsAt(link.last, links) || link.last < number || link.last > most)
      report([...segments, ...path, "last"], link.last, `A whole number from ${number} to ${most}`);
    point([...path, "joint"], link.joint, rig.rig.joints?.length ?? 0, number === 0);
    if (
      link.count === 0 ? link.first !== -1 : !pointsAt(link.first, coordinates)
    )
      report([...segments, ...path, "first"], link.first, link.count === 0 ? "-1 for a joint without a coordinate" : `A whole number from 0 to ${coordinates - 1}`);
    else if (!pointsAt(link.count, coordinates + 1 - Math.max(0, link.first)))
      report([...segments, ...path, "count"], link.count, `At most ${coordinates - Math.max(0, link.first)} coordinates`);
  });
  rig.coordinates.forEach((one, number) => {
    point(["coordinates", number, "link"], one.link, links, true);
    if (one.by)
      point(["coordinates", number, "by", "coordinate"], one.by.coordinate, coordinates);
  });
  rig.couplings.forEach((
    coupling: AutoMovieGeometryRigRoomOperations.RigCoupling,
    number,
  ) => {
    const path: readonly (string | number)[] = ["couplings", number];
    if (coupling.type !== "loop" && coupling.type !== "latch")
      coupling.while?.forEach(({ coordinate }, index) =>
        point([...path, "while", index, "coordinate"], coordinate, coordinates),
      );
    switch (coupling.type) {
      case "sum": {
        const { factors, holds, tables, times } = coupling;
        const terms: number = coupling.coordinates.length;
        points([...path, "coordinates"], coupling.coordinates, coordinates);
        equal([...path, "factors"], factors.length, terms);
        if (tables) equal([...path, "tables"], tables.length, terms);
        tables?.forEach((table, slot) => {
          if (table) paired([...path, "tables", slot, "rows"], table.rows);
        });
        if (times) equal([...path, "times"], times.length, terms);
        times?.forEach((one, slot) =>
          point([...path, "times", slot], one, coordinates, true),
        );
        if (holds !== undefined) point([...path, "holds"], holds, coordinates);
        return;
      }
      case "table":
        point([...path, "leader"], coupling.leader, coordinates);
        point([...path, "follower"], coupling.follower, coordinates);
        paired([...path, "rows"], coupling.rows);
        return;
      case "rod":
        point([...path, "leader"], coupling.leader, coordinates);
        point([...path, "follower"], coupling.follower, coordinates);
        return;
      case "swing":
        // The second value of the swing is the coordinate behind the first one.
        point([...path, "ball"], coupling.ball, coordinates - 1);
        point([...path, "follower"], coupling.follower, coordinates);
        paired([...path, "rows"], coupling.rows);
        return;
      case "loop":
        point([...path, "a", "link"], coupling.a.link, links);
        point([...path, "b", "link"], coupling.b.link, links);
        return;
      case "latch":
        point([...path, "locked"], coupling.locked, coordinates);
        point([...path, "by"], coupling.by, coordinates);
    }
  });
}
