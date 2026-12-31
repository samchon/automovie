import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedCoordinate,
  IAutoMovieResolvedLink,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedSite,
  IAutoMovieRig,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { answerReading } from "./answerReading";
import { checkRigComfort } from "./checkRigComfort";
import { checkRigLandmarks } from "./checkRigLandmarks";
import { checkRigLinks } from "./checkRigLinks";
import { checkRigLoose } from "./checkRigLoose";
import { checkRigMaterials } from "./checkRigMaterials";
import { checkRigRelations } from "./checkRigRelations";
import { checkRigSounds } from "./checkRigSounds";
import { digestRig } from "./digestRig";
import { leaveFollowers } from "./leaveFollowers";
import { listRigRemedies } from "./listRigRemedies";
import { placeLooseSites } from "./placeLooseSites";
import { readMended } from "./readMended";
import { readRigCarriers } from "./readRigCarriers";
import { readRigEnds } from "./readRigEnds";
import { readRigRestPairs } from "./readRigRestPairs";
import { readRigSites } from "./readRigSites";
import { readRigSymmetries } from "./readRigSymmetries";

/** The parts of a rig in the order in which their findings are told. */
const PARTS: readonly string[] = [
  "links",
  "joints",
  "channels",
  "couplings",
  "shares",
  "sites",
  "restPairs",
  "ends",
  "carriers",
  "symmetries",
  "loose",
  "materials",
  "relations",
  "landmarks",
  "sounds",
  "habits",
];

/**
 * Write a rig with numbers in place of names, without what cannot be read. `null` when no link is left.
 *
 * @param keep Links and joints that stay although they only follow. Absent, all links stay.
 */
export function admitRig(
  rig: IAutoMovieRig,
  keep?: readonly string[],
  prepared?: IAutoMovieResolvedRig,
): IAutoMovieStagingResult<IAutoMovieResolvedRig, IAutoMovieResolvedRig | null> {
  const { value, errors, warnings } = prepared
    ? { value: prepared, errors: [], warnings: [] }
    : readMended(rig, {
        read: readRig,
        isLeft: ({ links }): boolean => links.length > 0,
        propose: listRigRemedies,
        order: PARTS,
      });
  const left: IAutoMovieResolvedRig | null = value && keep
    ? leaveFollowers(value, keep, (text) => {
        const reindexed: IAutoMovieResolvedRig | null = reindexShortRig(
          value,
          text,
        );
        if (reindexed !== null) return reindexed;
        const shorter: IRead = readRig(text);
        return shorter.report.errors.length === 0 ? shorter.value : null;
      })
    : value;
  return answerReading(left, errors, warnings);
}

/**
 * Re-index an already-validated rig after `leaveFollowers` removes pure-follower links,
 * joints and couplings, avoiding a full second validation and digest pass.
 * Returns `null` if any retained reference points to a removed link or coordinate.
 */
