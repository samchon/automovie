import {
  AutoMovieGeometryModel,
  type IAutoMovieGeometryPartCompiled,
  type IAutoMovieGeometryPartSpaceCompiled,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieModel,
  IAutoMovieModelReader,
  IAutoMoviePartUse,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IBoundPartSpace } from "./IBoundPartSpace";
import type { IBoundPartTree } from "./IBoundPartTree";
import type { IPartModelKey } from "./IPartModelKey";
import type { IPartModelQueries } from "./IPartModelQueries";
import type { IPartSpaceKey } from "./IPartSpaceKey";
import { bindPartSpace } from "./bindPartSpace";
import { bindPartTree } from "./bindPartTree";
import { toRelativePartFinding } from "./toRelativePartFinding";

/**
 * Register the queries of part models and of the spaces that place them, once for a session.
 *
 * A model that others refer to is compiled once, however often it stands, unless an occurrence
 * has values, a seed, bindings or a draw of its own.
 */
export function registerPartModelQueries(
  registry: IAutoMovieCompilerRegistry,
): IPartModelQueries {
  type Finding = IAutoMovieModelReader.Finding;
  type Relative = IAutoMovieCompilerRegistry.IRelative<Finding>;

  const compileQuery = registry.register<
    IPartModelKey,
    IAutoMovieGeometryPartCompiled,
    Finding,
    IAutoMovieGeometryPartCompiled | null
  >({
    name: "partModel.compile",
    identity: ({ id, scope }) => JSON.stringify([id, scope ?? []]),
    execute(context, { input }) {
      const member = context.member("part-model", input.id, input.scope);
      if (member === undefined) {
        const available: readonly string[] = context
          .index("part-model", input.scope)
          .map((item) => item.id);
        return {
          success: false,
          value: null,
          errors: [
            {
              domain: "compiler",
              producer: "partModel.compile",
              kind: "reference",
              severity: "error",
              path: "",
              segments: [],
              sources: [],
              iterations: [],
              value: input.id,
              expected: "A registered part-model declaration",
              reason: `No part-model "${input.id}" is declared in this session.`,
              fix: "Register the part-model via compiler.parts.replace or compiler.add.",
              feasible: { kind: "alternatives", values: available },
            },
          ],
        };
      }

      const rootField = member.field("root");
      if (rootField === undefined) {
        return {
          success: false,
          value: null,
          errors: [
            {
              domain: "compiler",
              producer: "partModel.compile",
              kind: "missing",
              severity: "error",
              path: "",
              segments: ["root"],
              sources: [],
              iterations: [],
              value: null,
              expected: "A root part use",
              reason: `Part-model "${input.id}" has no root occurrence.`,
              fix: "Provide a root IAutoMoviePartUse on the part-model.",
            },
          ],
        };
      }

      const { resolve, resolveCompiled, told } = openModels(
        context,
        input.scope,
        [input.id],
        (occurrence) => bound.overriddenPaths.has(JSON.stringify(occurrence)),
      );
      const bound: IBoundPartTree = bindPartTree(
        input.id,
        // The store hands out a view that nobody may write, and binding only reads it.
        rootField.value as IAutoMoviePartUse,
        resolve,
      );
      return joined(
        AutoMovieGeometryModel.assemblePart({
          id: input.id,
          root: bound.root,
          resolve,
          resolveCompiled,
        }),
        [bound, told],
      );
    },
  });

  const spaceQuery = registry.register<
    IPartSpaceKey,
    IAutoMovieGeometryPartSpaceCompiled,
    Finding,
    IAutoMovieGeometryPartSpaceCompiled | null
  >({
    name: "partModel.space",
    execute(context, { input: { space, replaced } }) {
      const { resolve, resolveCompiled, told } = openModels(
        context,
        undefined,
        [],
        (occurrence) => bound.isOverridden(occurrence),
      );
      const bound: IBoundPartSpace = bindPartSpace(space, resolve);
      return joined(
        AutoMovieGeometryModel.resolvePartSpace({
          space: bound.space,
          resolve,
          resolveCompiled,
          replacedPaths: replaced,
        }),
        [bound, told],
      );
    },
  });

  /**
   * Read the models that a tree or a space refers to: as they are declared, or compiled where an
   * occurrence adds nothing of its own. What is wrong with a compiled one is told once.
   */
  function openModels(
    context: IAutoMovieCompilerQueryContext,
    scope: IPartModelKey["scope"],
    active: readonly string[],
    isOverridden: (occurrence: readonly string[]) => boolean,
  ): {
    readonly resolve: (id: string) => IAutoMoviePartUse | null;
    readonly resolveCompiled: (
      id: string,
      occurrence: readonly string[],
    ) => IAutoMovieGeometryPartCompiled | null;
    readonly told: ITold;
  } {
    const errors: Relative[] = [];
    const warnings: Relative[] = [];
    const known: Set<string> = new Set();
    return {
      told: { errors, warnings },
      resolve: (id) =>
        (context.member("part-model", id, scope)?.field("root")?.value ??
          null) as IAutoMoviePartUse | null,
      resolveCompiled: (id, occurrence) => {
        if (active.includes(id) || isOverridden(occurrence)) return null;
        if (context.member("part-model", id, scope) === undefined) return null;
        const made = compileQuery(context, {
          input: { id, ...(scope === undefined ? {} : { scope }) },
        });
        if (!known.has(id)) {
          known.add(id);
          if (!made.success) errors.push(...made.errors);
          if (made.warnings) warnings.push(...made.warnings);
        }
        return made.value;
      },
    };
  }

  /** Give an answer of geometry together with what was told before it. */
  function joined<Value>(
    made: IAutoMovieResult<
      Value,
      IAutoMovieCompilerFinding<Finding>,
      Value | null
    >,
    before: readonly ITold[],
  ): IAutoMovieResult<Value, Relative, Value | null> {
    const errors: Relative[] = [
      ...before.flatMap((one) => one.errors),
      ...(made.success ? [] : made.errors.map(toRelativePartFinding)),
    ];
    const warnings: Relative[] = [
      ...before.flatMap((one) => one.warnings),
      ...(made.warnings ?? []).map(toRelativePartFinding),
    ];
    const beside = warnings.length === 0 ? {} : { warnings };
    return errors.length === 0 && made.value !== null
      ? { success: true, value: made.value, ...beside }
      : { success: false, value: made.value, errors, ...beside };
  }

  const appearanceQuery = registry.register<
    IPartModelKey,
    IAutoMovieModel,
    Finding,
    IAutoMovieModel | null
  >({
    name: "partModel.appearance",
    identity: ({ id, scope }) => JSON.stringify([id, scope ?? []]),
    execute(context, { input }) {
      const compiled = compileQuery(context, { input });
      if (compiled.value === null)
        return {
          success: false,
          value: null,
          errors: compiled.success ? [] : compiled.errors,
          ...(compiled.warnings ? { warnings: compiled.warnings } : {}),
        };
      const realized = AutoMovieGeometryModel.realizePartAppearance(
        compiled.value,
      );
      const errors: Relative[] = [
        ...(compiled.success ? [] : compiled.errors),
        ...(realized.success ? [] : realized.errors.map(toRelativePartFinding)),
      ];
      const warnings: Relative[] = [
        ...(compiled.warnings ?? []),
        ...(realized.warnings ? realized.warnings.map(toRelativePartFinding) : []),
      ];
      const beside = warnings.length > 0 ? { warnings } : {};
      if (errors.length === 0 && realized.value !== null)
        return { success: true, value: realized.value, ...beside };
      return {
        success: false,
        value: realized.value ?? compiled.value.scene,
        errors,
        ...beside,
      };
    },
  });

  return {
    compile: (context, key) => compileQuery(context, { input: key }),
    appearance: (context, key) => appearanceQuery(context, { input: key }),
    space: (context, key) => spaceQuery(context, { input: key }),
  };
}

/** Findings that go along with an answer. */
interface ITold {
  readonly errors: readonly IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[];
  readonly warnings: readonly IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[];
}
