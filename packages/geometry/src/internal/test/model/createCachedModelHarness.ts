import type {
  IAutoMovieCompilerModel,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieDeclaration,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { installModel } from "../../model-runtime/installModel";

/**
 * Cache-capable harness with per-query dependency tracking and service counters.
 *
 * Pure queries (`model.form`, `model.draw`, `model.contentProduct`) depend only
 * on their input key, while declaration-reading queries (`model.bind`,
 * `model.product`, `model.publication`) record which declaration revision they
 * observed and reuse cached answers across unchanged reads.
 */
export function createCachedModelHarness(): {
  readonly view: IAutoMovieCompilerModel;
  readonly executions: Map<string, number>;
  readonly services: Map<string, number>;
  set(declaration: IAutoMovieModelDeclaration): void;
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
  const activeReads: Map<string, number>[] = [];

  const registry: IAutoMovieCompilerRegistry = {
    register(definition) {
      return (context, key) => {
        const projected: unknown = definition.key
          ? definition.key(key.input)
          : key.input;
        const cacheKey: string = `${definition.name}:${JSON.stringify(projected)}`;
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
        return (opaque ? result : structuredClone(result)) as never;
      };
    },
  };

  const bind = installModel(registry, []);
  const request: IAutoMovieCompilerRequest = {
    model: undefined as unknown as IAutoMovieCompilerModel,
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
          return JSON.stringify(value) ?? "";
        },
        size(value: unknown): number {
          return (JSON.stringify(value) ?? "").length;
        },
        member(type, id) {
          if (type !== "model") return undefined;
          let decl: IAutoMovieModelDeclaration | undefined;
          if (local && local.type === "model" && local.id === id) {
            decl = local;
            activeReads[activeReads.length - 1]?.set(`local:${id}`, -2);
          } else {
            const stored = store.get(id);
            if (!stored) return undefined;
            decl = stored.value;
            activeReads[activeReads.length - 1]?.set(id, stored.revision);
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

  return {
    view: bind(request),
    executions,
    services,
    set(declaration: IAutoMovieModelDeclaration): void {
      const prev: number = store.get(declaration.id)?.revision ?? 0;
      store.set(declaration.id, { revision: prev + 1, value: declaration });
    },
    resetCounts(): void {
      executions.clear();
      services.clear();
    },
  };
}
