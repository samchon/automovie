import type {
  IAutoMovieModelProducts,
  IAutoMovieModelRig,
  IAutoMoviePartUse,
  IAutoMovieRigCoordinate,
  IAutoMovieRigLoose,
  IAutoMovieRigLooseMatter,
  IAutoMovieRigRelation,
  IAutoMovieRigSymmetry,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { PLACEMENT_ACCURACY } from "../built-environment-limits/PLACEMENT_ACCURACY";
import { foldTravel } from "../model-runtime/foldTravel";
import { invertFrame } from "../model-runtime/invertFrame";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import { stateRestPairs } from "../model-runtime/stateRestPairs";
import type { IAssemblyNames } from "./IAssemblyNames";
import { checkPartMirrorAxes } from "./checkPartMirrorAxes";

type Path = readonly (string | number)[];
type Kind = "coordinate" | "link" | "site" | "loose";

/** Internal sentinel silently omitting a rig row that names only an absent course group. */
const ABSENT_MEMBER = new Error("Absent course member");

/**
 * What an assembly states for its rig beside its channels and couplings, in the names and
 * the frames of its subtree.
 *
 * A statement that names nothing of the assembly is told at its place and left out. Of a
 * symmetry only the pair that does so goes.
 *
 * @param rig Its numbers may still name quantities, which `bind` puts in.
 * @param path Where the rig stands in the declaration.
 * @param bind Gives one row with its drawn numbers.
 * @returns The statements, and each stated share by its own name.
 */
export function stateAssemblyRig(
  rig: IAutoMovieModelRig,
  names: IAssemblyNames,
  path: Path,
  bind: <Row>(row: Row) => Row,
  issues: ModelIssues,
  joints: () => ReadonlySet<string>,
  enabled?: (expression: IAutoMoviePartUse["enabled"], place: Path) => boolean,
): {
  readonly stated: IAutoMovieModelProducts.IStatedRig;
  readonly shares: ReadonlyMap<string, string>;
} {
  const shares: Map<string, string> = new Map();
  const limp: Map<string, string> = new Map();
  const ends: ReadonlySet<string> = new Set(rig.ends?.map(({ id }) => id));
  let members: ReadonlySet<string> | undefined;

  if (rig.root !== undefined)
    issues.warn(
      "model.assembly",
      "unsupported",
      [...path, "root"],
      "The root link of an assembly is that of its base, so another root is left out.",
      rig.root,
      "Name the part as the base of the assembly.",
    );
  for (const [index, { id }] of (rig.sites ?? []).entries())
    issues.warn(
      "model.assembly",
      "unsupported",
      [...path, "sites", index],
      `A part has its sites itself, so the site "${id}" of the rig is left out.`,
      id,
      "State the site at its part, and publish it in the sites of the assembly.",
    );
  const divided = each("shares", rig.shares, (share, place) => {
    if (coordinateOf(share.id) !== null) twice(share.id, [...place, "id"]);
    const parts = share.parts.map((part, index) => ({
      ...part,
      coordinate: at(part.coordinate, [...place, "parts", index, "coordinate"]),
    }));
    const id: string = names.add(share.id);
    shares.set(share.id, id);
    return { id, parts };
  });
  // A sheet may lie over one that is stated after it.
  for (const { id } of rig.loose ?? [])
    if (!limp.has(id) && names.link(id) === null && names.site(id) === null)
      limp.set(id, names.add(id));

  const stated: IAutoMovieModelProducts.IStatedRig = {
    ...(divided && { shares: divided }),
    ...(rig.restPairs && {
      restPairs: stateRestPairs(rig.restPairs, names.site,
        (id) => names.isAbsentMember?.(id) ?? false, issues, "model.assembly", [...path, "restPairs"]),
    }),
    ...(rig.carriers && {
      carriers: each("carriers", rig.carriers, (row, place) => ({
        ...row,
        link: link(row.link, [...place, "link"]),
        ends: row.ends.map((id, index) => end(id, [...place, "ends", index])),
      })),
    }),
    ...(rig.symmetries && {
      symmetries: each("symmetries", rig.symmetries, symmetry),
    }),
    ...(rig.habits && { habits: each("habits", rig.habits, (row) => row) }),
    ...(rig.loose && { loose: each("loose", rig.loose, loose) }),
    ...(rig.relations && {
      relations: eachMany("relations", rig.relations, relation),
    }),
    ...(rig.landmarks && {
      landmarks: each("landmarks", rig.landmarks, (set, place) => ({
        ...set,
        points: set.points.map((point, index) => ({
          ...point,
          source: point.source.map((source, k) =>
            source.type === "surface"
              ? source
              : {
                  ...source,
                  joint: names.link(source.joint) ??
                    site(source.joint, [...place, "points", index, "source", k, "joint"]),
                },
          ),
        })),
      })),
    }),
    ...(rig.sounds && {
      sounds: each("sounds", rig.sounds, (row, place) => ({
        ...row,
        values: row.values.map((value, index) => ({
          ...value,
          ...at(value, [...place, "values", index]),
        })),
      })),
    }),
    ...(rig.coordinates && {
      coordinates: each("coordinates", rig.coordinates, (row, place) => ({
        ...row,
        coordinate: at(row.coordinate, [...place, "coordinate"]),
        ...(row.rangeBy && {
          rangeBy: {
            ...row.rangeBy,
            coordinate: at(row.rangeBy.coordinate, [...place, "rangeBy", "coordinate"]),
          },
        }),
      })),
    }),
    ...(rig.ends && { ends: each("ends", rig.ends, stateEnd) }),
  };
  return { stated, shares };

  /** Read the rows of a member. One that fails is told, and so is one with a name that is taken. */
  function each<Row extends object, Value>(
    member: string,
    rows: readonly Row[] | undefined,
    read: (row: Row, place: Path) => Value,
  ): readonly Value[] | undefined {
    return eachMany(member, rows, (row, place) => [read(row, place)]);
  }

  /** Read zero or more output rows per authored row, silently omitting rows naming absent courses. */
  function eachMany<Row extends object, Value>(
    member: string,
    rows: readonly Row[] | undefined,
    read: (row: Row, place: Path) => readonly Value[],
  ): readonly Value[] | undefined {
    const known: Set<string> = new Set();
    return rows?.flatMap((row, index): Value[] => {
      const place: Path = [...path, member, index];
      if (member === "symmetries" && "enabled" in row) {
        if (!enabled?.(row.enabled as IAutoMoviePartUse["enabled"], place)) return [];
        row = { ...row };
        Reflect.deleteProperty(row, "enabled");
      }
      const value: readonly Value[] | undefined = issues.attempt("model.assembly", place, () => {
        if ("id" in row && typeof row.id === "string") {
          if (known.has(row.id)) twice(row.id, [...place, "id"]);
          known.add(row.id);
        }
        try {
          // A symmetry selects its coordinates before binding their expressions.
          return read(member === "symmetries" ? row : bind(row), place);
        } catch (error) {
          if (error === ABSENT_MEMBER) return [];
          throw error;
        }
      });
      return value ? [...value] : [];
    });
  }

  function twice(id: string, place: Path): never {
    return issues.fail(
      "model.assembly",
      "duplicate",
      place,
      `The name "${id}" stands for something else in this assembly already.`,
      id,
    );
  }

  function lack(what: string, id: string, place: Path): never {
    if (names.isAbsentMember?.(id)) throw ABSENT_MEMBER;
    return issues.fail(
      "model.assembly",
      "reference",
      place,
      `The assembly has no ${what} "${id}".`,
      id,
    );
  }

  function coordinateOf(id: string): string | null {
    return shares.get(id) ?? names.coordinate(id);
  }

  function at<Coordinate extends IAutoMovieRigCoordinate>(
    coordinate: Coordinate,
    place: Path,
  ): Coordinate {
    const axis: string | undefined = coordinate.axis ??
      (shares.has(coordinate.of) ? undefined : names.axis?.(coordinate.of));
    return {
      ...coordinate,
      of: coordinateOf(coordinate.of) ??
        lack("joint, share or channel", coordinate.of, [...place, "of"]),
      ...(axis !== undefined && { axis }),
    };
  }

  function link(id: string, place: Path): string {
    return names.link(id) ?? lack("link", id, place);
  }

  function site(id: string, place: Path): string {
    return names.site(id) ?? lack("site", id, place);
  }

  function end(id: string, place: Path): string {
    return ends.has(id) ? id : lack("end", id, place);
  }

  /** The parts of the model that a use is drawn as. */
  function parts(use: string, place: Path): readonly string[] {
    const found: readonly string[] = names.parts(use);
    return found.length > 0 ? found : lack("part", use, place);
  }

  /** The link of a joint, else the solids of a use. */
  function bodies(ids: readonly string[], place: Path): readonly string[] {
    return ids.flatMap((id, index) => {
      const own: string | null = names.link(id);
      return own === null ? parts(id, [...place, index]) : [own];
    });
  }

  function relation(row: IAutoMovieRigRelation, place: Path): readonly IAutoMovieRigRelation[] {
    switch (row.type) {
      case "apart": {
        const a: readonly string[] = bodies(row.a, [...place, "a"]);
        const b: readonly string[] = bodies(row.b, [...place, "b"]);
        // A single copy of a course-repeated use has no distinct neighbour pair to compare.
        if (
          a.length === 1 &&
          b.length === 1 &&
          a[0] === b[0] &&
          row.a.every((id) => names.isCourseUse?.(id) === true) &&
          row.b.every((id) => names.isCourseUse?.(id) === true)
        )
          return [];
        return [{ ...row, a, b, tolerance: row.tolerance ?? PLACEMENT_ACCURACY }];
      }
      case "inside":
        return [{
          ...row,
          group: bodies(row.group, [...place, "group"]),
          volume: bodies(row.volume, [...place, "volume"]),
        }];
      case "covered": {
        const tolerance: number = row.tolerance ?? PLACEMENT_ACCURACY;
        const expanded: readonly string[] | null | undefined = names.courseSites?.(row.of);
        if (expanded !== undefined && expanded !== null) {
          if (expanded.length === 0) return [];
          const on: string = site(row.on, [...place, "on"]);
          return expanded.map((ofSite, i) => ({
            ...row,
            id: expanded.length === 1 ? row.id : `${row.id}[${i}]`,
            of: ofSite,
            on,
            tolerance,
          }));
        }
        return [{
          ...row,
          of: site(row.of, [...place, "of"]),
          on: site(row.on, [...place, "on"]),
          tolerance,
        }];
      }
    }
  }

  function loose(row: IAutoMovieRigLoose, place: Path): IAutoMovieRigLoose {
    const id: string = limp.get(row.id) ?? twice(row.id, [...place, "id"]);
    if (row.type === "joints")
      return {
        ...row,
        id,
        joints: row.joints.map((joint, index) => link(joint, [...place, "joints", index])),
      };
    const drawn: readonly string[] = row.parts === undefined
      ? names.parts(row.id)
      : row.parts.flatMap((part, index) => parts(part, [...place, "parts", index]));
    const own: Pick<IAutoMovieRigLooseMatter, "id" | "fixed" | "parts" | "carries"> = {
      id,
      fixed: row.fixed.map((fixed, index) => ({
        ...fixed,
        link: link(fixed.link, [...place, "fixed", index, "link"]),
      })),
      ...((row.parts !== undefined || drawn.length > 0) && { parts: drawn }),
      ...(row.carries && {
        carries: row.carries.flatMap(({ mass, ...one }, index) =>
          // The mass is that of all pieces together, so it counts once.
          parts(one.part, [...place, "carries", index, "part"]).map((part, piece) => ({
            ...one,
            part,
            ...(mass !== undefined && piece === 0 && { mass }),
          })),
        ),
      }),
    };
    if (row.type === "cord")
      return {
        ...row,
        ...own,
        ...(row.guides && {
          guides: row.guides.map((guide, index) => ({
            ...guide,
            link: link(guide.link, [...place, "guides", index, "link"]),
          })),
        }),
      };
    return row.type === "sheet"
      ? {
          ...row,
          ...own,
          ...(row.over && {
            over: row.over.map((other, index) =>
              limp.get(other) ?? lack("loose part", other, [...place, "over", index])),
          }),
        }
      : { ...row, ...own };
  }

  function symmetry(source: IAutoMovieRigSymmetry, place: Path): IAutoMovieRigSymmetry {
    let indices: number[] | undefined;
    if (source.values.some((value) => "enabled" in value)) {
      indices = [];
      const values: IAutoMovieRigSymmetry.IValue[] = [];
      for (const [index, entry] of source.values.entries()) {
        if ("enabled" in entry) {
          if (!enabled?.(entry.enabled as IAutoMoviePartUse["enabled"], [...place, "values", index])) continue;
          const { enabled: _enabled, ...value } = entry;
          values.push(value);
        } else values.push(entry);
        indices.push(index);
      }
      source = { ...source, values };
    }
    const row = bind(source);
    /** What each stated name of a pair became. */
    const images: Map<string, Set<string>> = new Map();
    const pairs: readonly IAutoMovieRigSymmetry.IPart[] = row.parts.flatMap((part, index) => {
      const found: readonly IAutoMovieRigSymmetry.IPart[] = pair(part);
      if (found.length === 0)
        issues.tell(
          "model.assembly",
          "reference",
          [...place, "parts", index],
          `The assembly has no joint, share, channel, site, end or loose part of the names "${part.from}" and "${part.to}" both.`,
          names.link(part.from) === null ? part.from : part.to,
        );
      for (const { from, to } of found)
        for (const [stated, made] of [[part.from, from], [part.to, to]] as const)
          images.set(stated, (images.get(stated) ?? new Set()).add(made));
      return found;
    });
    const mapped: IAutoMovieRigSymmetry = {
      ...row,
      parts: pairs,
      values: row.values.map((value, index) => ({
        ...value,
        coordinate: at(value.coordinate, [...place, "values", indices?.[index] ?? index, "coordinate"]),
      })),
      ...(row.preferred && {
        preferred: row.preferred.flatMap((id, index) => [
          ...(images.get(id) ?? lack("pair of the symmetry with", id, [...place, "preferred", index])),
        ]),
      }),
    };
    if (mapped.map.type === "mirror")
      checkPartMirrorAxes(mapped, members ??= joints(), names, place, issues, indices);
    return mapped;
  }

  /** The pairs of everything that both names stand for, since a joint may have the name of a site. */
  function pair({ from, to, of }: IAutoMovieRigSymmetry.IPart): readonly IAutoMovieRigSymmetry.IPart[] {
    const kinds: readonly Kind[] = of === "end"
      ? []
      : of === "coordinate"
        ? ["coordinate"]
        : of === "frame"
          ? ["link", "site", "loose"]
          : ["coordinate", "link", "site", "loose"];
    const both: readonly (readonly [Kind, string, string])[] = kinds.flatMap((kind) => {
      const [a, b] = [find(kind, from), find(kind, to)];
      return a === null || b === null ? [] : [[kind, a, b] as const];
    });
    const ended: boolean = (of ?? "end") === "end" && ends.has(from) && ends.has(to);
    const rows: Map<string, IAutoMovieRigSymmetry.IPart> = new Map();
    for (const [kind, a, b] of both) {
      // An end may have the same name, so each pair then says what it is.
      const said = of ?? (ended ? (kind === "coordinate" ? "coordinate" : "frame") : undefined);
      rows.set(JSON.stringify([a, b, said]), {
        from: a,
        to: b,
        ...(said && { of: said }),
      });
    }
    return [...rows.values(), ...(ended ? [{ from, to, of: "end" as const }] : [])];
  }

  function find(kind: Kind, id: string): string | null {
    switch (kind) {
      case "coordinate":
        return coordinateOf(id);
      case "link":
        return names.link(id);
      case "site":
        return names.site(id);
      case "loose":
        return limp.get(id) ?? null;
    }
  }

  function stateEnd(
    { bend, ...row }: IAutoMovieModelRig.IEnd,
    place: Path,
  ): IAutoMovieModelProducts.IStatedEnd {
    const own: IAutoMovieModelProducts.IStatedEnd = {
      ...row,
      from: link(row.from, [...place, "from"]),
      site: site(row.site, [...place, "site"]),
    };
    if (bend === undefined) return own;
    const joint: string = link(bend.joint, [...place, "bend", "joint"]);
    if (bend.type !== "fold") return { ...own, bend: { ...bend, joint } };
    const inverse: IAutoMovieTransform = invertFrame(names.frame(own.from));
    // The joints of parts turn about their own +Y.
    const direction: IAutoMovieVector3 | null = foldTravel(
      names.frame(joint),
      { x: 0, y: 1, z: 0 },
      names.frame(own.site).translation,
      bend.direction,
      inverse.rotation,
    );
    return direction === null
      ? own
      : { ...own, bend: { type: "travel", joint, direction } };
  }
}
