import type { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { ReportDamage } from "./ReportDamage";
import { pointsAt } from "./pointsAt";

/** Test that every number of an admitted rig names a member that exists. */
export function checkRigNumbers(
  rig: IAutoMovieResolvedRig,
  segments: readonly (string | number)[],
  report: ReportDamage,
): void {
  const [links, coordinates, sites, ends] = [
    rig.links.length,
    rig.coordinates.length,
    rig.sites.length,
    rig.ends.length,
  ];
  const point = (
    path: readonly (string | number)[],
    value: number,
    count: number,
    none: boolean = false,
  ): void => {
    if (!(none && value === -1) && !pointsAt(value, count))
      report([...segments, ...path], value, `${none ? "-1 or a" : "A"} whole number from 0 to ${count - 1}`);
  };
  const points = (
    path: readonly (string | number)[],
    values: Int32Array,
    count: number,
  ): void =>
    values.forEach((value, index) => point([...path, index], value, count));
  const equal = (
    path: readonly (string | number)[],
    length: number,
    count: number,
  ): void => {
    if (length !== count)
      report([...segments, ...path], length, `${count} numbers`);
  };

  const paired = (
    path: readonly (string | number)[],
    rows: Float64Array,
  ): void => equal(path, rows.length, 2 * Math.ceil(rows.length / 2));

  rig.links.forEach((link, number) => {
    const path: readonly (string | number)[] = ["links", number];
    if (number === 0 ? link.parent !== -1 : !pointsAt(link.parent, number))
      return report([...segments, ...path, "parent"], link.parent, number === 0 ? "-1 for the root" : `The number of an earlier link than ${number}`);
    const above: number = number === 0 ? links - 1 : rig.links[link.parent]!.last;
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
  rig.shares.forEach((share, number) => {
    points(["shares", number, "coordinates"], share.coordinates, coordinates);
    if (share.shares)
      equal(["shares", number, "shares"], share.shares.length, share.coordinates.length);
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
        if (holds !== undefined)
          point([...path, "holds"], holds, coordinates);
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
      links,
      sites,
      ends,
      coordinates,
    };
    for (const key of ["links", "sites", "ends", "coordinates"] as const) {
      equal([...path, key], symmetry[key].length, counts[key]);
      points([...path, key], symmetry[key], counts[key]);
    }
    equal([...path, "factors"], symmetry.factors.length, coordinates);
    equal([...path, "offsets"], symmetry.offsets.length, coordinates);
  });
}
