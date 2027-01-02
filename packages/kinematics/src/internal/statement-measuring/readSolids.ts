import type { IAutoMovieResolvedFrameFixed } from "@automovie/interface";
import { AutoMoviePhysicsClearanceReading } from "@automovie/physics";

import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import { refuseWay } from "../path-laying/refuseWay";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { takeStaged } from "../staged-answers/takeStaged";
import type { IKeptClearance } from "./IKeptClearance";
import type { IMeasuringScene } from "./IMeasuringScene";
import type { IMovedFrame } from "./IMovedFrame";
import type { ISolidGap } from "./ISolidGap";
import { prepareSolidOwners } from "./prepareSolidOwners";
import { moveFrameColumns } from "./moveFrameColumns";
import { nearerGap } from "./nearerGap";
import { prepareSolidReader } from "./prepareSolidReader";
import { projectGap } from "./projectGap";
import { relativeColumns } from "./relativeColumns";

/**
 * Read some pairs of solids at one pose with the change of each distance.
 *
 * The nearest points `A` and `B` are fixed in their links for the length of one step, so with
 * the direction `n` from `a` to `b` a distance changes by `n . (vB - vA)`. A pair whose body has
 * no pose is left out and told, and so is one without a distance.
 *
 * @param numbers The pairs, by their number in the solids.
 * @param near Metres beside its gap beyond which a pair is only bounded, or `null` when every
 *   distance is wanted.
 * @param skipped The number of already answered valid pairs before each request in the full list.
 * @param readMoves The same link columns that bound the step of this pose.
 * @param beyond Whether a pair needs no change at an exact distance. It is returned with a zero change then, and marked.
 * @param recent Previous distances of one immutable pose search. Columns and findings are read anew.
 */