function reindexShortRig(
  given: IAutoMovieResolvedRig,
  rig: IAutoMovieRig,
): IAutoMovieResolvedRig | null {
  const keptIds: Set<string> = new Set(rig.links.map(({ id }) => id));
  const oldToNewLink: Int32Array = new Int32Array(given.links.length).fill(-1);
  const keptOldLinks: number[] = [];
  for (let i: number = 0; i < given.links.length; ++i) {
    if (keptIds.has(given.links[i]!.id)) {
      oldToNewLink[i] = keptOldLinks.length;
      keptOldLinks.push(i);
    }
  }
  if (keptOldLinks.length !== rig.links.length) return null;

  const jointByChild: Map<string, number> = new Map();
  const shortJoints = rig.joints ?? [];
  for (let j: number = 0; j < shortJoints.length; ++j)
    jointByChild.set(shortJoints[j]!.child, j);

  const oldToNewCoord: Int32Array = new Int32Array(given.coordinates.length).fill(
    -1,
  );
  const keptOldCoords: number[] = [];
  for (let c: number = 0; c < given.coordinates.length; ++c) {
    const link: number = given.coordinates[c]!.link;
    if (link < 0 || oldToNewLink[link]! >= 0) {
      oldToNewCoord[c] = keptOldCoords.length;
      keptOldCoords.push(c);
    }
  }

  const coordinates: IAutoMovieResolvedCoordinate[] = new Array(
    keptOldCoords.length,
  );
  for (let i: number = 0; i < keptOldCoords.length; ++i) {
    const old: IAutoMovieResolvedCoordinate = given.coordinates[keptOldCoords[i]!]!;
    const nextLink: number = old.link < 0 ? -1 : oldToNewLink[old.link]!;
    if (old.by !== null) {
      const nextBy: number = oldToNewCoord[old.by.coordinate]!;
      if (nextBy < 0) return null;
      coordinates[i] =
        { ...old, link: nextLink, by: { ...old.by, coordinate: nextBy } };
    } else {
      coordinates[i] = { ...old, link: nextLink };
    }
  }

  const newParents: Int32Array = new Int32Array(keptOldLinks.length);
  const newLasts: Int32Array = new Int32Array(keptOldLinks.length);
  for (let i: number = 0; i < keptOldLinks.length; ++i) {
    const old: IAutoMovieResolvedLink = given.links[keptOldLinks[i]!]!;
    const p: number = old.parent < 0 ? -1 : oldToNewLink[old.parent]!;
    if (old.parent >= 0 && p < 0) return null;
    newParents[i] = p;
    newLasts[i] = i;
  }
  for (let i: number = keptOldLinks.length - 1; i >= 1; --i) {
    const p: number = newParents[i]!;
    if (p >= 0 && newLasts[i]! > newLasts[p]!) newLasts[p] = newLasts[i]!;
  }

  const links: IAutoMovieResolvedLink[] = new Array(keptOldLinks.length);
  for (let i: number = 0; i < keptOldLinks.length; ++i) {
    const old: IAutoMovieResolvedLink = given.links[keptOldLinks[i]!]!;
    const joint: number = old.joint < 0 ? -1 : (jointByChild.get(old.id) ?? -2);
    if (joint === -2) return null;
    const first: number = old.first < 0 ? -1 : oldToNewCoord[old.first]!;
    if (old.first >= 0 && first < 0) return null;
    links[i] = {
      ...old,
      parent: newParents[i]!,
      last: newLasts[i]!,
      joint,
      first,
    };
  }

  const mapCoord = (c: number): number => (c < 0 ? -1 : oldToNewCoord[c]!);
  const mapLink = (l: number): number => (l < 0 ? -1 : oldToNewLink[l]!);
  const mapCoordArray = (arr: Int32Array): Int32Array | null => {
    const out: Int32Array = new Int32Array(arr.length);
    for (let i: number = 0; i < arr.length; ++i) {
      const mapped: number = mapCoord(arr[i]!);
      if (arr[i]! >= 0 && mapped < 0) return null;
      out[i] = mapped;
    }
    return out;
  };
  const mapLinkArray = (arr: Int32Array): Int32Array | null => {
    const out: Int32Array = new Int32Array(arr.length);
    for (let i: number = 0; i < arr.length; ++i) {
      const mapped: number = mapLink(arr[i]!);
      if (arr[i]! >= 0 && mapped < 0) return null;
      out[i] = mapped;
    }
    return out;
  };

  const keptCouplingRefs: Set<unknown> = new Set(rig.couplings ?? []);
  const givenDeclaredCouplings = given.rig.couplings ?? [];
  const couplings: IAutoMovieResolvedRig.ICoupling[] = [];
  for (let i: number = 0; i < given.couplings.length; ++i) {
    if (!keptCouplingRefs.has(givenDeclaredCouplings[i])) continue;
    const remapped = remapCoupling(given.couplings[i]!, mapCoord, mapLink);
    if (remapped === null) return null;
    couplings.push(remapped);
  }
  if (couplings.length !== (rig.couplings?.length ?? 0)) return null;

  const shares: IAutoMovieResolvedRig.IShare[] = [];
  for (let i: number = 0; i < given.shares.length; ++i) {
    const share = given.shares[i]!;
    const mapped = mapCoordArray(share.coordinates);
    if (mapped === null) return null;
    shares.push({ ...share, coordinates: mapped });
  }

  const sites: IAutoMovieResolvedSite[] = [];
  for (let i: number = 0; i < given.sites.length; ++i) {
    const site = given.sites[i]!;
    const link: number = mapLink(site.link);
    if (site.link >= 0 && link < 0) return null;
    if (site.carried !== undefined) {
      const carriedLink: number = mapLink(site.carried.link);
      if (carriedLink < 0) return null;
      sites.push({
        ...site,
        link,
        carried: { ...site.carried, link: carriedLink },
      });
    } else {
      sites.push({ ...site, link });
    }
  }

  const ends: IAutoMovieResolvedRig.IEnd[] = [];
  for (let i: number = 0; i < given.ends.length; ++i) {
    const end = given.ends[i]!;
    const from: number = mapLink(end.from);
    const bend: number = mapLink(end.bend);
    const endLinks = mapLinkArray(end.links);
    const endCoords = mapCoordArray(end.coordinates);
    if (
      (end.from >= 0 && from < 0) ||
      (end.bend >= 0 && bend < 0) ||
      endLinks === null ||
      endCoords === null
    )
      return null;
    ends.push({ ...end, from, bend, links: endLinks, coordinates: endCoords });
  }

  const carriers: IAutoMovieResolvedRig.ICarrier[] = [];
  for (let i: number = 0; i < given.carriers.length; ++i) {
    const carrier = given.carriers[i]!;
    const link: number = mapLink(carrier.link);
    if (carrier.link >= 0 && link < 0) return null;
    carriers.push({ ...carrier, link });
  }

  const symmetries: IAutoMovieResolvedRig.ISymmetry[] = [];
  for (let i: number = 0; i < given.symmetries.length; ++i) {
    const sym = given.symmetries[i]!;
    const symLinks: Int32Array = new Int32Array(keptOldLinks.length);
    for (let k: number = 0; k < keptOldLinks.length; ++k) {
      const img: number = mapLink(sym.links[keptOldLinks[k]!]!);
      if (img < 0) return null;
      symLinks[k] = img;
    }
    const symCoords: Int32Array = new Int32Array(keptOldCoords.length);
    const symFactors: Float64Array = new Float64Array(keptOldCoords.length);
    const symOffsets: Float64Array = new Float64Array(keptOldCoords.length);
    for (let k: number = 0; k < keptOldCoords.length; ++k) {
      const oldIdx: number = keptOldCoords[k]!;
      const img: number = mapCoord(sym.coordinates[oldIdx]!);
      if (img < 0) return null;
      symCoords[k] = img;
      symFactors[k] = sym.factors[oldIdx]!;
      symOffsets[k] = sym.offsets[oldIdx]!;
    }
    symmetries.push({
      ...sym,
      links: symLinks,
      coordinates: symCoords,
      factors: symFactors,
      offsets: symOffsets,
    });
  }

  return {
    rig,
    digest: "",
    links,
    coordinates,
    sites,
    ...(given.restPairs && { restPairs: given.restPairs }),
    shares,
    couplings,
    ends,
    carriers,
    symmetries,
    mass: given.mass,
  };
}

