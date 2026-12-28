import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerSelection,
  IAutoMovieScene,
} from "@automovie/interface";

import type { IBindCache } from "./IBindCache";
import type { IBinding } from "./IBinding";
import { eachOwner } from "./eachOwner";
import { findScope } from "./findScope";

/**
 * Read which scenes went before a scene, the nearest one first.
 *
 * A scene that does not exist, or that would go on from itself, ends the row. The
 * scene before it then begins as it is declared, and that is told.
 *
 * When a request-scoped {@link IBindCache} is supplied, each scene reads its
 * `continues` field at most once and acyclic continuation prefixes share a
 * singly-linked {@link IBinding.IEarlierNode} chain without materializing
 * quadratic predecessor arrays.
 *
 * @param missing Tells that a declaration does not exist in its scope.
 */
export function projectEarlier(
  context: IAutoMovieCompilerQueryContext,
  scene: IAutoMovieCompilerSelection<"scene">,
  current: IAutoMovieCompilerQueryContext.IMember<IAutoMovieScene>,
  missing: (
    target: IAutoMovieCompilerSelection<"scene" | "staging">,
    segments: readonly string[],
    instead: string,
  ) => IMissing,
  stagingSelection?: IAutoMovieCompilerSelection<"staging">,
  cache?: IBindCache,
): {
  readonly chain: IBinding.IEarlierNode;
  readonly before: IBinding["before"];
  readonly errors: readonly IMissing[];
} {
  const instead: string = " The scene that goes on from it begins as it is declared.";
  const rootKey: string = JSON.stringify(eachOwner(scene));
  const rootStaging: IAutoMovieCompilerSelection<"staging"> =
    stagingSelection ??
    findScope(context, "staging", current.field("staging")!.value, eachOwner(scene));

  function readStep(
    key: string,
    targetScene: IAutoMovieCompilerSelection<"scene">,
    stage: IAutoMovieCompilerQueryContext.IMember<IAutoMovieScene>,
  ): IBindCache.ISceneStep {
    const cached: IBindCache.ISceneStep | undefined = cache?.sceneSteps.get(key);
    if (cached !== undefined) return cached;
    const continues:
      | IAutoMovieCompilerQueryContext.IData<IAutoMovieScene["continues"]>
      | undefined = stage.field("continues")?.value;
    let step: IBindCache.ISceneStep;
    if (!continues) {
      step = { kind: "none" };
    } else {
      const earlier: IAutoMovieCompilerSelection<"scene"> = findScope(
        context,
        "scene",
        continues.scene,
        eachOwner(targetScene),
      );
      const earlierKey: string = JSON.stringify(eachOwner(earlier));
      const member: IAutoMovieCompilerQueryContext.IMember<IAutoMovieScene> | undefined =
        context.member("scene", earlier.id, earlier.scope);
      if (!member) {
        step = { kind: "missing", target: earlier };
      } else {
        const staging: IAutoMovieCompilerSelection<"staging"> = findScope(
          context,
          "staging",
          member.field("staging")!.value,
          eachOwner(earlier),
        );
        if (!context.member("staging", staging.id, staging.scope)) {
          step = { kind: "missing", target: staging, extraSegment: "staging" };
        } else {
          step = {
            kind: "link",
            key: earlierKey,
            scene: earlier,
            member,
            staging,
            at: continues.at,
          };
        }
      }
    }
    cache?.sceneSteps.set(key, step);
    return step;
  }

  function missingSegments(
    hops: number,
    extraSegment?: "staging",
  ): string[] {
    const segments: string[] = ["scene"];
    for (let h: number = 0; h < hops; ++h) segments.push("continues", "scene");
    if (extraSegment !== undefined) segments.push(extraSegment);
    return segments;
  }

  function wrapResult(
    chain: IBinding.IEarlierNode,
    errors: readonly IMissing[],
  ): {
    readonly chain: IBinding.IEarlierNode;
    readonly before: IBinding["before"];
    readonly errors: readonly IMissing[];
  } {
    let materialized: readonly IBinding.IEarlier[] | undefined;
    return {
      chain,
      get before(): IBinding["before"] {
        if (materialized === undefined) {
          const rows: IBinding.IEarlier[] = [];
          for (
            let cursor: IBinding.IEarlierNode = chain;
            cursor.earlier !== null;
            cursor = cursor.earlier
          ) {
            rows.push({
              scene: cursor.earlier.scene,
              staging: cursor.earlier.staging,
              at: cursor.at!,
            });
          }
          materialized = rows;
        }
        return materialized;
      },
      errors,
    };
  }

  // Fast acyclic resolution using memoized scene steps and linked chains.
  const visiting: Set<string> = new Set();
  function resolveAcyclic(
    key: string,
    targetScene: IAutoMovieCompilerSelection<"scene">,
    stage: IAutoMovieCompilerQueryContext.IMember<IAutoMovieScene>,
    targetStaging: IAutoMovieCompilerSelection<"staging">,
  ): IBindCache.IAcyclicChain | null {
    const cached: IBindCache.IAcyclicChain | undefined =
      cache?.acyclicChains.get(key);
    if (cached !== undefined) return cached;
    if (visiting.has(key)) return null;
    visiting.add(key);
    const step: IBindCache.ISceneStep = readStep(key, targetScene, stage);
    let resolved: IBindCache.IAcyclicChain | null;
    if (step.kind === "none") {
      resolved = {
        node: {
          key,
          scene: targetScene,
          staging: targetStaging,
          earlier: null,
        },
        fault: null,
      };
    } else if (step.kind === "missing") {
      resolved = {
        node: {
          key,
          scene: targetScene,
          staging: targetStaging,
          earlier: null,
        },
        fault: {
          target: step.target,
          ...(step.extraSegment === undefined
            ? {}
            : { extraSegment: step.extraSegment }),
          hops: 1,
        },
      };
    } else if (visiting.has(step.key)) {
      resolved = null;
    } else {
      const parent: IBindCache.IAcyclicChain | null = resolveAcyclic(
        step.key,
        step.scene,
        step.member,
        step.staging,
      );
      if (parent === null) {
        resolved = null;
      } else {
        resolved = {
          node: {
            key,
            scene: targetScene,
            staging: targetStaging,
            at: step.at,
            earlier: parent.node,
          },
          fault:
            parent.fault === null
              ? null
              : {
                  ...parent.fault,
                  hops: parent.fault.hops + 1,
                },
        };
      }
    }
    visiting.delete(key);
    if (resolved !== null) cache?.acyclicChains.set(key, resolved);
    return resolved;
  }

  const acyclic: IBindCache.IAcyclicChain | null = resolveAcyclic(
    rootKey,
    scene,
    current,
    rootStaging,
  );
  if (acyclic !== null) {
    const errors: readonly IMissing[] =
      acyclic.fault === null
        ? []
        : [
            missing(
              acyclic.fault.target,
              missingSegments(acyclic.fault.hops, acyclic.fault.extraSegment),
              instead,
            ),
          ];
    return wrapResult(acyclic.node, errors);
  }

  // Exact cycle-aware fallback reusing the already-cached single steps (zero extra continues reads).
  const passed: Set<string> = new Set([rootKey]);
  const segments: string[] = ["scene"];
  const links: {
    readonly key: string;
    readonly scene: IAutoMovieCompilerSelection<"scene">;
    readonly staging: IAutoMovieCompilerSelection<"staging">;
    readonly at: IBinding.IEarlier["at"];
  }[] = [];
  let cursorKey: string = rootKey;
  let cursorScene: IAutoMovieCompilerSelection<"scene"> = scene;
  let cursorStage: IAutoMovieCompilerQueryContext.IMember<IAutoMovieScene> = current;
  let error: IMissing | undefined;
  for (;;) {
    const step: IBindCache.ISceneStep = readStep(
      cursorKey,
      cursorScene,
      cursorStage,
    );
    if (step.kind === "none") break;
    segments.push("continues", "scene");
    if (step.kind === "missing") {
      error = missing(
        step.target,
        step.extraSegment === undefined
          ? segments
          : [...segments, step.extraSegment],
        instead,
      );
      break;
    }
    if (passed.has(step.key)) {
      error = {
        domain: "compiler",
        producer: "film.bind",
        kind: "edit",
        severity: "error",
        segments,
        path: "",
        value: step.scene.id,
        sources: [],
        iterations: [],
        expected: "A scene that does not go on from this one",
        reason: "The scenes go on from one another in a ring." + instead,
        fix: "Leave `continues` out of the scene that comes first.",
      };
      break;
    }
    passed.add(step.key);
    links.push({
      key: step.key,
      scene: step.scene,
      staging: step.staging,
      at: step.at,
    });
    cursorKey = step.key;
    cursorScene = step.scene;
    cursorStage = step.member;
  }
  let tail: IBinding.IEarlierNode | null = null;
  for (let i: number = links.length - 1; i >= 0; --i) {
    const item = links[i]!;
    const nextAt = i + 1 < links.length ? links[i + 1]!.at : undefined;
    tail = {
      key: item.key,
      scene: item.scene,
      staging: item.staging,
      ...(nextAt === undefined ? {} : { at: nextAt }),
      earlier: tail,
    };
  }
  const chain: IBinding.IEarlierNode = {
    key: rootKey,
    scene,
    staging: rootStaging,
    ...(links.length === 0 ? {} : { at: links[0]!.at }),
    earlier: tail,
  };
  return wrapResult(chain, error === undefined ? [] : [error]);
}

type IMissing = IAutoMovieCompilerRegistry.IRelative<"edit">;
