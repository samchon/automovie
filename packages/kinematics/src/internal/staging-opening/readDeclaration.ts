import type {
  IAutoMovieCompilerReference,
  IAutoMovieDeclaration,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStaging,
  IAutoMovieRig,
  IAutoMovieRigMass,
  IAutoMovieStagedState,
  IAutoMovieStaging,
  IAutoMovieStagingBody,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { findingsOf } from "../finding-placing/findingsOf";
import type { IPasses } from "../leg-solving/IPasses";
import type { IMadeRig } from "../rig-making/IMadeRig";
import { sameInput } from "../span-recalling/sameInput";
import { stagedFinding } from "../staged-motion/stagedFinding";
import { admitMeasuredRig } from "./admitMeasuredRig";
import { goingOn } from "./goingOn";

/**
 * Admit the rigs and put numbers in place of names.
 *
 * The work goes on with whatever could be read. A body without a rig is left out by the
 * reading, with what names it, and every other fault is mended or left out there as well. So
 * one answer holds every fault of the declaration beside the staging that can be played.
 *
 * Links that only follow and that the staging does not name are left out of the rigs. Such are
 * those of a chain, and whoever reads a frame of the motion places them from what leads them.
 *
 * All places in the findings are those of the declaration.
 */
export function readDeclaration(props: {
  readonly passes: Pick<IPasses, "admitRig" | "canOmitRigNames" | "readStaging" | "findReads">;
  readonly staging: IAutoMovieStaging;

  /** The state from which it goes on. Absent or `null`, nothing went before. */
  readonly continues?: IAutoMovieStagedState | null;
  readonly rig: (
    reference: IAutoMovieCompilerReference<IAutoMovieDeclaration["type"]>,
  ) => IAutoMovieStagingResult<IAutoMovieRig, IAutoMovieRig | null>;
}): IAutoMovieStagingResult<IRead, IRead | null> {
  const { passes } = props;
  const findings: IPasses.IFinding[] = [];
  const rigs: Record<string, IAutoMovieResolvedRig | null> = {};
  const replaced = new Set<string>();
  let pickup = false;
  for (const { replaces } of props.staging.bodies) if (replaces) {
    pickup = true;
    if (replaces.from === undefined) replaced.add(placementKey(replaces));
  }
  // Collect the environment once even if a panel precedes it. Findings still follow the bodies.
  const environments = new Map<number, ReturnType<typeof props.rig>>();
  const masses = new Map<string, IAutoMovieRigMass | null>();
  if (pickup) for (const [index, { rig }] of props.staging.bodies.entries()) {
    if (rig.type !== "reference" || rig.target !== "environment") continue;
    const found = props.rig(rig);
    environments.set(index, found);
    const world: IMadeRig | null = found.value;
    for (const { placement, mass } of world?.releases ?? []) {
      const key = placementKey(placement);
      masses.set(key, masses.has(key) ? null : mass);
    }
  }
  const named: ReturnType<typeof AutoMovieKinematicsRigAdmission.named> | undefined =
    passes.canOmitRigNames?.(passes.admitRig, props.staging) === true
      ? undefined
      : AutoMovieKinematicsRigAdmission.named(props.staging);
  props.staging.bodies.forEach((
    body: IAutoMovieStagingBody,
    index: number,
  ): void => {
    // Admission still reports every declaration. Only the first can survive a duplicate.
    const first: boolean = !Object.hasOwn(rigs, body.id);
    if (first)
      Object.defineProperty(rigs, body.id, {
        value: null, writable: true, enumerable: true, configurable: true,
      });
    const here: readonly (string | number)[] = ["bodies", index, "rig"];
    const inPlace: boolean = body.rig.type === "rig";
    // A fault inside another declaration lies there. The body names it as its cause.
    const place = (finding: IPasses.IFinding): IPasses.IFinding =>
      inPlace
        ? { ...finding, segments: [...here, ...finding.segments] }
        : { ...finding, segments: here, causes: [{ ...finding, via: [{ segments: here }, ...(finding.via ?? [])] }] };
    const found: IAutoMovieStagingResult<IAutoMovieRig, IAutoMovieRig | null> =
      body.rig.type === "rig" ? { success: true, value: body.rig } : environments.get(index) ?? props.rig(body.rig);
    const prior = findingsOf(found);
    findings.push(...prior.map(place));
    if (found.value === null) return;
    let rig = body.rig.type === "reference" && body.rig.target === "environment" && replaced.size
      ? remainingObstacles(found.value, replaced)
      : found.value;
    const mass = body.replaces && masses.size ? masses.get(placementKey(body.replaces)) : undefined;
    if (mass !== undefined) {
      const link = rig.links.length === 1 ? rig.links[0] : undefined;
      if (mass && link && link.mass === null) rig = { ...rig, links: [{ ...link, mass }] };
      else if (!mass || !link || link.mass?.mass !== mass.mass) {
        findings.push(stagedFinding("readDeclaration", {
          kind: mass ? "conflict" : "ambiguous", value: body.id, segments: ["bodies", index, "replaces"],
          expected: mass ? "One rigid piece of " + mass.mass + " kg" : "One environment containing the piece",
          reason: mass ? "The replacement does not carry the mass of its released piece." :
            "Several environments supply the same piece.",
          fix: "Name a unique piece and give it a single link with its mass or with mass left unknown.",
        }));
      }
    }
    const unit: string = `${props.staging.id}/${body.id}`;
    const keep: readonly string[] = named?.(rig) ?? [];
    const admitted = body.rig.type === "reference" && body.rig.target !== "rig"
      ? admitMeasuredRig(passes.admitRig, unit, rig, keep)
      : passes.admitRig(unit, { rig, keep });
    // The reader already reported the declaration. New faults can arise
    // from the measured offsets or a replacement in this staging.
    const own: readonly IPasses.IFinding[] = findingsOf(admitted).filter((finding) =>
      inPlace || !prior.some((entry) => sameInput(entry, finding)));
    findings.push(...own.map(place));
    if (first) rigs[body.id] = admitted.value;
  });

  const staging: IAutoMovieStagingResult<IAutoMovieResolvedStaging, IAutoMovieResolvedStaging | null> = passes.readStaging(
    props.staging.id,
    {
      staging: props.staging,
      rigs,
      ...goingOn(rigs, props.continues ?? null),
    },
  );
  findings.push(...findingsOf(staging));
  let value: IRead | null = null;
  if (staging.value !== null) {
    const reads: IAutoMovieStagingResult<IAutoMovieResolvedReads> = passes.findReads(
      props.staging.id,
      { staging: staging.value },
    );
    findings.push(...findingsOf(reads));
    if (reads.value !== null)
      value = { staging: staging.value, reads: reads.value, rigs };
  }
  const errors: IPasses.IFinding[] = [];
  const warnings: IPasses.IFinding[] = [];
  for (const finding of findings) (finding.severity === "error" ? errors : warnings).push(finding);
  const beside = warnings.length === 0 ? {} : { warnings };
  return errors.length === 0 && value !== null
    ? { success: true, value, ...beside }
    : { success: false, value, errors, ...beside };
}

function placementKey({ path, iterations }: IAutoMovieStagingBody.IPlacement): string {
  let key = `${path.length}`;
  for (let i = 0; i < path.length; ++i) {
    const part = path[i]!;
    key += `:${part.length}:${part}`;
  }
  if (iterations !== undefined) {
    key += `|${iterations.length}`;
    for (let i = 0; i < iterations.length; ++i) key += `,${iterations[i]!}`;
  }
  return key;
}

/** Keep the shared environment intact. Only this staging admits the remaining solids across all links. */
function remainingObstacles(rig: IMadeRig, replaced: ReadonlySet<string>): IAutoMovieRig {
  const { obstacles, linkObstacles, ...declaration } = rig;
  if (!obstacles && !linkObstacles) return rig;
  const removedSolids = new Set<string>();
  let changed = false;
  const remaining = rig.links.map((link, linkIndex) => {
    const owners =
      linkObstacles?.[linkIndex] ?? (linkIndex === 0 ? obstacles : undefined);
    if (!owners) return { link, owners: [] };
    const kept: (IAutoMovieStagingBody.IPlacement | null)[] = [];
    const solids = link.solids.filter((solid, index) => {
      const owner = owners[index];
      if (owner && replaced.has(placementKey(owner))) {
        removedSolids.add(solid.id);
        return false;
      }
      kept.push(owner ?? null);
      return true;
    });
    if (solids.length === link.solids.length) return { link, owners };
    changed = true;
    return { link: { ...link, solids }, owners: kept };
  });
  if (!changed) return rig;
  const removedSites = new Set<string>();
  const surfaces = declaration.surfaces && Object.fromEntries(
    Object.entries(declaration.surfaces).filter(([, binding]) => {
      if (!removedSolids.has(binding.solid)) return true;
      removedSites.add(binding.ground);
      if (binding.patch !== undefined) removedSites.add(binding.patch);
      return false;
    }),
  );
  const sites = declaration.sites?.filter(
    (site) =>
      !removedSites.has(site.id) && (site.surface.type !== "solid" || !removedSolids.has(site.surface.solid)),
  );
  // A delayed replacement on the same link must still name the surviving
  // occurrence after unconditional removals have shifted the solid numbers.
  const result: IMadeRig = {
    ...declaration,
    ...(surfaces && { surfaces }),
    links: remaining.map(({ link }) => link),
    ...(obstacles && { obstacles: remaining[0]!.owners }),
    ...(linkObstacles && { linkObstacles: remaining.map(({ owners }) => owners) }),
    ...(sites === undefined ? {} : { sites }),
  };
  return result;
}

/** A staging in numbers, with what each of its statements depends on. */
interface IRead {
  readonly staging: IAutoMovieResolvedStaging;
  readonly reads: IAutoMovieResolvedReads;

  /** The admitted rig of each declared body, or `null`, for another reading of the same staging. */
  readonly rigs: Readonly<Record<string, IAutoMovieResolvedRig | null>>;
}
