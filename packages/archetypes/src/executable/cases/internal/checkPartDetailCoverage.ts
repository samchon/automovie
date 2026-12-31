import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryModel } from "@automovie/geometry";
import type {
  IAutoMovieErrorBase,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieModelProducts,
  IAutoMoviePart,
  IAutoMoviePartModel,
  IAutoMoviePhysicalShape,
  IAutoMovieResult,
} from "@automovie/interface";
import { types } from "node:util";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { IPartDetailCheck } from "./IPartDetailCheck";
import { compareDrawnDetail } from "./compareDrawnDetail";
import { comparePartPhysics } from "./comparePartPhysics";
import { drawsJoinedBodies } from "./drawsJoinedBodies";
import { partSurfaceDigest } from "./partSurfaceDigest";

/** Number of part choices compiled per bounded compiler session batch. */
const BATCH_SIZE: number = 100;

/**
 * Assemble each choice of a part family once and verify both `"low"` and `"high"` detail modes:
 * equal mass/inertia, joints, sites, colliders and findings, visible drawings as large as the part
 * with closed surfaces, plus a differing drawn geometry unless `sameDetailReason` justifies why
 * nothing more exists. An input whose choices all give one thing is reported too.
 */
export function checkPartDetailCoverage(
  subjects: readonly IPartDetailCheck.ISubject[],
): IPartDetailCheck.IReport {
  const findings: IPartDetailCheck.IFinding[] = [];
  /** What each choice gives, as text that two choices share only if they give the same. */
  const given: Map<string, string> = new Map();
  /** The closed surfaces of the family that is read, whose choices share most of them. */
  let closed: { readonly key: string; readonly of: Map<string, IAutoMovieMesh[]> } = {
    key: "",
    of: new Map(),
  };
  let differing: number = 0;
  let justifiedEqual: number = 0;
  let unjustifiedEqual: number = 0;
  const report = (
    subject: IPartDetailCheck.ISubject,
    kind: IPartDetailCheck.IFinding["kind"],
    detail: string,
  ): void => {
    const { key, choice = "default", owner, target } = subject;
    findings.push({ kind, key, choice, owner, target, detail });
  };

  for (let start: number = 0; start < subjects.length; start += BATCH_SIZE) {
    const built: {
      readonly subject: IPartDetailCheck.ISubject;
      readonly ids: readonly [low: string, high: string];
      readonly part: IAutoMoviePart;
    }[] = [];
    const models: IAutoMoviePartModel[] = [];

    for (const [i, subject] of subjects.slice(start, start + BATCH_SIZE).entries()) {
      let part: IAutoMoviePart;
      try {
        part = subject.build();
      } catch (error) {
        report(subject, "build-error", error instanceof Error ? error.message : String(error));
        continue;
      }
      const ids = [`m${start + i}-low`, `m${start + i}-high`] as const;
      built.push({ subject, ids, part });
      models.push(
        AutoMovieArchetypePart.model(ids[0], AutoMovieArchetypePart.use(part, { detail: "low" })),
        AutoMovieArchetypePart.model(ids[1], AutoMovieArchetypePart.use(part, { detail: "high" })),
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

      for (const [index, { subject, ids, part }] of built.entries()) {
        const reasons = refused?.get(index);
        if (common !== undefined || reasons !== undefined) {
          report(subject, "compile-error", [...(common ?? []), ...(reasons ?? [])].join("; "));
          continue;
        }
        let low: IRead | readonly string[];
        let high: IRead | readonly string[];
        try {
          low = readDetail(compiler, part, ids[0]);
          high = readDetail(compiler, part, ids[1]);
        } catch (error) {
          report(subject, "compile-error", `threw: ${error instanceof Error ? error.message : String(error)}`);
          continue;
        }
        if (!("appearance" in low) || !("appearance" in high)) {
          const failed = (read: IRead | readonly string[]): readonly string[] =>
            "appearance" in read ? [] : read;
          report(subject, "compile-error", causesOf([...failed(low), ...failed(high)]).join("; "));
          continue;
        }

        const { key, choice, owner, target } = subject;
        if (closed.key !== key) closed = { key, of: new Map() };
        findings.push(
          ...comparePartPhysics({
            key,
            ...(choice === undefined ? {} : { choice }),
            owner,
            target,
            lowProps: low.properties,
            highProps: high.properties,
            lowJoints: low.joints,
            highJoints: high.joints,
            lowSites: low.sites,
            highSites: high.sites,
            lowSolids: low.solids,
            highSolids: high.solids,
            lowFindings: low.findings,
            highFindings: high.findings,
          }),
        );
        const expand = AutoMovieGeometryModel.createPartGroupReader();
        for (const { kind, detail } of compareDrawnDetail({
          plain: low.extent,
          low: low.appearance,
          high: high.appearance,
          joined: (id) => drawsJoinedBodies(part, id, expand),
          ...(subject.open === undefined ? {} : { open: subject.open }),
          closed: closed.of,
        }))
          report(subject, kind, detail);

        const lowDigest: string = partSurfaceDigest(low.appearance).digest;
        const highDigest: string = partSurfaceDigest(high.appearance).digest;
        given.set(`${key} ${choice ?? "default"}`, JSON.stringify([
          low.properties, low.joints, low.sites, low.solids, low.rig, lowDigest, highDigest,
          // No product of a model shows a rolling band, so the part itself tells it.
          part.type === "assembly" ? part.bands : undefined,
          high.appearance.materials.map(({ baseColor, opacity }) => [baseColor, opacity]),
        ]));

        const justified: boolean =
          typeof subject.sameDetailReason === "string" &&
          subject.sameDetailReason.trim().length > 0;
        if (lowDigest === highDigest) {
          if (justified) {
            justifiedEqual++;
          } else {
            unjustifiedEqual++;
            report(
              subject,
              "equal-detail",
              `low and high surfaces are identical (${lowDigest}) with no sameDetailReason in inventory`,
            );
          }
        } else {
          differing++;
          if (justified)
            report(
              subject,
              "stale-same-detail-reason",
              `high differs from low (${lowDigest} vs ${highDigest}) but sameDetailReason is set`,
            );
        }
      }
    } finally {
      compiler.close();
    }
  }

  for (const [subject, names] of variedInputs(subjects)) {
    const { axis, from } = subject.varies!;
    // A start that states the input is one of its choices, and a flag alone is told from none.
    const compared: readonly string[] =
      ` ${from}`.includes(` ${axis}=`) || (names.length === 1 && names[0]!.endsWith(`${axis}=true`))
        ? [from, ...names]
        : names;
    // A lone name is all that the input admits, so nothing can tell it from another.
    if (compared.length === 1) continue;
    const start: string | undefined = given.get(`${subject.key} ${compared[0]}`);
    if (start !== undefined && compared.every((name) => given.get(`${subject.key} ${name}`) === start))
      report(subject, "idle-choice", `every choice of ${axis} gives one thing: ${compared.join(", ")}`);
  }

  const order = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
  return {
    checked: subjects.length,
    differing,
    justifiedEqual,
    unjustifiedEqual,
    findings: findings.sort((a, b) =>
      order(a.key, b.key) || order(a.choice, b.choice) || order(a.kind, b.kind)),
  };
}

/** What one detail of a part gives. */
interface IRead {
  readonly properties: IAutoMovieModelProducts["properties"];
  readonly joints: readonly IAutoMovieModelProducts.IJoint[];
  readonly sites: IAutoMovieModelProducts["affordances"];
  readonly solids: Readonly<Record<string, readonly IAutoMoviePhysicalShape[]>>;

  /** The stated rig as text, whose channels no other product shows. */
  readonly rig: string;
  readonly extent: IAutoMovieModelProducts.IExtent | null;
  readonly appearance: IAutoMovieModel;
  readonly findings: readonly IAutoMovieErrorBase[];
}

/** @returns What the detail gives, or the reasons why a product of it fails. */
function readDetail(
  compiler: AutoMovieCompiler,
  part: IAutoMoviePart,
  id: string,
): IRead | readonly string[] {
  const reasons: string[] = [];
  const findings: IAutoMovieErrorBase[] = [];
  const take = <Value, Fallback>(
    product: string,
    result: IAutoMovieResult<Value, IAutoMovieErrorBase, Fallback>,
  ): Value | Fallback => {
    // Each detail has a model of its own, whose id is no part of what it tells.
    for (const warning of result.warnings ?? []) {
      // Only the high detail asks for a drawing, so only it can tell that a piece has none.
      if (
        "producer" in warning && warning.producer === "model.drawing" &&
        warning.kind === "missing"
      )
        continue;
      findings.push({
        ...warning,
        path: warning.path.replaceAll(id, "part"),
        reason: warning.reason.replaceAll(id, "part"),
        value: typeof warning.value === "string"
          ? warning.value.replaceAll(id, "part")
          : warning.value,
      });
    }
    if (!result.success)
      for (const { kind, reason } of result.errors)
        reasons.push(`${product} ${kind}: ${reason.replaceAll(id, "part")}`);
    return result.value;
  };
  const source = { type: "reference", target: "part-model", id } as const;
  const properties = take("properties", compiler.model.product(source, { type: "properties" }));
  const joints = take("joints", compiler.model.product(source, { type: "joints" }));
  const sites = take("sites", compiler.model.product(source, { type: "affordances" }));
  const solids = take("solids", compiler.model.product(source, { type: "solids" }));
  const rig = take("rig", compiler.model.product(source, { type: "statedRig" }));
  const features = part.type === "leaf"
    ? take("features", compiler.model.product(source, { type: "features" }))
    : null;
  const extent = take("extent", compiler.model.product(source, { type: "restExtent" }));
  const appearance = take("appearance", compiler.parts.appearance(id));
  if (reasons.length > 0) return reasons;
  if (joints === null || sites === null || solids === null || appearance === null)
    return ["appearance returned null"];
  return {
    properties,
    joints,
    sites,
    solids: features === null ? solids : rootSolids(solids, features, id),
    rig: JSON.stringify(rig).replaceAll(id, "part"),
    extent,
    // A leaf alone gives its piece the id of the model.
    appearance: part.type === "leaf"
      ? {
          ...appearance,
          parts: appearance.parts.map((piece) => ({ ...piece, id: piece.id.replace(id, "part") })),
        }
      : appearance,
    findings,
  };
}

/** What is said of a name that is missing because the piece that has it could not be built. */
const CONSEQUENCE: RegExp =
  /: (?:Child ".*" exposes no |Assembly has no |The assembly has no |Unavailable input |Unconnected member |No part of the model )/;

/**
 * Each reason once, although every product and both details repeat it. A child that failed also
 * lacks every name that its parent reads from it, so those reasons count only when they stand alone.
 */
function causesOf(reasons: readonly string[]): readonly string[] {
  const seen: Map<string, string> = new Map();
  for (const reason of reasons) {
    const said: string = reason.slice(reason.indexOf(": ") + 2);
    if (!seen.has(said)) seen.set(said, reason);
  }
  const all: readonly string[] = [...seen.values()];
  const causes: readonly string[] = all.filter((reason) =>
    !CONSEQUENCE.test(reason));
  return causes.length > 0 ? causes : all;
}

/** The first choice of each varied input, with the names of all choices of it. */
function variedInputs(
  subjects: readonly IPartDetailCheck.ISubject[],
): ReadonlyMap<IPartDetailCheck.ISubject, readonly string[]> {
  const firsts: Map<string, IPartDetailCheck.ISubject> = new Map();
  const groups: Map<IPartDetailCheck.ISubject, string[]> = new Map();
  for (const subject of subjects) {
    if (subject.varies === undefined) continue;
    const group: string = JSON.stringify([subject.key, subject.varies.from, subject.varies.axis]);
    const first: IPartDetailCheck.ISubject = firsts.get(group) ?? subject;
    firsts.set(group, first);
    groups.set(first, [...(groups.get(first) ?? []), subject.choice ?? "default"]);
  }
  return groups;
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
