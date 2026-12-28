import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieCompilerReference,
  IAutoMovieModel,
  IAutoMovieModelPlace,
  IAutoMoviePart,
  IAutoMoviePartModel,
} from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../../models/core/AutoMovieArchetypePart";
import type { IPartDetailCheck } from "./IPartDetailCheck";
import { partSurfaceDigest } from "./partSurfaceDigest";

/** Number of part families compiled per bounded compiler session batch. */
const BATCH_SIZE: number = 100;

/** Tolerance for comparing mass (kg) and center-of-mass / site coordinates (m). */
const EPS: number = 1e-6;

/**
 * Assemble each part family once and verify both `"low"` and `"high"` detail
 * modes: equal mass, joints and sites, plus a differing drawn surface unless
 * `sameDetailReason` justifies why nothing more exists.
 */
export function checkPartDetailCoverage(
  subjects: readonly IPartDetailCheck.ISubject[],
): IPartDetailCheck.IReport {
  const findings: IPartDetailCheck.IFinding[] = [];
  let differing: number = 0;
  let justifiedEqual: number = 0;
  let unjustifiedEqual: number = 0;

  for (let start: number = 0; start < subjects.length; start += BATCH_SIZE) {
    const batch: readonly IPartDetailCheck.ISubject[] = subjects.slice(
      start,
      start + BATCH_SIZE,
    );
    const built: {
      readonly subject: IPartDetailCheck.ISubject;
      readonly lowId: string;
      readonly highId: string;
      readonly part: IAutoMoviePart;
    }[] = [];
    const models: IAutoMoviePartModel[] = [];

    for (let i: number = 0; i < batch.length; i++) {
      const subject: IPartDetailCheck.ISubject = batch[i]!;
      let part: IAutoMoviePart;
      try {
        part = subject.build();
      } catch (error) {
        findings.push({
          kind: "build-error",
          key: subject.key,
          owner: subject.owner,
          target: subject.target,
          detail: error instanceof Error ? error.message : String(error),
        });
        continue;
      }
      const lowId: string = `m${start + i}-low`;
      const highId: string = `m${start + i}-high`;
      built.push({ subject, lowId, highId, part });
      models.push(
        A.model(lowId, A.use(part, { detail: "low" })),
        A.model(highId, A.use(part, { detail: "high" })),
      );
    }

    if (models.length === 0) continue;
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    try {
      const replaced = compiler.parts.replace(models);
      if (!replaced.success) {
        for (const { subject } of built) {
          findings.push({
            kind: "compile-error",
            key: subject.key,
            owner: subject.owner,
            target: subject.target,
            detail: replaced.errors.map((e) => e.reason).join("; "),
          });
        }
        continue;
      }

      for (const { subject, lowId, highId } of built) {
        const lowRef: IAutoMovieCompilerReference<"part-model"> = {
          type: "reference",
          target: "part-model",
          id: lowId,
        };
        const highRef: IAutoMovieCompilerReference<"part-model"> = {
          type: "reference",
          target: "part-model",
          id: highId,
        };

        let lowProps;
        let highProps;
        let lowJoints;
        let highJoints;
        let lowSites;
        let highSites;
        let lowApp;
        let highApp;
        try {
          lowProps = compiler.model.product(lowRef, { type: "properties" });
          highProps = compiler.model.product(highRef, { type: "properties" });
          lowJoints = compiler.model.product(lowRef, { type: "joints" });
          highJoints = compiler.model.product(highRef, { type: "joints" });
          lowSites = compiler.model.product(lowRef, { type: "affordances" });
          highSites = compiler.model.product(highRef, { type: "affordances" });
          lowApp = compiler.parts.appearance(lowId);
          highApp = compiler.parts.appearance(highId);
        } catch (error) {
          findings.push({
            kind: "compile-error",
            key: subject.key,
            owner: subject.owner,
            target: subject.target,
            detail: `threw: ${error instanceof Error ? error.message : String(error)}`,
          });
          continue;
        }

        if (
          !lowProps.success ||
          !highProps.success ||
          !lowJoints.success ||
          !highJoints.success ||
          !lowSites.success ||
          !highSites.success ||
          lowApp.value === null ||
          highApp.value === null
        ) {
          const reasons: string[] = [
            lowProps,
            highProps,
            lowJoints,
            highJoints,
            lowSites,
            highSites,
            lowApp,
            highApp,
          ]
            .filter((r) => !r.success)
            .flatMap((r) => r.errors.map((e) => `${e.kind}: ${e.reason}`));
          findings.push({
            kind: "compile-error",
            key: subject.key,
            owner: subject.owner,
            target: subject.target,
            detail: reasons.join("; ") || "appearance returned null",
          });
          continue;
        }

        const massErr: string | null = compareProperties(
          lowProps.value,
          highProps.value,
        );
        if (massErr !== null) {
          findings.push({
            kind: "mass-mismatch",
            key: subject.key,
            owner: subject.owner,
            target: subject.target,
            detail: massErr,
          });
        }

        const jointsErr: string | null = compareJoints(
          lowJoints.value,
          highJoints.value,
        );
        if (jointsErr !== null) {
          findings.push({
            kind: "joints-mismatch",
            key: subject.key,
            owner: subject.owner,
            target: subject.target,
            detail: jointsErr,
          });
        }

        const sitesErr: string | null = compareSites(
          lowSites.value,
          highSites.value,
        );
        if (sitesErr !== null) {
          findings.push({
            kind: "sites-mismatch",
            key: subject.key,
            owner: subject.owner,
            target: subject.target,
            detail: sitesErr,
          });
        }

        const lowDigest: IPartDetailCheck.ISurfaceDigest = partSurfaceDigest(
          lowApp.value as IAutoMovieModel,
        );
        const highDigest: IPartDetailCheck.ISurfaceDigest = partSurfaceDigest(
          highApp.value as IAutoMovieModel,
        );
        const same: boolean = lowDigest.digest === highDigest.digest;
        const justified: boolean =
          typeof subject.sameDetailReason === "string" &&
          subject.sameDetailReason.trim().length > 0;

        if (same) {
          if (justified) {
            justifiedEqual++;
          } else {
            unjustifiedEqual++;
            findings.push({
              kind: "equal-detail",
              key: subject.key,
              owner: subject.owner,
              target: subject.target,
              detail: `low and high surfaces are identical (${lowDigest.digest}) with no sameDetailReason in inventory`,
            });
          }
        } else {
          differing++;
          if (justified) {
            findings.push({
              kind: "stale-same-detail-reason",
              key: subject.key,
              owner: subject.owner,
              target: subject.target,
              detail: `high differs from low (${lowDigest.digest} vs ${highDigest.digest}) but sameDetailReason is set`,
            });
          }
        }
      }
    } finally {
      compiler.close();
    }
  }

  return {
    checked: subjects.length,
    differing,
    justifiedEqual,
    unjustifiedEqual,
    findings: findings.sort((a, b) =>
      a.key < b.key ? -1 : a.key > b.key ? 1 : a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : 0,
    ),
  };
}

