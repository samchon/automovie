import { evidence } from "@ttsc/evidence";
import type { ITtscLintBoundariesElement, ITtscLintConfig } from "@ttsc/lint";

import type { ICreateLintConfigOptions } from "../../lint/ICreateLintConfigOptions";
import { NAMED_IMPORT_LINT } from "../../lint/NAMED_IMPORT_LINT.ts";
import { escapePattern } from "../bundle/escapePattern.ts";
import type { IWorkspaceMember } from "../workspace/IWorkspaceMember";
import { SOURCE_ENDINGS } from "../workspace/SOURCE_ENDINGS.ts";
import { declarationPeer } from "../workspace/declarationPeer.ts";

/**
 * Build the lint rules and the format block that every workspace shares.
 *
 * @param options The rules one member adds.
 * @param members The members of the workspace.
 * @param current The folder of the member that is linted, relative to the repository.
 */
export function buildLintConfig(
  options: ICreateLintConfigOptions | undefined,
  members: readonly IWorkspaceMember[],
  current: string,
): ITtscLintConfig {
  const peer: string | undefined = declarationPeer(current.replace(/^packages\//u, ""));
  const hidden: readonly IWorkspaceMember[] = members.filter(
    (member: IWorkspaceMember): boolean => member.private,
  );
  const groups: readonly string[] = [
    ...new Set(
      members
        .filter((member: IWorkspaceMember): boolean => !member.private)
        .map(({ pattern }: IWorkspaceMember): string => pattern),
    ),
  ];
  const published: boolean = members.some(
    ({ folder, private: unpublished }: IWorkspaceMember): boolean => folder === current && !unpublished,
  );
  const relativeTargets: readonly string[] = [
    ...groups.map((group: string): string =>
      escapePattern(group.replace(/\/\*$/u, "")),
    ),
    ...hidden.map(
      ({ folder }: IWorkspaceMember): string =>
        `${escapePattern(folder)}/(src|lib|scripts|fixtures)`,
    ),
  ];
  const elements: readonly ITtscLintBoundariesElement[] = [
    ...hidden.map(({ folder }: IWorkspaceMember): ITtscLintBoundariesElement => ({ type: "private", pattern: `${folder}/**` })),
    ...groups.flatMap((group: string): ITtscLintBoundariesElement[] => [
      ...SOURCE_ENDINGS.map((ending: string): ITtscLintBoundariesElement => ({
        type: "test",
        pattern: `${group}/src/**/*.test.${ending}`,
      })),
      { type: "test", pattern: `${group}/src/internal/test/**` },
      // Each matched package is an element. Its root resolves to source in
      // the test program and to declarations in package builds.
      {
        type: "package",
        pattern: `${group}/**`,
        entry: ["src/index.ts", "lib/index.d.ts"],
      },
    ]),
  ];
  return {
    ...(options?.documented
      ? {
          files: [
            "src/**/*.ts",
            "src/**/*.tsx",
            "src/**/*.mts",
            "src/**/*.cts",
          ],
        }
      : {}),
    plugins: { evidence },
    format: {
      // `ttsc format` rewrites by this block; checks stay non-blocking.
      severity: "off",
      semi: true,
      singleQuote: false,
      arrowParens: "always",
      bracketSpacing: true,
      quoteProps: "as-needed",
      trailingComma: "all",
      printWidth: 80,
      tabWidth: 2,
      useTabs: false,
      endOfLine: "lf",
      // Keep the import order the sources already follow: case-sensitive
      // groups separated by a blank line, runtime imports included.
      sortImports: {
        order: ["<THIRD_PARTY_MODULES>", "", "^[./]"],
        caseSensitive: true,
        unsafeSortRuntimeImports: true,
      },
      // Sort export lists and re-exports, and put exports above private
      // declarations where they can move without changing evaluation.
      sortExports: {
        order: ["<THIRD_PARTY_MODULES>", "", "^[./]"],
        caseSensitive: true,
        exportedFirst: true,
      },
      jsDoc: true,
    },
    rules: {
      // Workspaces import other packages by name and use their export maps.
      "boundaries/entry-point": ["error", { elements }],
      "boundaries/element-types": [
        "error",
        {
          elements,
          default: "allow",
          rules: [{ from: "package", disallow: ["private", "test"] }],
        },
      ],
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            ...(peer === undefined ? [] : [{
              regex: `^@automovie/${peer}(/|$)`,
              message: "Bind things to places through Interface in the caller.",
            }]),
            ...(published && hidden.length > 0
              ? [
                  {
                    regex: `^(${hidden.map(({ name }: IWorkspaceMember): string => escapePattern(name)).join("|")})(/|$)`,
                    message: "A published package cannot depend on a member that is never published.",
                  },
                ]
              : []),
            ...(relativeTargets.length > 0
              ? [
                  {
                    // A folder of the package may be named like another member, so the
                    // path must enter a folder that only the member has.
                    regex: `^(\\.\\./)+(${relativeTargets.join("|")})(/|$)`,
                    message: "Import the workspace by its package name instead.",
                  },
                ]
              : []),
            {
              regex: "^(\\.\\./)+(?:[^./][^/]*|\\.[^./][^/]*|\\.\\.[^/]+)/(src|lib)(/|$)",
              message: "Import the package by its name instead.",
            },
            {
              regex: "^(@automovie/[^/]+|automovie)/(src|lib)(/|$)",
              message: "Use an exported package entry point.",
            },
          ],
        },
      ],

      "no-restricted-syntax": [
        ...NAMED_IMPORT_LINT.rules["no-restricted-syntax"],
        ...(options?.deterministicPow
          ? [
              {
                selector:
                  'CallExpression[callee.object.name="Math"][callee.property.name="pow"]',
                message:
                  "Use AutoMovieGeometryMath.pow (or powBinary64 inside @automovie/geometry) instead of host Math.pow.",
              },
              {
                selector:
                  'CallExpression[callee.object.name="Math"][callee.property.value="pow"]',
                message:
                  "Use AutoMovieGeometryMath.pow (or powBinary64 inside @automovie/geometry) instead of host Math.pow.",
              },
              {
                selector:
                  'BinaryExpression[operator="**"]:not([right.type="BigIntLiteral"]):not([left.type="BigIntLiteral"])',
                message:
                  "Never use ** for numeric exponentiation: multiply a value by itself to square, or use AutoMovieGeometryMath.pow (or powBinary64 inside @automovie/geometry).",
              },
              {
                selector: 'AssignmentExpression[operator="**="]',
                message:
                  "Use AutoMovieGeometryMath.pow (or powBinary64 inside @automovie/geometry) instead of **=.",
              },
            ]
          : []),
      ],

      "evidence/singular": "error",
      "evidence/todo": "warning",
      ...(options?.documented
        ? { "evidence/documented": "error" as const }
        : {}),

      // ESLint core: runtime correctness and low-noise modern JavaScript.
      "default-param-last": "error",
      eqeqeq: "error",
      "for-direction": "error",
      "getter-return": "error",
      "grouped-accessor-pairs": "error",
      "guard-for-in": "error",
      "no-array-constructor": "error",
      "no-async-promise-executor": "error",
      "no-caller": "error",
      "no-case-declarations": "error",
      "no-class-assign": "error",
      "no-compare-neg-zero": "error",
      "no-cond-assign": "error",
      "no-constructor-return": "error",
      "no-debugger": "error",
      "no-delete-var": "error",
      "no-dupe-args": "error",
      "no-dupe-class-members": "error",
      "no-dupe-else-if": "error",
      "no-dupe-keys": "error",
      "no-duplicate-case": "error",
      "no-duplicate-imports": "error",
      "no-empty-character-class": "error",
      "no-empty-pattern": "error",
      "no-empty-static-block": "error",
      "no-eval": "error",
      "no-ex-assign": "error",
      "no-extend-native": "error",
      "no-extra-bind": "error",
      "no-extra-boolean-cast": "error",
      "no-fallthrough": "error",
      "no-func-assign": "error",
      "no-import-assign": "error",
      "no-inner-declarations": "error",
      "no-invalid-this": "error",
      "no-irregular-whitespace": "error",
      "no-iterator": "error",
      "no-loss-of-precision": "error",
      "no-multi-assign": "error",
      "no-multi-str": "error",
      "no-new-func": "error",
      "no-new-symbol": "error",
      "no-new-wrappers": "error",
      "no-obj-calls": "error",
      "no-object-constructor": "error",
      "no-octal": "error",
      "no-octal-escape": "error",
      "no-promise-executor-return": "error",
      "no-proto": "error",
      "no-prototype-builtins": "error",
      "no-redeclare": "error",
      "no-regex-spaces": "error",
      "no-return-assign": "error",
      "no-script-url": "error",
      "no-self-assign": "error",
      "no-self-compare": "error",
      "no-sequences": "error",
      "no-setter-return": "error",
      "no-shadow-restricted-names": "error",
      "no-sparse-arrays": "error",
      "no-template-curly-in-string": "error",
      "no-this-before-super": "error",
      "no-unreachable": "error",
      "no-unsafe-finally": "error",
      "no-unsafe-negation": "error",
      "no-unused-labels": "error",
      "no-useless-assignment": "error",
      "no-useless-call": "error",
      "no-useless-catch": "error",
      "no-useless-computed-key": "error",
      "no-useless-escape": "error",
      "no-useless-rename": "error",
      "no-var": "error",
      "no-with": "error",
      "prefer-const": "error",
      radix: "error",
      "use-isnan": "error",
      "valid-typeof": "error",

      // RegExp: invalid, empty, or misleading regular-expression structure.
      "regexp/no-dupe-characters-character-class": "error",
      "regexp/no-empty-alternative": "error",
      "regexp/no-empty-capturing-group": "error",
      "regexp/no-empty-group": "error",
      "regexp/no-empty-lookarounds-assertion": "error",
      "regexp/no-useless-character-class": "error",
      "regexp/no-useless-escape": "error",
      "regexp/no-useless-flag": "error",
      "regexp/no-useless-quantifier": "error",
      "regexp/no-useless-two-nums-quantifier": "error",
      "regexp/no-zero-quantifier": "error",
      "regexp/sort-flags": "error",

      // Promise: chain shapes that can swallow or misroute async errors.
      "promise/no-multiple-resolved": "error",
      "promise/no-new-statics": "error",
      "promise/no-return-in-finally": "error",
      "promise/no-return-wrap": "error",
      "promise/param-names": "error",
      "promise/prefer-catch": "error",
      "promise/spec-only": "error",

      // Security: concrete sink patterns with a low false-positive rate here.
      "security/detect-bidi-characters": "error",
      "security/detect-buffer-noassert": "error",
      "security/detect-eval-with-expression": "error",
      "security/detect-new-buffer": "error",
      "security/detect-pseudoRandomBytes": "error",
      "security/detect-unsafe-regex": "error",

      // TypeScript: type-aware correctness rules.
      "typescript/adjacent-overload-signatures": "error",
      "typescript/await-thenable": "error",
      "typescript/ban-ts-comment": "error",
      "typescript/ban-tslint-comment": "error",
      "typescript/no-array-delete": "error",
      "typescript/no-confusing-non-null-assertion": "error",
      "typescript/no-duplicate-enum-values": "error",
      "typescript/no-extra-non-null-assertion": "error",
      "typescript/no-floating-promises": "error",
      "typescript/no-for-in-array": "error",
      "typescript/no-invalid-void-type": "error",
      "typescript/no-misused-new": "error",
      "typescript/no-misused-promises": "error",
      "typescript/no-misused-spread": "error",
      "typescript/no-mixed-enums": "error",
      "typescript/no-non-null-asserted-nullish-coalescing": "error",
      "typescript/no-non-null-asserted-optional-chain": "error",
      "typescript/no-redundant-type-constituents": "error",
      "typescript/no-unnecessary-type-constraint": "error",
      "typescript/no-unsafe-declaration-merging": "error",
      "typescript/no-unsafe-function-type": "error",
      "typescript/no-unsafe-unary-minus": "error",
      "typescript/no-wrapper-object-types": "error",
      "typescript/only-throw-error": "error",
      "typescript/prefer-as-const": "error",
      "typescript/prefer-promise-reject-errors": "error",
      "typescript/require-array-sort-compare": "error",
      "typescript/switch-exhaustiveness-check": "error",
      "typescript/triple-slash-reference": "error",
      "typescript/use-unknown-in-catch-callback-variable": "error",

      // Unicorn: correctness-oriented runtime/API traps, not broad style policy.
      "unicorn/error-message": "error",
      "unicorn/new-for-builtins": "error",
      "unicorn/no-accessor-recursion": "error",
      "unicorn/no-await-in-promise-methods": "error",
      "unicorn/no-empty-file": "error",
      "unicorn/no-invalid-fetch-options": "error",
      "unicorn/no-invalid-remove-event-listener": "error",
      "unicorn/no-new-buffer": "error",
      "unicorn/no-thenable": "error",
      "unicorn/no-useless-promise-resolve-reject": "error",
      "unicorn/prefer-node-protocol": "error",
    },
  };
}