function remapCoupling(
  coupling: IAutoMovieResolvedRig.ICoupling,
  mapCoord: (c: number) => number,
  mapLink: (l: number) => number,
): IAutoMovieResolvedRig.ICoupling | null {
  let mappedWhile: IAutoMovieResolvedRig.ICondition[] | undefined;
  if ("while" in coupling && coupling.while !== undefined) {
    mappedWhile = [];
    for (let i: number = 0; i < coupling.while.length; ++i) {
      const cond = coupling.while[i]!;
      const c: number = mapCoord(cond.coordinate);
      if (c < 0) return null;
      mappedWhile.push({ ...cond, coordinate: c });
    }
  }
  switch (coupling.type) {
    case "sum": {
      const coords: Int32Array = new Int32Array(coupling.coordinates.length);
      for (let i: number = 0; i < coords.length; ++i) {
        const c: number = mapCoord(coupling.coordinates[i]!);
        if (c < 0) return null;
        coords[i] = c;
      }
      let times: Int32Array | undefined;
      if (coupling.times !== undefined) {
        times = new Int32Array(coupling.times.length);
        for (let i: number = 0; i < times.length; ++i) {
          const raw: number = coupling.times[i]!;
          const c: number = raw < 0 ? -1 : mapCoord(raw);
          if (raw >= 0 && c < 0) return null;
          times[i] = c;
        }
      }
      const holds: number | undefined =
        coupling.holds === undefined ? undefined : mapCoord(coupling.holds);
      if (coupling.holds !== undefined && holds! < 0) return null;
      return {
        ...coupling,
        ...(mappedWhile !== undefined && { while: mappedWhile }),
        coordinates: coords,
        ...(times !== undefined && { times }),
        ...(holds !== undefined && { holds }),
      };
    }
    case "table":
    case "rod": {
      const leader: number = mapCoord(coupling.leader);
      const follower: number = mapCoord(coupling.follower);
      if (leader < 0 || follower < 0) return null;
      return {
        ...coupling,
        ...(mappedWhile !== undefined && { while: mappedWhile }),
        leader,
        follower,
      };
    }
    case "swing": {
      const ball: number = mapCoord(coupling.ball);
      const follower: number = mapCoord(coupling.follower);
      if (ball < 0 || follower < 0) return null;
      return {
        ...coupling,
        ...(mappedWhile !== undefined && { while: mappedWhile }),
        ball,
        follower,
      };
    }
    case "loop": {
      const linkA: number = mapLink(coupling.a.link);
      const linkB: number = mapLink(coupling.b.link);
      if (linkA < 0 || linkB < 0) return null;
      return {
        ...coupling,
        a: { ...coupling.a, link: linkA },
        b: { ...coupling.b, link: linkB },
      };
    }
    case "latch": {
      const locked: number = mapCoord(coupling.locked);
      const by: number = mapCoord(coupling.by);
      if (locked < 0 || by < 0) return null;
      return { ...coupling, locked, by };
    }
  }
}