export function readSolids(
  scene: IMeasuringScene,
  solids: AutoMovieKinematicsStatementMeasuring.ISolids,
  numbers: readonly number[],
  near: number | null,
  findings: StagedFinding[],
  skipped?: readonly number[],
  readMoves?: Parameters<typeof moveFrameColumns>[2],
  beyond?: (pair: number, distance: number) => boolean,
  recent?: IKeptClearance,
): readonly ISolidGap[] {
  const { bodies, first, pairs } = solids;
  if (numbers.length === 0) return [];
  const measured = scene.selection?.solids === solids && scene.selection.numbers === numbers
    ? scene.selection
    : undefined;
  const owner = measured?.owner ??
    (scene.clearance?.solids === solids ? scene.clearance.owner : undefined) ??
    prepareSolidOwners(solids);
  // Pair endpoints are global link numbers. Resolve each once for this pose,
  // retaining the local index even when both bodies use the same rig.
  const endpoints = new Map<number, { body: number; link: number }>();
  const locate = (solid: number) => {
    const known = endpoints.get(solid);
    if (known) return known;
    const body = owner(solid);
    const endpoint = { body, link: body < 0 ? -1 : solid - first[body]! };
    endpoints.set(solid, endpoint);
    return endpoint;
  };
  // A partial sweep has no pose beyond its last complete link. The unused
  // zeros in the placement buffer must never reach a distance calculation.
  const missing = new Map<number, readonly StagedFinding[]>();
  const valid: number[] = [];
  const original: number[] | undefined = skipped === undefined ? undefined : [];
  for (let i: number = 0; i < numbers.length; ++i) {
    const number: number = numbers[i]!;
    const { pair } = pairs[number]!;
    const { body: bodyA, link: linkA } = locate(pair.a);
    if (bodyA < 0 || !scene.placing.links[bodyA]) {
      findings.push(...refuseWay(
        "AutoMovieKinematicsStatementMeasuring.measure",
        {
          kind: "missing", value: pair.a, expected: "The pose of both bodies of a pair",
          reason: `Pair ${number} of the solids names link ${pair.a}, and its body has no pose at this moment.`,
          fix: "Place that body first, or leave the pair out while it is absent.",
        },
        ["solids", "pairs", number],
      ).errors);
      continue;
    }
    const { body: bodyB, link: linkB } = locate(pair.b);
    if (bodyB < 0 || !scene.placing.links[bodyB]) {
      findings.push(...refuseWay(
        "AutoMovieKinematicsStatementMeasuring.measure",
        {
          kind: "missing", value: pair.b, expected: "The pose of both bodies of a pair",
          reason: `Pair ${number} of the solids names link ${pair.b}, and its body has no pose at this moment.`,
          fix: "Place that body first, or leave the pair out while it is absent.",
        },
        ["solids", "pairs", number],
      ).errors);
      continue;
    }
    const absent: number | null =
      bodies.links[pair.a] && scene.placing.links[bodyA]!.frames.length < 7 * (linkA + 1)
        ? pair.a
        : bodies.links[pair.b] && scene.placing.links[bodyB]!.frames.length < 7 * (linkB + 1)
          ? pair.b
          : null;
    if (absent !== null) {
      let errors = missing.get(absent);
      if (errors === undefined) {
        errors = refuseWay(
          "AutoMovieKinematicsStatementMeasuring.measure",
          {
            kind: "missing",
            value: absent,
            expected: "A pose for the link of a solid",
            reason: `Link ${absent} has no complete pose at this moment.`,
            fix: "Sweep that link before measuring its clearance.",
          },
          ["solids", "bodies", "links", absent],
        ).errors;
        missing.set(absent, errors);
      }
      findings.push(...errors);
      continue;
    }
    if (skipped !== undefined) original!.push(valid.length + skipped[i]!);
    valid.push(number);
  }
  if (valid.length === 0) return [];

  const shared = scene.clearance?.solids === solids
    ? scene.clearance.reader()
    : undefined;
  const reader = shared ?? measured?.reader?.(valid) ?? prepareSolidReader(solids, valid);
  const places = new Float64Array(reader.width);
  if (measured) {
    // Preserve the global link stride without copying unrequested rig chains.
    for (const [solid, { body, link }] of endpoints) {
      const swept = scene.placing.links[body];
      if (!swept || !bodies.links[solid] || link < 0 || swept.frames.length < 7 * (link + 1))
        continue;
      places.set(swept.frames.subarray(7 * link, 7 * (link + 1)), 7 * solid);
    }
  } else for (const body of owner.placed) {
    const swept = scene.placing.links[body];
    if (swept) places.set(swept.frames, 7 * first[body]!);
  }
  // Compact only the requested pairs. Physics numbers diagnostics in selection order.
  const uniquePairs: AutoMoviePhysicsClearanceReading.IProps["pairs"][number][] = shared
    ? []
    : reader.distinct;
  const placedToUnique = new Int32Array(valid.length);
  const firstIndexOfUnique: number[] = [];
  const selection: number[] = [];
  const selected = shared ? new Map<number, number>() : null;
  for (const [i, number] of valid.entries()) {
    if (!selected) {
      const index = reader.numbers[i]!;
      placedToUnique[i] = index;
      if (index === firstIndexOfUnique.length) firstIndexOfUnique.push(i);
      continue;
    }
    const key = reader.numbers[number]!;
    let index = selected.get(key);
    if (index === undefined) {
      index = selection.length;
      selected.set(key, index);
      selection.push(key);
      firstIndexOfUnique.push(i);
      uniquePairs.push(pairs[number]!.pair);
    }
    placedToUnique[i] = index;
  }
  // A subset reader expands places into a different link layout. Only
  // ordinary pairs use the original endpoint numbers without remapping.
  const previous = recent?.last;
  const remember = recent && shared && reader.read && valid.length === numbers.length &&
    reader.width === 7 * bodies.links.length ? recent : undefined;
  const repeated = remember && previous && previous.read === reader.read &&
    Object.is(previous.near, near) && previous.selection.length === selection.length &&
    selection.every((key, i) => key === previous.selection[i]) &&
    samePlaces(previous.places, places, endpoints.keys());
  const clearanceResult = repeated
    ? previous.result
    : reader.read
      ? reader.read(places, near ?? undefined, shared ? selection : undefined)
      : AutoMoviePhysicsClearanceReading.read({
          bodies,
          places,
          pairs: uniquePairs,
          ...(near === null ? {} : { near }),
        });
  if (recent && !repeated)
    recent.last = remember && reader.read && clearanceResult.success && !clearanceResult.warnings
      ? { read: reader.read, places, near, selection, result: clearanceResult }
      : null;
  const start: number = findings.length;
  let readUnique: readonly (AutoMoviePhysicsClearanceReading.IReading | null)[];
  if (uniquePairs.length === valid.length) {
    readUnique = takeStaged(clearanceResult, findings);
  } else {
    readUnique = clearanceResult.value;
    replayClearanceFindings(
      clearanceResult,
      bodies.links,
      7 * bodies.links.length,
      uniquePairs,
      placedToUnique,
      firstIndexOfUnique,
      findings,
    );
  }
  // Physics numbers the valid pairs it sees. Earlier exact answers were valid
  // too, so they count in the original indices even though Physics skipped them.
  const indices = measured ? valid : original;
  if (indices !== undefined)
    for (let i = start; i < findings.length; ++i) {
      const finding: StagedFinding = findings[i]!;
      const [name, index] = finding.segments;
      if (name === "pairs" && typeof index === "number")
        findings[i] = remapPairFinding(finding, index, indices[index]!);
    }
  // For upper-only clearance goals (`least === -Infinity`), `boundSolids` constrains only the
  // single nearest pair (first minimum in declaration order) and leaves every other pair at
  // `[-Infinity, Infinity]`. Skip `moveFrameColumns` and dense Jacobian assembly for pairs that
  // are strictly non-nearest across every upper-only statement referencing them and unused elsewhere.
  const upperOnly: ReadonlySet<number> | undefined =
    near === null &&
    scene.upperOnlySolids !== undefined &&
    scene.upperOnlySolids.size > 0
      ? scene.upperOnlySolids
      : undefined;
  let needsJacobian: Uint8Array | null = null;
  if (upperOnly !== undefined) {
    needsJacobian = new Uint8Array(uniquePairs.length);
    const bestIndexByStatement: Map<number, number> = new Map();
    for (let index: number = 0; index < valid.length; ++index) {
      const u: number = placedToUnique[index]!;
      const reading = readUnique[u];
      if (reading === null || reading === undefined) continue;
      const statement: number | null = pairs[valid[index]!]!.statement;
      if (
        statement === null ||
        uniquePairs[u]!.type === "inside" ||
        !upperOnly.has(statement)
      ) {
        needsJacobian[u] = 1;
        continue;
      }
      const previous = bestIndexByStatement.get(statement);
      const best = previous === undefined ? null : readUnique[placedToUnique[previous]!]!;
      if (!best || nearerGap(reading, best)) {
        bestIndexByStatement.set(statement, index);
      }
    }
    for (const bestIndex of bestIndexByStatement.values())
      needsJacobian[placedToUnique[bestIndex]!] = 1;
  }

  const moved: Map<
    number,
    {
      readonly value: IMovedFrame | null;
      readonly findings: readonly StagedFinding[];
    }
  > = new Map();
  const movedOf = (
    solid: number,
  ): {
    readonly value: IMovedFrame | null;
    readonly findings: readonly StagedFinding[];
  } => {
    const cached = moved.get(solid);
    if (cached !== undefined) return cached;
    const { body, link } = locate(solid);
    const frame: IAutoMovieResolvedFrameFixed = {
      type: "fixed",
      body,
      link,
      site: -1,
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    };
    const ownFindings: StagedFinding[] = [];
    const there: IMovedFrame | null = takeStaged(
      moveFrameColumns(scene, frame, readMoves),
      ownFindings,
    );
    const entry = {
      value: there,
      findings: ownFindings.length === 0 ? EMPTY_FINDINGS : ownFindings,
    };
    moved.set(solid, entry);
    return entry;
  };
  const count: number = scene.width + 1;
  let sharedZeroChange: Float64Array | null = null;
  // A shared witness can serve several ranks. Elide its derivative only
  // when every use lies beyond its own reach, keeping movement findings.
  const active = beyond && new Uint8Array(uniquePairs.length);
  if (active && beyond)
    for (let index = 0; index < valid.length; ++index) {
      const u = placedToUnique[index]!;
      const reading = readUnique[u];
      if (reading && (!reading.exact || !beyond(valid[index]!, reading.distance))) active[u] = 1;
    }
  const uniqueGaps: {
    readonly gap: Omit<ISolidGap, "pair"> | null;
    readonly findings: readonly StagedFinding[];
  }[] = new Array(uniquePairs.length);
  for (let u: number = 0; u < uniquePairs.length; ++u) {
    const reading = readUnique[u];
    if (reading === null || reading === undefined) {
      uniqueGaps[u] = EMPTY_GAP_ENTRY;
      continue;
    }
    const { distance, exact, pointA, pointB, normal } = reading;
    const { a: linkA, b: linkB, gap } = uniquePairs[u]!;
    // Discard proven-far inexact kept bounds before forming frame columns or Jacobians.
    if (near !== null && !exact && reading.near > gap + near) {
      uniqueGaps[u] = EMPTY_GAP_ENTRY;
      continue;
    }
    if (needsJacobian !== null && needsJacobian[u] === 0) {
      sharedZeroChange ??= new Float64Array(count);
      uniqueGaps[u] = {
        gap: { distance, reading, exact, change: sharedZeroChange, drifts: false },
        findings: EMPTY_FINDINGS,
      };
      continue;
    }
    const aEntry = movedOf(linkA);
    const bEntry = aEntry.value === null ? null : movedOf(linkB);
    const pairFindings: readonly StagedFinding[] =
      bEntry === null
        ? aEntry.findings
        : aEntry.findings.length === 0
          ? bEntry.findings
          : bEntry.findings.length === 0
            ? aEntry.findings
            : [...aEntry.findings, ...bEntry.findings];
    if (aEntry.value === null || bEntry === null || bEntry.value === null) {
      uniqueGaps[u] =
        pairFindings.length === 0
          ? EMPTY_GAP_ENTRY
          : { gap: null, findings: pairFindings };
      continue;
    }
    if (active && !active[u]) {
      sharedZeroChange ??= new Float64Array(count);
      uniqueGaps[u] = {
        gap: { distance, reading, exact, change: sharedZeroChange, drifts: false, beyond: true },
        findings: pairFindings,
      };
      continue;
    }
    const change: Float64Array = new Float64Array(count);
    const a: IMovedFrame = aEntry.value;
    const b: IMovedFrame = bEntry.value;
    const relative = relativeColumns(a, b);
    const indices: readonly number[] | null = relative?.indices ?? null;
    projectGap(
      change,
      relative?.b ?? b.columns,
      indices,
      b.at.position,
      pointB,
      normal,
      1,
    );
    projectGap(
      change,
      relative?.a ?? a.columns,
      indices,
      a.at.position,
      pointA,
      normal,
      -1,
    );
    uniqueGaps[u] = {
      gap: {
        distance,
        reading,
        exact,
        change,
        drifts: aEntry.value.drifts && bEntry.value.drifts,
        ...(readMoves !== undefined && indices !== null && { indices }),
      },
      findings: pairFindings,
    };
  }
  const out: ISolidGap[] = [];
  for (let index: number = 0; index < valid.length; ++index) {
    const entry = uniqueGaps[placedToUnique[index]!]!;
    if (entry.findings.length > 0) findings.push(...entry.findings);
    if (entry.gap === null) continue;
    const pair = valid[index]!;
    const request = pairs[pair]!.pair;
    out.push(
      request.type === "inside"
        ? { pair, ...entry.gap, inner: request.a }
        : { pair, ...entry.gap },
    );
  }
  return out;
}

