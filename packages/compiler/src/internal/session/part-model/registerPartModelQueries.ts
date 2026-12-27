import {
  AutoMovieGeometryModel,
  type IAutoMovieGeometryPartCompiled,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModel,
  IAutoMovieModelReader,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { IPartModelKey } from "./IPartModelKey";
import type { IPartModelQueries } from "./IPartModelQueries";
import { bindPartTree } from "./bindPartTree";
import { toRelativePartFinding } from "./toRelativePartFinding";

/**
 * Register the incremental `"part-model"` compilation and appearance queries once per session.
 *
 * Referenced child `"part-model"` definitions without per-occurrence value, seed, binding or
 * draw overrides are resolved via recursive memoized `compile` queries so shared definitions
 * (such as wheels shared across two carts or repeated copies) build once per distinct definition.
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

      const resolveRaw = (refId: string): IAutoMoviePartUse | null => {
        const target = context.member("part-model", refId, input.scope);
        const field = target?.field("root");
        return field === undefined ? null : (field.value as unknown as IAutoMoviePartUse);
      };

      const bound = bindPartTree(
        input.id,
        rootField.value as unknown as IAutoMoviePartUse,
        resolveRaw,
      );

      const childFindings: Relative[] = [];
      const childWarnings: Relative[] = [];
      const activeCompiled: Set<string> = new Set([input.id]);

      const assembled = AutoMovieGeometryModel.assemblePart({
        id: input.id,
        root: bound.root,
        resolve: resolveRaw,
        resolveCompiled: (refId, occPath) => {
          if (activeCompiled.has(refId)) return null;
          if (bound.overriddenPaths.has(JSON.stringify(occPath))) return null;
          const target = context.member("part-model", refId, input.scope);
          if (target === undefined) return null;
          activeCompiled.add(refId);
          try {
            const sub = compileQuery(context, {
              input: {
                id: refId,
                ...(input.scope === undefined ? {} : { scope: input.scope }),
              },
            });
            if (!sub.success) childFindings.push(...sub.errors);
            if (sub.warnings) childWarnings.push(...sub.warnings);
            return sub.value;
          } finally {
            activeCompiled.delete(refId);
          }
        },
      });

      const errors: Relative[] = [
        ...bound.errors,
        ...childFindings,
        ...(assembled.success ? [] : assembled.errors.map(toRelativePartFinding)),
      ];
      const warnings: Relative[] = [
        ...bound.warnings,
        ...childWarnings,
        ...(assembled.warnings ? assembled.warnings.map(toRelativePartFinding) : []),
      ];
      const beside = warnings.length === 0 ? {} : { warnings };

      if (errors.length === 0 && assembled.value !== null)
        return { success: true, value: assembled.value, ...beside };
      return {
        success: false,
        value: assembled.value,
        errors,
        ...beside,
      };
    },
  });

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
  };
}
