import type { IAutoMovieHumanNativeFields } from "@automovie/interface";

import type { IHumanNativeEditCoverage } from "./IHumanNativeEditCoverage";

/** Admit the whole edit before binding or writing any vertices. */
export function prepareHumanNativeEdits(
  zero: Fields,
  served: { [G in Group]: Record<keyof Fields[G], boolean> },
) {
  const coverage: Map<string, IHumanNativeEditCoverage> = new Map();
  const readers: Map<string, (fields: Fields) => number | undefined> = new Map();
  const neutral: Map<string, number | undefined> = new Map();
  const exact: IHumanNativeEditCoverage = { type: "exact" };
  const sampled: IHumanNativeEditCoverage = {
    type: "approximated",
    referenceCaliperLimitMm: 1.5,
  };
  function register(
    path: string,
    read: (fields: Fields) => number | undefined,
    support: IHumanNativeEditCoverage,
  ): void {
    coverage.set(path, support);
    readers.set(path, read);
    neutral.set(path, read(zero));
  }
  function unsupported(reason: string): IHumanNativeEditCoverage {
    return { type: "unsupported", reason, recommendation: "full construction" };
  }
  register(
    "hipJointCentreBreadth",
    (f: Fields): number => f.hipJointCentreBreadth,
    exact,
  );
  register(
    "breastProjection",
    (f: Fields): number => f.breastProjection,
    unsupported("projection changes the chest construction"),
  );
  for (const key of Object.keys(zero.lengths) as (keyof Fields["lengths"])[]) {
    if (key !== "phalanges") {
      register("lengths." + key, (f: Fields): number => f.lengths[key], exact);
      continue;
    }
    for (const name of Object.keys(zero.lengths.phalanges))
      for (const index of [0, 1, 2] as const)
        register("lengths.phalanges." + name + "." + index,
          (f: Fields): number | undefined => f.lengths.phalanges[name]?.[index], exact);
  }
  for (const group of Object.keys(served) as Group[]) {
    const sites: Record<string, boolean> = served[group];
    for (const key of Object.keys(sites)) {
      const support: IHumanNativeEditCoverage = !sites[key]
        ? unsupported(
            group === "roots" && (key === "breast" || key === "nose")
              ? "root requires new attachment geometry"
              : "no calibrated surface on this master",
          )
        : group === "extremities" && (key === "finger" || key === "toe")
          ? exact
          : sampled;
      for (const axis of ["depth", "breadth"] as const)
        register(group + "." + key + "." + axis, (f: Fields): number => {
          const sizes: Record<string, IAutoMovieHumanNativeFields.ISize> = f[group];
          return sizes[key]![axis];
        }, support);
    }
  }
  function inspect(
    fields: Fields
  ): ReadonlyMap<string, IHumanNativeEditCoverage> {
    const edits: Map<string, IHumanNativeEditCoverage> = new Map();
    const rejected: string[] = [];
    for (const [path, read] of readers) {
      const value: number | undefined = read(fields);
      if (value === neutral.get(path)) continue;
      const support: IHumanNativeEditCoverage = coverage.get(path)!;
      if (support.type === "unsupported")
        rejected.push(path + " (" + support.reason + ")");
      else if (value === undefined || !Number.isFinite(value) || value <= 0)
        rejected.push(path + " (invalid length)");
      else edits.set(path, support);
    }
    for (const name of Object.keys(fields.lengths.phalanges))
      if (!Object.hasOwn(zero.lengths.phalanges, name))
        rejected.push("lengths.phalanges." + name);
    if (rejected.length > 0)
      throw new Error(rejected.join(", ") + " require full construction");
    return edits;
  }
  return { coverage, inspect };
}
type Fields = IAutoMovieHumanNativeFields;

type Group = "arm" | "leg" | "wall" | "roots" | "extremities";