/** Physics reads exactly the two link transforms of each selected pair. */
function samePlaces(before: Float64Array, after: Float64Array, links: Iterable<number>): boolean {
  for (const link of links) {
    const start: number = 7 * link;
    for (let i: number = 0; i < 7; ++i)
      if (!Object.is(before[start + i], after[start + i])) return false;
  }
  return true;
}

const EMPTY_FINDINGS: readonly StagedFinding[] = [];

const EMPTY_GAP_ENTRY: {
  readonly gap: null;
  readonly findings: readonly StagedFinding[];
} = { gap: null, findings: EMPTY_FINDINGS };

/** Rewrite a compacted pair index back to its original valid-pair index. */
function remapPairFinding(
  finding: StagedFinding,
  from: number,
  to: number,
): StagedFinding {
  if (from === to) return finding;
  const segments: (string | number)[] = finding.segments.slice();
  segments[1] = to;
  const reason: string = finding.reason
    .replace(`Pair ${from} `, `Pair ${to} `)
    .replace(`of pair ${from} `, `of pair ${to} `);
  return { ...finding, segments, reason };
}

/**
 * Replay findings from a deduplicated `AutoMoviePhysicsClearanceReading.read`
 * call with the exact indices, multiplicity and declaration order of the
 * uncompacted valid pair list.
 */
