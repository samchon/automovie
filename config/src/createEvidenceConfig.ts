import type { IEvidenceConfig } from "@wrtnlabs/evidence";

/** Selects the declaration kinds and source extensions in a package. */
export interface ICreateEvidenceConfigProps {
  /** Check documented declarations and types, plus functions by default. */
  scope?: "functions" | "types";

  /** Extensions without a leading dot. Defaults to `["ts"]`. */
  extensions?: readonly ("ts" | "tsx" | "mts" | "cts")[];
}

/**
 * Checks declarations in `src/` and its immediate topic directories. Packages
 * place internal implementation in deeper directories.
 */
export function createEvidenceConfig(
  props: ICreateEvidenceConfigProps = {},
): IEvidenceConfig {
  const files: string[] = (props.extensions ?? ["ts"]).flatMap(
    (extension): string[] => [`src/*.${extension}`, `src/*/*.${extension}`],
  );
  const claims: IEvidenceConfig["claims"] = [
    {
      name: "documentation",
      type: "typescript",
      files,
      reference: {
        type: "markdown",
        root: "../../.agents/skills",
        files: ["contracts/development/common.md"],
        symbol: "h2",
        checklist: true,
      },
    },
    {
      name: "types",
      type: "typescript",
      files,
      symbol: "type",
      reference: {
        type: "markdown",
        root: "../../.agents/skills",
        files: ["contracts/development/design.md"],
        symbol: "h2",
        checklist: true,
      },
    },
  ];
  if ((props.scope ?? "functions") === "functions")
    claims.push({
      name: "functions",
      type: "typescript",
      files,
      symbol: "function",
      reference: {
        type: "markdown",
        root: "../../.agents/skills",
        files: ["contracts/development/implementation.md"],
        symbol: "h2",
        checklist: true,
      },
    });
  return { severity: "error", claims };
}
