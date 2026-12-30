import type {
  IAutoMovieCompilerModel,
  IAutoMovieCompilerModelProvider,
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieDeclaration,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { installModel } from "../../model-runtime/installModel";
import { ownerPath } from "../../path-tree/ownerPath";
import { encodePlainContent } from "../../plain-content/encodePlainContent";

function address(id: string, scope: readonly IAutoMovieCompilerOwner[]): string {
  return JSON.stringify([id, ...ownerPath(scope)]);
}

function keyOf(value: unknown): string {
  return encodePlainContent(value).bytes.join(",");
}

/**
 * Cache-capable harness with per-query dependency tracking and service counters.
 *
 * Pure queries (`model.form`, `model.draw`, `model.contentProduct`) depend only
 * on their input key, while declaration-reading queries (`model.bind`,
 * `model.product`, `model.publication`) record which declaration revision they
 * observed and reuse cached answers across unchanged reads.
 */
export function createCachedModelHarness(
  onSceneRead?: () => void,
  providers: readonly IAutoMovieCompilerModelProvider[] = [],
): {
  readonly view: IAutoMovieCompilerModel;
  readonly executions: Map<string, number>;
  readonly services: Map<string, number>;
  readonly members: string[];
  set(declaration: IAutoMovieModelDeclaration, scope?: readonly IAutoMovieCompilerOwner[]): void;
  resetCounts(): void;
} {
  const store = new Map<string, { revision: number; value: IAutoMovieModelDeclaration }>();
  const cache = new Map<
    string,
    {
      readonly result: unknown;
      readonly opaque: boolean;
      readonly reads: ReadonlyMap<string, number>;
    }
  >();
  const executions = new Map<string, number>();
  const services = new Map<string, number>();
  const members: string[] = [];
  const activeReads: Map<string, number>[] = [];

  const registry: IAutoMovieCompilerRegistry = {
    register(definition) {
      return (context, key) => {
        const projected: unknown = definition.key
          ? definition.key(key.input)
          : key.input;
        const cacheKey: string = `${definition.name}:${keyOf(projected)}`;
        const entry = cache.get(cacheKey);
        if (entry) {
          let valid: boolean = true;
          for (const [id, rev] of entry.reads) {
            if ((store.get(id)?.revision ?? -1) !== rev) {
              valid = false;
              break;
            }
          }
          if (valid) {
            const parent = activeReads[activeReads.length - 1];
            if (parent) {
              for (const [id, rev] of entry.reads) parent.set(id, rev);
            }
            return (
              entry.opaque ? entry.result : structuredClone(entry.result)
            ) as never;
          }
        }
        executions.set(definition.name, (executions.get(definition.name) ?? 0) + 1);
        const ownReads = new Map<string, number>();
        activeReads.push(ownReads);
        let result: unknown;
        try {
          result = definition.execute(context, key);
        } finally {
          activeReads.pop();
        }
        const parent = activeReads[activeReads.length - 1];
        if (parent) {
          for (const [id, rev] of ownReads) parent.set(id, rev);
        }
        const opaque: boolean = Boolean(definition.opaque);
        cache.set(cacheKey, {
          result: opaque ? result : structuredClone(result),
          opaque,
          reads: ownReads,
        });
        const returned = opaque ? result : structuredClone(result);
        // Observe the detached assembly handed to the publication. Its scene
        // is read when naming the record, independently of the public copy.
        if (onSceneRead && definition.name === "model.assembly" && returned && typeof returned === "object"
          && "value" in returned && returned.value && typeof returned.value === "object" && "scene" in returned.value) {
          const scene = returned.value.scene;
          Object.defineProperty(returned.value, "scene", {
            enumerable: true,
            get() {
              onSceneRead();
              return scene;
            },
          });
        }
        return returned as never;
      };
    },
  };

  const bind = installModel(registry, providers);
  const request: IAutoMovieCompilerRequest = {
    get model(): IAutoMovieCompilerModel { return view; },
    environment: undefined as unknown as IAutoMovieCompilerRequest["environment"],
    motion: undefined as unknown as IAutoMovieCompilerRequest["motion"],
    staging: undefined as unknown as IAutoMovieCompilerRequest["staging"],
    with() {
      return request;
    },
    run(site, operation) {
      const local: IAutoMovieDeclaration | undefined = site.local;
      const context: IAutoMovieCompilerQueryContext = {
        digest(value: unknown): string {
          return keyOf(value);
        },
        size(value: unknown): number {
          return encodePlainContent(value).bytes.length;
        },
        member(type, id, scope = []) {
          if (type !== "model" && type !== "garment" && type !== "supplied-model") return undefined;
          const key = address(id, scope);
          members.push(key);
          let decl: IAutoMovieDeclaration;
          if (local && local.type === type && local.id === id) {
            decl = local;
            activeReads[activeReads.length - 1]?.set(`local:${id}`, -2);
          } else {
            if (type !== "model") return undefined;
            const stored = store.get(key);
            activeReads[activeReads.length - 1]?.set(key, stored?.revision ?? -1);
            if (!stored) return undefined;
            decl = stored.value;
          }
          const record: Record<string, unknown> = decl as unknown as Record<
            string,
            unknown
          >;
          return {
            id: decl.id,
            field(name: string) {
              return Object.hasOwn(record, name)
                ? { value: record[name] }
                : undefined;
            },
            child() {
              return undefined;
            },
          } as unknown as ReturnType<IAutoMovieCompilerQueryContext["member"]>;
        },
        index() {
          return [];
        },
        service(name, fn, input) {
          services.set(name, (services.get(name) ?? 0) + 1);
          return fn(input);
        },
      };
      return operation(context) as never;
    },
  };

  const view: IAutoMovieCompilerModel = bind(request);
  return {
    view,
    executions,
    services,
    members,
    set(declaration: IAutoMovieModelDeclaration, scope: readonly IAutoMovieCompilerOwner[] = []): void {
      const key: string = address(declaration.id, scope);
      const prev: number = store.get(key)?.revision ?? 0;
      store.set(key, { revision: prev + 1, value: declaration });
    },
    resetCounts(): void {
      executions.clear();
      services.clear();
      members.length = 0;
    },
  };
}