/** One reading. Its value counts only when the report has no error. */
interface IRead {
  readonly report: AutoMovieGeometryRigReadingOperations.IReadingReport;
  readonly value: IAutoMovieResolvedRig;
}

/** Test a whole rig as it stands and write it with numbers in place of names. */
function readRig(rig: IAutoMovieRig): IRead {
  const report: AutoMovieGeometryRigReadingOperations.IReadingReport = AutoMovieGeometryRigReadingOperations.openReport(
    "AutoMovieKinematicsRigAdmission.admit",
  );
  const { layout, coordinates, couplings, shares }: AutoMovieGeometryRigReadingOperations.IRigLaws = AutoMovieGeometryRigReadingOperations.readRigLaws(
    rig,
    report,
  );
  checkRigLinks(layout, report);
  checkRigComfort(layout, report);
  const sites: IAutoMovieResolvedRig["sites"] = readRigSites(layout, report);
  const restPairs = rig.restPairs && readRigRestPairs(layout, report);
  const ends: readonly IAutoMovieResolvedRig.IEnd[] = readRigEnds(
    layout,
    report,
  );
  const carriers: readonly IAutoMovieResolvedRig.ICarrier[] = readRigCarriers(
    layout,
    report,
  );
  const symmetries: readonly IAutoMovieResolvedRig.ISymmetry[] = readRigSymmetries(
    layout,
    report,
  );
  const loose: number = checkRigLoose(layout, report);
  checkRigMaterials(layout, report);
  checkRigRelations(layout, report);
  checkRigLandmarks(layout, report);
  checkRigSounds(layout, report);
  const refused: boolean = report.errors.length > 0;
  const masses: readonly (number | null)[] = rig.links.map(
    ({ mass }): number | null => mass && mass.mass,
  );
  const value: IAutoMovieResolvedRig = {
    rig,
    ...(refused ? { digest: "" } : digestRig(rig)),
    links: layout.links,
    coordinates,
    sites,
    ...(restPairs && { restPairs }),
    shares,
    couplings,
    ends,
    carriers,
    symmetries,
    mass: masses.includes(null)
      ? null
      : masses.reduce(
          (total: number, mass: number | null): number => total + mass!,
          loose,
        ),
  };
  return {
    report,
    value: refused ? value : { ...value, sites: placeLooseSites(value, layout) },
  };
}
