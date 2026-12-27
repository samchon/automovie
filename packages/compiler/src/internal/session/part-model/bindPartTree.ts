import { AutoMovieGeometryPlainContentOperations as Plain } from "@automovie/geometry";
import type {
  IAutoMovieChoiceCondition,
  IAutoMovieCompilerRegistry,
  IAutoMovieModelBand,
  IAutoMovieModelDraw,
  IAutoMovieModelReader,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartCopy,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { IBoundPartTree } from "./IBoundPartTree";

type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;

/**
 * Bind occurrence paths, deterministic seed streams, draw choices/bands, `when` conditions
 * and value override priority across a part-model tree without mutating caller inputs.
 *
 * Seed priority: `copy.seed ?? use.seed ?? use.draw?.seed ?? refRoot.seed ?? refRoot.draw?.seed ?? enclosingStream`.
 * Value priority (lowest to highest): `refRoot defaults < local draw.fixed < enclosing bindings < use.values < copy.values`.
 * Occurrence streams depend on `(enclosingSeed, family, ...occurrencePath)` keyed by copy key
 * so reordering copies never resamples surviving occurrences.
 */
export function bindPartTree(
  id: string,
  root: IAutoMoviePartUse,
  resolve: (refId: string) => IAutoMoviePartUse | null,
): IBoundPartTree {
  const errors: Finding[] = [];
  const warnings: Finding[] = [];
  const overriddenPaths: Set<string> = new Set();
  const activeRefs: Set<string> = new Set([id]);

  const boundRoot: IAutoMoviePartUse = bindUse(
    root,
    [id],
    ["root"],
    undefined,
    Object.create(null) as Record<string, string>,
    Object.create(null) as Record<string, number>,
    undefined,
  );

  return { root: boundRoot, overriddenPaths, errors, warnings };

  function tell(
    severity: "error" | "warning",
    kind: IAutoMovieModelReader.Finding,
    segments: readonly (string | number)[],
    value: Finding["value"],
    expected: string,
    reason: string,
    fix: string,
  ): void {
    const entry: Finding = {
      domain: "compiler",
      producer: "partModel.bind",
      kind,
      severity,
      path: "",
      segments,
      sources: [],
      iterations: [],
      value,
      expected,
      reason,
      fix,
    };
    if (severity === "error") errors.push(entry);
    else warnings.push(entry);
  }

  function bindUse(
    use: IAutoMoviePartUse,
    occPath: readonly string[],
    segments: readonly (string | number)[],
    enclosingSeed: number | undefined,
    enclosingChoices: Readonly<Record<string, string>>,
    enclosingValues: Readonly<Record<string, number>>,
    copyOverride: IAutoMoviePartCopy | undefined,
  ): IAutoMoviePartUse {
    const refRoot: IAutoMoviePartUse | null =
      use.part.type === "reference" ? resolve(use.part.id) : null;
    const explicitSeed: number | undefined =
      copyOverride?.seed ??
      use.seed ??
      use.draw?.seed ??
      refRoot?.seed ??
      refRoot?.draw?.seed;
    const family: string = use.draw?.family ?? refRoot?.draw?.family ?? "";
    const derivedSeed: number | undefined =
      explicitSeed !== undefined
        ? explicitSeed
        : enclosingSeed !== undefined
          ? deriveStreamSeed(enclosingSeed, family, occPath)
          : undefined;

    if (explicitSeed !== undefined && !Number.isSafeInteger(explicitSeed)) {
      tell(
        "error",
        "range",
        [...segments, "seed"],
        explicitSeed,
        "A safe integer seed",
        `Seed ${explicitSeed} is not a safe integer.`,
        "Supply a safe integer seed or omit it to inherit the enclosing stream.",
      );
    }

    const hasDirectOverride: boolean =
      hasKeys(use.values) ||
      hasKeys(use.bindings) ||
      use.seed !== undefined ||
      use.draw !== undefined ||
      hasKeys(copyOverride?.values) ||
      copyOverride?.seed !== undefined;
    const inheritsSeedForDraw: boolean =
      use.part.type === "reference" &&
      enclosingSeed !== undefined &&
      refRoot !== null &&
      refRoot.seed === undefined &&
      refRoot.draw?.seed === undefined &&
      subtreeUsesDraw(refRoot, resolve, new Set(activeRefs));
    const refOverridden: boolean =
      use.part.type === "reference" &&
      (hasDirectOverride || inheritsSeedForDraw);

    if (refOverridden) overriddenPaths.add(JSON.stringify(occPath));

    const effectiveDraw: IAutoMovieModelDraw | undefined =
      use.draw ?? (refOverridden ? refRoot?.draw : undefined);

    // Collect already-specified keys in increasing priority:
    // refRoot defaults < local draw.fixed < enclosing bindings/values < use.values < copy.values.
    const fixedFromDefaultsAndDraw: Record<string, number> = Object.create(
      null,
    ) as Record<string, number>;
    const knownValues: Record<string, number> = Object.create(
      null,
    ) as Record<string, number>;

    if (refOverridden && refRoot !== null) {
      if (refRoot.draw?.fixed) {
        for (const [k, v] of Object.entries(refRoot.draw.fixed)) {
          if (v !== undefined) {
            fixedFromDefaultsAndDraw[k] = v;
            knownValues[k] = v;
          }
        }
      }
      if (refRoot.values) {
        for (const [k, v] of Object.entries(refRoot.values)) {
          fixedFromDefaultsAndDraw[k] = v;
          knownValues[k] = v;
        }
      }
    }

    if (use.draw?.fixed) {
      for (const [k, v] of Object.entries(use.draw.fixed)) {
        if (v !== undefined) {
          fixedFromDefaultsAndDraw[k] = v;
          knownValues[k] = v;
        }
      }
    }

    if (use.part.type !== "reference") {
      for (const key of Object.keys(enclosingValues))
        knownValues[key] = enclosingValues[key]!;
    }

    const boundKeys: ReadonlySet<string> = new Set(
      use.bindings ? Object.keys(use.bindings) : [],
    );

    if (use.values) {
      for (const [k, v] of Object.entries(use.values)) knownValues[k] = v;
    }
    if (copyOverride?.values) {
      for (const [k, v] of Object.entries(copyOverride.values))
        knownValues[k] = v;
    }

    const localChoices: Record<string, string> = Object.create(
      null,
    ) as Record<string, string>;
    if (use.part.type !== "reference") {
      for (const key of Object.keys(enclosingChoices))
        localChoices[key] = enclosingChoices[key]!;
    }

    const sampled: Record<string, number> = Object.create(
      null,
    ) as Record<string, number>;
    if (effectiveDraw !== undefined) {
      resolveDraw(
        effectiveDraw,
        occPath,
        [...segments, "draw"],
        derivedSeed,
        knownValues,
        boundKeys,
        sampled,
        localChoices,
      );
      for (const key of Object.keys(sampled)) {
        fixedFromDefaultsAndDraw[key] = sampled[key]!;
        knownValues[key] = sampled[key]!;
      }
    }

    const boundDraw: IAutoMovieModelDraw | undefined =
      effectiveDraw !== undefined || hasKeys(fixedFromDefaultsAndDraw)
        ? {
            family: effectiveDraw?.family ?? "",
            units: effectiveDraw?.units ?? {},
            ...(effectiveDraw?.seed !== undefined ? { seed: effectiveDraw.seed } : {}),
            ...(effectiveDraw?.unseeded !== undefined
              ? { unseeded: effectiveDraw.unseeded }
              : {}),
            ...(effectiveDraw?.bands !== undefined ? { bands: effectiveDraw.bands } : {}),
            ...(effectiveDraw?.choices !== undefined
              ? { choices: effectiveDraw.choices }
              : {}),
            fixed: fixedFromDefaultsAndDraw,
          }
        : undefined;

    const part: IAutoMoviePartUse["part"] = use.part;
    if (part.type === "reference") {
      const refId: string = part.id;
      if (refId === "") {
        tell(
          "error",
          "range",
          [...segments, "part", "id"],
          refId,
          "A non-empty part-model identifier",
          "Referenced part-model id cannot be empty.",
          "Specify a registered part-model id.",
        );
        return use;
      }
      if (activeRefs.has(refId)) {
        // Let Geometry report the canonical cycle finding once; avoid infinite recursion here.
        return use;
      }
      if (refRoot !== null && refOverridden) {
        if (copyOverride !== undefined) {
          // For repeated copies with per-copy overrides, preserve the reference so
          // assemblePartModel resolves each copy with its own copy values and seed samples.
          const copyValues: Record<string, number> = Object.create(
            null,
          ) as Record<string, number>;
          for (const key of Object.keys(fixedFromDefaultsAndDraw)) {
            if (!boundKeys.has(key))
              copyValues[key] = fixedFromDefaultsAndDraw[key]!;
          }
          if (use.values) {
            for (const [k, v] of Object.entries(use.values)) copyValues[k] = v;
          }
          if (copyOverride.values) {
            for (const [k, v] of Object.entries(copyOverride.values))
              copyValues[k] = v;
          }
          return hasKeys(copyValues) ? { ...use, values: copyValues } : use;
        }
        activeRefs.add(refId);
        try {
          const boundTarget: IAutoMoviePartUse = bindUse(
            refRoot,
            occPath,
            [...segments, "part"],
            derivedSeed,
            localChoices,
            knownValues,
            undefined,
          );
          const mergedDraw: IAutoMovieModelDraw | undefined =
            boundDraw !== undefined || boundTarget.draw !== undefined
              ? {
                  family: boundDraw?.family ?? boundTarget.draw?.family ?? "",
                  units: {
                    ...(boundTarget.draw?.units ?? {}),
                    ...(boundDraw?.units ?? {}),
                  },
                  fixed: {
                    ...(boundTarget.draw?.fixed ?? {}),
                    ...(boundDraw?.fixed ?? {}),
                  },
                }
              : undefined;
          return {
            ...use,
            part: boundTarget.part,
            ...(mergedDraw !== undefined ? { draw: mergedDraw } : {}),
            ...(use.detail === undefined && boundTarget.detail !== undefined
              ? { detail: boundTarget.detail }
              : {}),
          };
        } finally {
          activeRefs.delete(refId);
        }
      }
      return use;
    }

    if (part.type !== "assembly") {
      if (copyOverride !== undefined) {
        const copyValues: Record<string, number> = Object.create(
          null,
        ) as Record<string, number>;
        for (const key of Object.keys(sampled)) {
          if (!boundKeys.has(key)) copyValues[key] = sampled[key]!;
        }
        if (use.values) {
          for (const [k, v] of Object.entries(use.values)) copyValues[k] = v;
        }
        if (copyOverride.values) {
          for (const [k, v] of Object.entries(copyOverride.values))
            copyValues[k] = v;
        }
        return {
          ...use,
          ...(boundDraw !== undefined ? { draw: boundDraw } : {}),
          ...(hasKeys(copyValues) ? { values: copyValues } : {}),
        };
      }
      return boundDraw !== undefined ? { ...use, draw: boundDraw } : use;
    }

    const boundAssembly: IAutoMoviePartAssembly = bindAssembly(
      part,
      occPath,
      [...segments, "part"],
      derivedSeed,
      localChoices,
      knownValues,
    );
    if (copyOverride !== undefined) {
      const copyValues: Record<string, number> = Object.create(
        null,
      ) as Record<string, number>;
      for (const key of Object.keys(sampled)) {
        if (!boundKeys.has(key)) copyValues[key] = sampled[key]!;
      }
      if (use.values) {
        for (const [k, v] of Object.entries(use.values)) copyValues[k] = v;
      }
      if (copyOverride.values) {
        for (const [k, v] of Object.entries(copyOverride.values))
          copyValues[k] = v;
      }
      return {
        ...use,
        part: boundAssembly,
        ...(boundDraw !== undefined ? { draw: boundDraw } : {}),
        ...(hasKeys(copyValues) ? { values: copyValues } : {}),
      };
    }
    return {
      ...use,
      part: boundAssembly,
      ...(boundDraw !== undefined ? { draw: boundDraw } : {}),
    };
  }

  function bindAssembly(
    assembly: IAutoMoviePartAssembly,
    occPath: readonly string[],
    segments: readonly (string | number)[],
    enclosingSeed: number | undefined,
    enclosingChoices: Readonly<Record<string, string>>,
    enclosingValues: Readonly<Record<string, number>>,
  ): IAutoMoviePartAssembly {
    const joinRefs: readonly IAutoMoviePartRef[] = Object.values(
      assembly.joins,
    ).flatMap((join): readonly IAutoMoviePartRef[] => [join.from, join.to]);

    const boundUses: Record<string, IAutoMoviePartUse> = Object.create(
      null,
    ) as Record<string, IAutoMoviePartUse>;
    for (const childName of Object.keys(assembly.uses)) {
      const childUse: IAutoMoviePartUse = assembly.uses[childName]!;
      const childSegments: readonly (string | number)[] = [
        ...segments,
        "uses",
        childName,
      ];
      if (!matchesWhen(childUse.when, enclosingChoices)) continue;

      if (childUse.copies !== undefined) {
        const seenKeys: Map<string, number> = new Map();
        const boundCopies: IAutoMoviePartCopy[] = [];
        for (let i: number = 0; i < childUse.copies.length; ++i) {
          const copy: IAutoMoviePartCopy = childUse.copies[i]!;
          if (copy.key === "") {
            tell(
              "error",
              "range",
              [...childSegments, "copies", i, "key"],
              copy.key,
              "A non-empty copy key",
              `Copy at index ${i} under "${childName}" has an empty key.`,
              "Give each repeated copy a unique non-empty key.",
            );
            continue;
          }
          const firstIndex: number | undefined = seenKeys.get(copy.key);
          if (firstIndex !== undefined) {
            tell(
              "error",
              "duplicate",
              [...childSegments, "copies", i, "key"],
              copy.key,
              "Unique copy keys within one repeated use",
              `Duplicate copy key "${copy.key}" at index ${i} (first declared at index ${firstIndex}).`,
              "Rename one of the duplicate copy keys.",
            );
            continue;
          }
          seenKeys.set(copy.key, i);
          const isJoinedCopy: boolean = joinRefs.some(
            (ref) =>
              ref.use === childName &&
              (ref.key === undefined || ref.key === copy.key),
          );
          if (copy.frame !== undefined && isJoinedCopy) {
            tell(
              "error",
              "conflict",
              [...childSegments, "copies", i, "frame"],
              copy.key,
              "Either a copy frame or a structural join, not both",
              `Copy "${copy.key}" of "${childName}" specifies both a copy frame and a structural join.`,
              "Remove the copy frame or disconnect the structural join for this occurrence.",
            );
          }
          // Match assemblePartModel's exact occurrence path format so overriddenPaths aligns.
          const copyOccPath: readonly string[] = [
            ...occPath,
            `${childName}[${copy.key}]`,
          ];
          const boundSingle: IAutoMoviePartUse = bindUse(
            { ...childUse, copies: undefined },
            copyOccPath,
            [...childSegments, "copies", i],
            enclosingSeed,
            enclosingChoices,
            enclosingValues,
            copy,
          );
          boundCopies.push({
            ...copy,
            ...(boundSingle.values !== undefined
              ? { values: boundSingle.values }
              : {}),
          });
        }
        boundUses[childName] = { ...childUse, copies: boundCopies };
      } else {
        const childOccPath: readonly string[] = [...occPath, childName];
        boundUses[childName] = bindUse(
          childUse,
          childOccPath,
          childSegments,
          enclosingSeed,
          enclosingChoices,
          enclosingValues,
          undefined,
        );
      }
    }

    return { ...assembly, uses: boundUses };
  }

  function resolveDraw(
    draw: IAutoMovieModelDraw,
    occPath: readonly string[],
    segments: readonly (string | number)[],
    seed: number | undefined,
    knownValues: Readonly<Record<string, number>>,
    boundKeys: ReadonlySet<string>,
    sampled: Record<string, number>,
    choices: Record<string, string>,
  ): void {
    const midpointPolicy: boolean = draw.unseeded === "midpoint";
    if (draw.choices) {
      const axes: string[] = Object.keys(draw.choices).sort(compareCodeUnits);
      for (const axis of axes) {
        const choice = draw.choices[axis];
        if (!choice) continue;
        const options: string[] = Object.keys(choice.options).sort(
          compareCodeUnits,
        );
        if (options.length === 0) continue;
        let selected: string;
        if (seed !== undefined) {
          const index: number = seededIndex(
            seed,
            draw.family,
            occPath,
            `choice:${axis}`,
            options.length,
          );
          selected = options[index]!;
        } else {
          selected = options[0]!;
          if (!midpointPolicy) {
            tell(
              "warning",
              "missing",
              [...segments, "choices", axis],
              axis,
              "An explicit or inherited seed, or unseeded: 'midpoint'",
              `Choice axis "${axis}" in family "${draw.family}" has no seed; selected first eligible option "${selected}".`,
              "Provide a seed on the copy, use, or draw, or set unseeded: 'midpoint'.",
            );
          }
        }
        choices[axis] = selected;
        const option = choice.options[selected];
        if (option?.fixed) {
          for (const [k, v] of Object.entries(option.fixed)) {
            if (
              v !== undefined &&
              !Object.hasOwn(knownValues, k) &&
              !boundKeys.has(k) &&
              !Object.hasOwn(sampled, k)
            )
              sampled[k] = v;
          }
        }
      }
    }

    if (draw.bands) {
      const dims: string[] = Object.keys(draw.bands).sort(compareCodeUnits);
      for (const dim of dims) {
        if (
          Object.hasOwn(knownValues, dim) ||
          boundKeys.has(dim) ||
          Object.hasOwn(sampled, dim)
        )
          continue;
        const spec = draw.bands[dim];
        if (!spec) continue;
        if (isValueSpec(spec)) {
          sampled[dim] = spec.value;
        } else if (isBandSpec(spec)) {
          const min: number = spec.minimum;
          const max: number = spec.maximum;
          if (max >= min && Math.abs(min) !== Infinity && Math.abs(max) !== Infinity) {
            // Admissible band interval.
          } else {
            tell(
              "error",
              "range",
              [...segments, "bands", dim],
              max,
              `Band maximum at least minimum (${min})`,
              `Dimension "${dim}" has inverted band [${min}, ${max}].`,
              "Ensure band.max >= band.min.",
            );
            continue;
          }
          if (seed !== undefined) {
            const u: number = seededUnit(
              seed,
              draw.family,
              occPath,
              `dim:${dim}`,
            );
            const raw: number = min + (max - min) * u;
            sampled[dim] = spec.whole ? Math.round(raw) : raw;
          } else {
            const mid: number = spec.whole
              ? Math.ceil((min + max) / 2)
              : (min + max) / 2;
            sampled[dim] = mid;
            if (!midpointPolicy) {
              tell(
                "warning",
                "missing",
                [...segments, "bands", dim],
                dim,
                "An explicit or inherited seed, or unseeded: 'midpoint'",
                `Dimension "${dim}" in family "${draw.family}" has no seed; using midpoint ${mid}.`,
                "Provide a seed on the copy, use, or draw, or set unseeded: 'midpoint'.",
              );
            }
          }
        }
      }
    }
  }
}

function hasKeys(record: Readonly<Record<string, unknown>> | undefined): boolean {
  return record !== undefined && Object.keys(record).length > 0;
}

function subtreeUsesDraw(
  use: IAutoMoviePartUse,
  resolve: (refId: string) => IAutoMoviePartUse | null,
  visited: Set<string>,
): boolean {
  if (use.draw !== undefined && (use.draw.bands !== undefined || use.draw.choices !== undefined))
    return true;
  if (use.seed !== undefined || use.draw?.seed !== undefined) return false;
  const part: IAutoMoviePartUse["part"] = use.part;
  if (part.type === "reference") {
    if (visited.has(part.id)) return false;
    visited.add(part.id);
    const target: IAutoMoviePartUse | null = resolve(part.id);
    return target !== null && subtreeUsesDraw(target, resolve, visited);
  }
  if (part.type !== "assembly") return false;
  for (const child of Object.values(part.uses)) {
    if (subtreeUsesDraw(child, resolve, visited)) return true;
  }
  return false;
}

function matchesWhen(
  when: IAutoMoviePartUse["when"],
  choices: Readonly<Record<string, string>>,
): boolean {
  if (when === undefined) return true;
  const list: readonly IAutoMovieChoiceCondition[] = Array.isArray(when)
    ? when
    : [when];
  if (list.length === 0) return true;
  for (const condition of list) {
    const actual: string | undefined = choices[condition.axis];
    if (actual === undefined) continue;
    if (Array.isArray(condition.option)) {
      if (!condition.option.includes(actual)) return false;
    } else if (condition.option !== actual) {
      return false;
    }
  }
  return true;
}

function isValueSpec(spec: unknown): spec is IAutoMovieModelValue {
  return (
    spec !== null &&
    typeof spec === "object" &&
    "value" in spec &&
    typeof (spec as { readonly value: unknown }).value === "number"
  );
}

function isBandSpec(spec: unknown): spec is IAutoMovieModelBand {
  return (
    spec !== null &&
    typeof spec === "object" &&
    "minimum" in spec &&
    "maximum" in spec &&
    typeof (spec as { readonly minimum: unknown }).minimum === "number" &&
    typeof (spec as { readonly maximum: unknown }).maximum === "number"
  );
}

function digestHex(value: unknown): string {
  const digest: string = Plain.digestPlainContent(value);
  const colon: number = digest.indexOf(":");
  return colon >= 0 ? digest.slice(colon + 1) : digest;
}

function deriveStreamSeed(
  enclosingSeed: number,
  family: string,
  occPath: readonly string[],
): number {
  const hex: string = digestHex([
    "part-model-seed",
    enclosingSeed,
    family,
    occPath,
  ]);
  return parseInt(hex.slice(0, 12), 16);
}

function seededUnit(
  seed: number,
  family: string,
  occPath: readonly string[],
  slot: string,
): number {
  const hex: string = digestHex([
    "part-model-sample",
    seed,
    family,
    occPath,
    slot,
  ]);
  return parseInt(hex.slice(0, 12), 16) / 0x1_0000_0000_0000;
}

function seededIndex(
  seed: number,
  family: string,
  occPath: readonly string[],
  slot: string,
  length: number,
): number {
  const hex: string = digestHex([
    "part-model-choice",
    seed,
    family,
    occPath,
    slot,
  ]);
  return parseInt(hex.slice(0, 8), 16) % length;
}

function compareCodeUnits(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