function compareProperties(
  low: { readonly mass: number; readonly centerOfMass: { readonly x: number; readonly y: number; readonly z: number } } | null,
  high: { readonly mass: number; readonly centerOfMass: { readonly x: number; readonly y: number; readonly z: number } } | null,
): string | null {
  if (low === null && high === null) return null;
  if (low === null || high === null)
    return `mass null mismatch: low=${low === null ? "null" : low.mass}, high=${high === null ? "null" : high.mass}`;
  if (!nclose(low.mass, high.mass, EPS))
    return `mass differs: low=${low.mass} vs high=${high.mass}`;
  if (
    !nclose(low.centerOfMass.x, high.centerOfMass.x, EPS) ||
    !nclose(low.centerOfMass.y, high.centerOfMass.y, EPS) ||
    !nclose(low.centerOfMass.z, high.centerOfMass.z, EPS)
  )
    return `centerOfMass differs: low=(${low.centerOfMass.x},${low.centerOfMass.y},${low.centerOfMass.z}) vs high=(${high.centerOfMass.x},${high.centerOfMass.y},${high.centerOfMass.z})`;
  return null;
}

function compareJoints(
  low: readonly { readonly id: string; readonly kind: string }[],
  high: readonly { readonly id: string; readonly kind: string }[],
): string | null {
  if (low.length !== high.length)
    return `joint count differs: low=${low.length} vs high=${high.length}`;
  for (let i: number = 0; i < low.length; i++) {
    if (low[i]!.id !== high[i]!.id || low[i]!.kind !== high[i]!.kind)
      return `joint[${i}] differs: low=${low[i]!.id}:${low[i]!.kind} vs high=${high[i]!.id}:${high[i]!.kind}`;
  }
  return null;
}

function compareSites(
  low: readonly IAutoMovieModelPlace[],
  high: readonly IAutoMovieModelPlace[],
): string | null {
  if (low.length !== high.length)
    return `site count differs: low=${low.length} vs high=${high.length}`;
  const lowSorted = [...low].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const highSorted = [...high].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  for (let i: number = 0; i < lowSorted.length; i++) {
    const a: IAutoMovieModelPlace = lowSorted[i]!;
    const b: IAutoMovieModelPlace = highSorted[i]!;
    if (a.id !== b.id) return `site[${i}] id differs: low=${a.id} vs high=${b.id}`;
    const ta = a.frame.translation;
    const tb = b.frame.translation;
    if (
      !nclose(ta.x, tb.x, EPS) ||
      !nclose(ta.y, tb.y, EPS) ||
      !nclose(ta.z, tb.z, EPS)
    )
      return `site ${a.id} translation differs: low=(${ta.x},${ta.y},${ta.z}) vs high=(${tb.x},${tb.y},${tb.z})`;
  }
  return null;
}
