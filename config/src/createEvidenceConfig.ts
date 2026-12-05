import type { ICreateEvidenceConfigProps } from "#config/ICreateEvidenceConfigProps";
import type { IEvidenceConfig } from "@wrtnlabs/evidence";

/**
 * Checks declarations in `src/` and its immediate topic directories. Packages
 * place internal implementation in deeper directories.
 */
export function createEvidenceConfig(
  props: ICreateEvidenceConfigProps = {},
): IEvidenceConfig {
  const files: string[] = (props.extensions ?? ["ts"]).flatMap(
    (extension): string[] => [
      `src/*.${extension}`,
      `src/*/*.${extension}`,
      `!src/**/*.test.${extension}`,
    ],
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
