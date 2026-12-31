import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedCoordinate,
  IAutoMovieResolvedRig,
  IAutoMovieRigSymmetry,
} from "@automovie/interface";

import { pairRigParts } from "./pairRigParts";

/** Write every map of a rig onto itself as permutations and test that it keeps the tree. */
export function readRigSymmetries(
  layout: AutoMovieGeometryRigReadingOperations.IRigLayout,
  report: AutoMovieGeometryRigReadingOperations.IReadingReport,
): readonly IAutoMovieResolvedRig.ISymmetry[] {
  const { rig, names, links, places, coordinates } = layout;
  if (layout.whole === false) return [];
  return (rig.symmetries ?? []).flatMap((
    symmetry,
    index: number,
  ): readonly IAutoMovieResolvedRig.ISymmetry[] => {
    const segments: AutoMovieGeometryRigReadingOperations.ReadingPath = ["symmetries", index];
    const { map } = symmetry;
    if (map.type === "mirror")
      AutoMovieGeometryRigReadingOperations.checkDirection(report, [...segments, "map", "normal"], map.normal);
    else AutoMovieGeometryRigReadingOperations.checkDirection(report, [...segments, "map", "axis"], map.axis);
    const read: IAutoMovieResolvedRig.ISymmetry | null = readSymmetry(symmetry, segments);
    return read ? [read] : [];
  });

  function readSymmetry(
    symmetry: IAutoMovieRigSymmetry,
    segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  ): IAutoMovieResolvedRig.ISymmetry | null {
    const before: number = report.errors.length;
    const { frame, coordinate, end } = pairRigParts(
      layout,
      report,
      segments,
      symmetry,
    );
    if (report.errors.length > before) return null;
    const joints: readonly number[] = (rig.joints ?? []).map(
      ({ id }): number => names.coordinates.get(coordinate.get(id) ?? id)!.index,
    );
    const imageOf = (id: string): AutoMovieGeometryRigReadingOperations.IRigPart<"link" | "site" | "loose"> => names.frames.get(
      frame.get(id) ?? id,
    )!;
    const mapped: Int32Array = Int32Array.from(
      links,
      ({ id }): number => places[imageOf(id).index]!,
    );
    links.forEach(({ id, parent, joint }, link: number): void => {
      const image = links[mapped[link]!]!;
      if (
        image.parent !== (parent < 0 ? -1 : mapped[parent]!) || image.joint !== (joint < 0 ? -1 : joints[joint]!)
      )
        refuse(segments, id, `A link whose joint and parent are the images of those of "${id}"`,
          `"${id}" maps onto "${image.id}", but its joint or its parent does not map onto that of "${image.id}".`, "List the pairs of the joint and of the parent as well.");
    });
    const sites: Int32Array = Int32Array.from(
      rig.sites ?? [],
      ({ id }): number => imageOf(id).index,
    );
    rig.sites?.forEach(({ id, on }, site: number): void => {
      if (rig.sites![sites[site]!]!.on.id !== (frame.get(on.id) ?? on.id))
        refuse(segments, id, "A site on the image of its link", `"${id}" and its image do not stand on a link and its image.`, "Correct the pair.");
    });
    const ends: Int32Array = Int32Array.from(
      rig.ends ?? [],
      ({ id }): number => names.ends.get(end.get(id) ?? id)!,
    );
    rig.ends?.forEach(({ id, from, site }, number: number): void => {
      const image = rig.ends![ends[number]!]!;
      if (
        image.from !== (frame.get(from) ?? from) || image.site !== (frame.get(site) ?? site)
      )
        refuse(segments, id, "An end between the images of its link and its site", `"${id}" maps onto "${image.id}", which does not begin or end at the images.`, "Correct the pair.");
    });
    const images: Int32Array = Int32Array.from(
      coordinates,
      (one, number: number): number =>
        one.link < 0
          ? (layout.numbers.get(coordinate.get(one.of) ?? one.of)?.[0] ?? -1)
          : links[mapped[one.link]!]!.first + number - links[one.link]!.first,
    );
    return report.errors.length > before
      ? null
      : readValues(symmetry, segments, {
          links: mapped,
          sites,
          ends,
          coordinates: images,
        });
  }

  function readValues(
    { values }: IAutoMovieRigSymmetry,
    segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
    images: Pick<IAutoMovieResolvedRig.ISymmetry, "links" | "sites" | "ends" | "coordinates">,
  ): IAutoMovieResolvedRig.ISymmetry {
    const factors: Float64Array = new Float64Array(coordinates.length).fill(1);
    const offsets: Float64Array = new Float64Array(coordinates.length);
    const seen: Set<number> = new Set<number>();
    values.forEach(({ coordinate, factor, offset }, index: number): void => {
      const place: AutoMovieGeometryRigReadingOperations.ReadingPath = [...segments, "values", index];
      const found: number | null = AutoMovieGeometryRigReadingOperations.findRigCoordinate(
        layout,
        report,
        [...place, "coordinate"],
        coordinate,
      );
      if (factor === 0)
        AutoMovieGeometryRigReadingOperations.addFinding(report, { kind: "range", segments: [...place, "factor"], value: 0, expected: "A factor that is not 0", reason: "Every value would map onto one.", fix: "State the factor, usually -1." });
      if (found === null) return;
      if (seen.has(found))
        AutoMovieGeometryRigReadingOperations.addFinding(report, { kind: "duplicate", segments: [...place, "coordinate"], value: coordinate.of, expected: "Each coordinate once", reason: `An earlier row maps "${coordinate.of}" already.`, fix: "Remove one of both rows." });
      seen.add(found);
      factors[found] = factor;
      offsets[found] = offset;
    });
    const short: readonly string[] = coordinates.flatMap(
      ({ of, axis, least, most }, number: number): readonly string[] => {
        const image: IAutoMovieResolvedCoordinate = coordinates[images.coordinates[number]!]!;
        const bounds: readonly number[] = [least, most].map(
          (bound: number): number => factors[number]! * bound + offsets[number]!,
        );
        const [low, high] = [Math.min(...bounds), Math.max(...bounds)];
        return misses(image.least, low) || misses(high, image.most)
          ? [[of, axis ?? []].flat().join(".")]
          : [];
      },
    );
    if (short.length > 0)
      AutoMovieGeometryRigReadingOperations.addFinding(report, {
        kind: "range", segments: [...segments, "values"], value: short.join(", "),
        expected: "Ranges at the images that hold every mapped value",
        reason: "A mapped motion can meet a limit that the first one does not have.",
        fix: "State the same range on both sides, or map no motion that needs the wider one.", warning: true,
      });
    return { ...images, factors, offsets };
  }

  function misses(lower: number, upper: number): boolean {
    return lower > upper &&
      (lower - upper >
      AutoMovieGeometryRigReadingOperations.ROUNDING * Math.max(Math.abs(lower), Math.abs(upper)));
  }

  function refuse(
    segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
    value: string,
    expected: string,
    reason: string,
    fix: string,
  ): void {
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
      kind: "reference",
      segments: [...segments, "parts"],
      value,
      expected,
      reason,
      fix,
    });
  }
}
