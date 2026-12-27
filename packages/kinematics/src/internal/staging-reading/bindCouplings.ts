import { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type {
  IAutoMovieEnvironmentCoupling,
  IAutoMovieStagingBindings,
  IAutoMovieStagingCoupling,
  IAutoMovieStagingCouplingMember,
  IAutoMovieStagingGroup,
} from "@automovie/interface";

/** Bind a group's couplings once. A missing joint invalidates its whole tie, never a single term. */
export function bindCouplings(
  { bindings: _, statements, ...group }: IAutoMovieStagingGroup,
  { members, couplings, during, prefix }: IAutoMovieStagingBindings,
  report: Reading.IReadingReport,
  path: Reading.ReadingPath,
): IAutoMovieStagingGroup {
  const index: Map<string, IAutoMovieStagingCouplingMember> = new Map();
  for (const { joint, as } of members) {
    const key: string = nameOf(joint);
    if (!index.has(key)) index.set(key, as);
  }
  const bound: IAutoMovieStagingCoupling[] = [];
  for (const [ordinal, coupling] of couplings.entries()) {
    const tie: IAutoMovieStagingCoupling["tie"] | null = read(
      coupling,
      ordinal,
    );
    if (tie === null) continue;
    bound.push({
      type: "coupling",
      id: prefix + ordinal,
      ...(group.location === undefined ? {} : { location: group.location }),
      during,
      tie,
    });
  }
  return {
    ...group,
    statements: bound.length === 0 ? statements : [...statements, ...bound],
  };

  function read(
    coupling: IAutoMovieEnvironmentCoupling,
    ordinal: number,
  ): IAutoMovieStagingCoupling["tie"] | null {
    if (coupling.type === "table") {
      const leader: IAutoMovieStagingCouplingMember | null = member(
        coupling.leader,
        ordinal,
        "leader",
      );
      const follower: IAutoMovieStagingCouplingMember | null = member(
        coupling.follower,
        ordinal,
        "follower",
      );
      return leader && follower
        ? { type: "table", leader, follower, rows: coupling.rows }
        : null;
    }
    const terms: ISum["terms"][number][] = [];
    for (const [i, term] of coupling.terms.entries()) {
      const { coordinate: joint, times: other, ...rest }: typeof term = term;
      const coordinate: IAutoMovieStagingCouplingMember | null = member(
        joint,
        ordinal,
        "terms",
        i,
        "coordinate",
      );
      const times: IAutoMovieStagingCouplingMember | null | undefined =
        other === undefined
          ? undefined
          : member(other, ordinal, "terms", i, "times");
      if (coordinate !== null && times !== null)
        terms.push({ ...rest, coordinate, ...(times === undefined ? {} : { times }) });
    }
    return terms.length === coupling.terms.length
      ? { type: "sum", terms, range: coupling.range }
      : null;
  }

  function member(
    joint: IAutoMovieEnvironmentCoupling.IJoint,
    ordinal: number,
    ...fields: (string | number)[]
  ): IAutoMovieStagingCouplingMember | null {
    const key: string = nameOf(joint);
    const found: IAutoMovieStagingCouplingMember | undefined = index.get(key);
    if (found !== undefined) return found;
    const name: string = `${joint.thing.join("/")}.${joint.joint}`;
    Reading.addFinding(report, {
      kind: "reference",
      segments: [...path, "couplings", ordinal, ...fields],
      value: key,
      expected: "A joint listed in the group's members",
      reason: `The coupling joint "${name}" is missing from members.`,
      fix: "Bind the joint to a coordinate or relation direction, or omit the coupling.",
    });
    return null;
  }
}

type ISum = Extract<IAutoMovieStagingCoupling["tie"], { type: "sum" }>;

/** Preserve path components even when a name contains a separator. */
function nameOf(
  { thing, joint }: IAutoMovieEnvironmentCoupling.IJoint,
): string {
  return JSON.stringify([thing, joint]);
}
