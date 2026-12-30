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
    const read = () => resolveStep(targetScene, stage);
    const step = cache?.capture ? cache.capture(read) : read();
    cache?.sceneSteps.set(key, step);
    return step;
  }

  function resolveStep(
    targetScene: IAutoMovieCompilerSelection<"scene">,
    stage: IAutoMovieCompilerQueryContext.IMember<IAutoMovieScene>,
  ): IBindCache.ISceneStep {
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

  // Walk to the first shared prefix or terminal. A cycle ends at a different
  // edge for each starting scene, so only its individual steps are reusable.
  const pending: Omit<IBinding.IEarlierNode, "earlier">[] = [];
  const visiting = new Set<string>();
  let key = rootKey;
  let target = scene;
  let stage = current;
  let staging = rootStaging;
  let earlier: IBinding.IEarlierNode | null = null;
  let fault: IBindCache.IMissingTail | null = null;
  let cycle: IMissing | undefined;
  for (;;) {
    const cached = cache?.acyclicChains.get(key);
    if (cached) {
      earlier = cached.node;
      fault = cached.fault;
      break;
    }
    visiting.add(key);
    const step = readStep(key, target, stage);
    const node = { key, scene: target, staging };
    if (step.kind !== "link" || visiting.has(step.key)) {
      pending.push(node);
      if (step.kind === "missing")
        fault = {
          target: step.target,
          ...(step.extraSegment && { extraSegment: step.extraSegment }),
          hops: 0,
        };
      else if (step.kind === "link")
        cycle = {
          domain: "compiler", producer: "film.bind", kind: "edit", severity: "error",
          segments: missingSegments(pending.length), path: "", value: step.scene.id,
          sources: [], iterations: [], expected: "A scene that does not go on from this one",
          reason: "The scenes go on from one another in a ring." + instead,
          fix: "Leave `continues` out of the scene that comes first.",
        };
      break;
    }
    pending.push({ ...node, at: step.at });
    key = step.key;
    target = step.scene;
    stage = step.member;
    staging = step.staging;
  }
  while (pending.length) {
    const next = pending.pop()!;
    earlier = { ...next, earlier };
    if (fault) fault = { ...fault, hops: fault.hops + 1 };
    if (!cycle) cache?.acyclicChains.set(next.key, { node: earlier, fault });
  }
  const error = fault
    ? missing(fault.target, missingSegments(fault.hops, fault.extraSegment), instead)
    : cycle;
  return wrapResult(earlier!, error ? [error] : []);
}

type IMissing = IAutoMovieCompilerRegistry.IRelative<"edit">;
