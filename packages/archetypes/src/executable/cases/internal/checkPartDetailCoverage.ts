import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerReference,
  IAutoMovieModel,
  IAutoMovieModelProducts,
  IAutoMoviePart,
  IAutoMoviePartModel,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";
import { types } from "node:util";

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
    const end: number = Math.min(start + BATCH_SIZE, subjects.length);
    const built: {
      readonly subject: IPartDetailCheck.ISubject;
      readonly lowId: string;
      readonly highId: string;
      readonly part: IAutoMoviePart;
    }[] = [];
    const models: IAutoMoviePartModel[] = [];

    for (let i: number = start; i < end; i++) {
      const subject: IPartDetailCheck.ISubject = subjects[i]!;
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
      const lowId: string = `m${i}-low`;
      const highId: string = `m${i}-high`;
      built.push({ subject, lowId, highId, part });
      models.push(
        A.model(lowId, A.use(part, { detail: "low" })),
        A.model(highId, A.use(part, { detail: "high" })),
      );
    }

    if (models.length === 0) continue;
    const compiler: AutoMovieCompiler = new AutoMovieCompiler({ brands: types });
    try {
      const replaced = compiler.parts.replace(models);
      let refused: Map<number, string[]> | undefined;
      let common: string[] | undefined;
      if (!replaced.success) {
        // In a fresh session every declaration is an addition. A rejected pair does
        // not prevent the compiler from retaining the other declarations.
        refused = new Map();
        for (const error of replaced.errors) {
          const [operation, index] = error.domain === "compiler" ? error.segments : [];
          if (operation !== "add" || typeof index !== "number" || !models[index]) {
            (common ??= []).push(error.reason);
            continue;
          }
          const pair = Math.floor(index / 2);
          const reasons = refused.get(pair);
          if (reasons === undefined) refused.set(pair, [error.reason]);
          else reasons.push(error.reason);
        }
      }

      for (const [index, { subject, lowId, highId, part }] of built.entries()) {
        const reasons = refused?.get(index);
        if (common !== undefined || reasons !== undefined) {
          findings.push({
            kind: "compile-error",
            key: subject.key,
            owner: subject.owner,
            target: subject.target,
            detail: [...(common ?? []), ...(reasons ?? [])].join("; "),
          });
          continue;
        }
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

        const solidsFor = (ref: IAutoMovieCompilerReference<"part-model">) => {
          const solids = compiler.model.product(ref, { type: "solids" });
          if (!solids.success || part.type !== "leaf") return solids;
          const features = compiler.model.product(ref, { type: "features" });
          if (!features.success) return features;
          return {
            ...solids,
            value: rootSolids(solids.value, features.value, ref.id),
          };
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
          lowSolids = solidsFor(lowRef);
          highSolids = solidsFor(highRef);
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
          const reasons = Object.entries({
            lowProps, highProps, lowJoints, highJoints, lowSites, highSites,
            lowSolids, highSolids, lowApp, highApp,
          }).flatMap(([product, result]) => result.success
            ? result.value === null && (product === "lowApp" || product === "highApp")
              ? [`${product} returned null`]
              : []
            : result.errors.map((e) => `${product} ${e.kind}: ${e.reason}`));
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
            lowSolids: lowSolids.value,
            highSolids: highSolids.value,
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

/**
 * A standalone leaf inherits its model id. Use the compiler's feature ordinal
 * for each physical cell, leaving all authored assembly keys untouched.
 */
function rootSolids(
  solids: Readonly<Record<string, readonly IAutoMoviePhysicalShape[]>>,
  features: readonly IAutoMovieModelProducts.IFeature[],
  modelId: string,
): Record<string, readonly IAutoMoviePhysicalShape[]> {
  const out: Record<string, readonly IAutoMoviePhysicalShape[]> = {};
  const seen = new Set<string>();
  for (const { source, partId } of features) {
    if (!Object.hasOwn(solids, partId)) continue;
    if (source.path.length !== 1 || source.path[0] !== modelId)
      throw new Error(`Unexpected root solid path for ${partId}`);
    const key = JSON.stringify(source.feature ?? 0);
    if (seen.has(partId) || Object.hasOwn(out, key))
      throw new Error(`Repeated root solid ${partId} or feature ${key}`);
    seen.add(partId);
    out[key] = solids[partId]!;
  }
  if (seen.size !== Object.keys(solids).length)
    throw new Error(`Missing physical feature for a solid of ${modelId}`);
  return out;
}