function replayClearanceFindings(
  result: ReturnType<typeof AutoMoviePhysicsClearanceReading.read>,
  links: readonly unknown[],
  placesLength: number,
  uniquePairs: readonly AutoMoviePhysicsClearanceReading.IProps["pairs"][number][],
  placedToUnique: Int32Array,
  firstIndexOfUnique: readonly number[],
  findings: StagedFinding[],
): void {
  if (!result.success && result.errors.length > 0) {
    const errorsByUnique: Map<number, StagedFinding[]> = new Map();
    const onceErrorsAtIndex: Map<number, StagedFinding[]> = new Map();
    const trailingErrors: StagedFinding[] = [];
    for (let i: number = 0; i < result.errors.length; ++i) {
      const finding = result.errors[i]!;
      const head = finding.segments[0];
      if (
        head === "near" ||
        (head === "places" &&
        finding.segments.length === 1)
      ) {
        findings.push(finding);
        continue;
      }
      if (head === "pairs" && typeof finding.segments[1] === "number") {
        const u: number = finding.segments[1];
        let list = errorsByUnique.get(u);
        if (list === undefined) {
          list = [];
          errorsByUnique.set(u, list);
        }
        list.push(finding);
        continue;
      }
      if (head === "places" && typeof finding.segments[1] === "number") {
        const link: number = finding.segments[1];
        let triggerIndex: number = -1;
        for (let u: number = 0; u < uniquePairs.length; ++u) {
          const { a, b } = uniquePairs[u]!;
          if (links[a] === undefined || links[b] === undefined) continue;
          if (7 * Math.max(a, b) + 7 > placesLength) continue;
          if (a === link || b === link) {
            triggerIndex = firstIndexOfUnique[u]!;
            break;
          }
        }
        if (triggerIndex >= 0) {
          let list = onceErrorsAtIndex.get(triggerIndex);
          if (list === undefined) {
            list = [];
            onceErrorsAtIndex.set(triggerIndex, list);
          }
          list.push(finding);
          continue;
        }
      }
      trailingErrors.push(finding);
    }
    for (let index: number = 0; index < placedToUnique.length; ++index) {
      const once = onceErrorsAtIndex.get(index);
      if (once !== undefined) findings.push(...once);
      const u: number = placedToUnique[index]!;
      const pairErrors = errorsByUnique.get(u);
      if (pairErrors !== undefined) {
        for (let k: number = 0; k < pairErrors.length; ++k)
          findings.push(remapPairFinding(pairErrors[k]!, u, index));
      }
    }
    if (trailingErrors.length > 0) findings.push(...trailingErrors);
  }
  if (result.warnings !== undefined && result.warnings.length > 0) {
    const warningsByUnique: Map<number, StagedFinding[]> = new Map();
    const otherWarnings: StagedFinding[] = [];
    for (let i: number = 0; i < result.warnings.length; ++i) {
      const finding = result.warnings[i]!;
      if (
        finding.segments[0] === "pairs" &&
        typeof finding.segments[1] === "number"
      ) {
        const u: number = finding.segments[1];
        let list = warningsByUnique.get(u);
        if (list === undefined) {
          list = [];
          warningsByUnique.set(u, list);
        }
        list.push(finding);
      } else {
        otherWarnings.push(finding);
      }
    }
    for (let index: number = 0; index < placedToUnique.length; ++index) {
      const u: number = placedToUnique[index]!;
      const pairWarnings = warningsByUnique.get(u);
      if (pairWarnings !== undefined) {
        for (let k: number = 0; k < pairWarnings.length; ++k)
          findings.push(remapPairFinding(pairWarnings[k]!, u, index));
      }
    }
    if (otherWarnings.length > 0) findings.push(...otherWarnings);
  }
}
