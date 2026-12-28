import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerReference,
  IAutoMovieModel,
  IAutoMoviePart,
  IAutoMoviePartModel,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../../models/core/AutoMovieArchetypePart";
import type { IPartDetailCheck } from "./IPartDetailCheck";
import { comparePartPhysics } from "./comparePartPhysics";
import { partSurfaceDigest } from "./partSurfaceDigest";

/** Number of part families compiled per bounded compiler session batch. */
const BATCH_SIZE: number = 100;

/**
 * Assemble each part family once and verify both `"low"` and `"high"` detail
 * modes: equal mass/inertia, joints, sites and colliders, valid appearances,
 * plus a differing drawn geometry unless `sameDetailReason` justifies why
 * nothing more exists.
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
        let lowSolids;
        let highSolids;
        let lowApp;
        let highApp;
        try {
          lowProps = compiler.model.product(lowRef, { type: "properties" });
          highProps = compiler.model.product(highRef, { type: "properties" });
          lowJoints = compiler.model.product(lowRef, { type: "joints" });
          highJoints = compiler.model.product(highRef, { type: "joints" });
          lowSites = compiler.model.product(lowRef, { type: "affordances" });
          highSites = compiler.model.product(highRef, { type: "affordances" });
          lowSolids = compiler.model.product(lowRef, { type: "solids" });
          highSolids = compiler.model.product(highRef, { type: "solids" });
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
          !lowSolids.success ||
          !highSolids.success ||
          !lowApp.success ||
          !highApp.success ||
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
            lowSolids,
            highSolids,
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

        findings.push(
          ...comparePartPhysics({
            key: subject.key,
            owner: subject.owner,
            target: subject.target,
            lowProps: lowProps.value,
            highProps: highProps.value,
            lowJoints: lowJoints.value,
            highJoints: highJoints.value,
            lowSites: lowSites.value,
            highSites: highSites.value,
            lowSolids: normalizeSolids(lowSolids.value, lowId),
            highSolids: normalizeSolids(highSolids.value, highId),
          }),
        );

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
      a.key < b.key
        ? -1
        : a.key > b.key
          ? 1
          : a.kind < b.kind
            ? -1
            : a.kind > b.kind
              ? 1
              : 0,
    ),
  };
}

function normalizeSolids(
  solids: Readonly<Record<string, readonly IAutoMoviePhysicalShape[]>>,
  modelId: string,
): Record<string, readonly IAutoMoviePhysicalShape[]> {
  const out: Record<string, readonly IAutoMoviePhysicalShape[]> = {};
  for (const [key, shapes] of Object.entries(solids)) {
    const normalized: string =
      key === modelId
        ? "$root"
        : key.startsWith(`${modelId}/`)
          ? key.slice(modelId.length + 1)
          : key.startsWith(`${modelId}:`)
            ? key.slice(modelId.length + 1)
            : key;
    out[normalized] = shapes;
  }
  return out;
}
