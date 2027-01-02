import type { ITtscLintConfig } from "@ttsc/lint";

/** In ttsc, the local binding is the .id child. Only an alias has a second child for the imported name. */
export const NAMED_IMPORT_LINT = {
  rules: {
    "no-restricted-syntax": [
      "error",
      {
        selector: "ImportSpecifier:has(> :not(.id))",
        message: "Use the original name of the named import without an alias.",
      },
    ],
  },
} as const satisfies ITtscLintConfig;

export default NAMED_IMPORT_LINT;
