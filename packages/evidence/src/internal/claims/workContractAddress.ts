import type { IWorkContractAddress } from "./IWorkContractAddress";

/**
 * Canonicalizes separator spelling before checking one exact local address.
 * Each claim builder decides which of the recognized families it can own.
 *
 * An exact address has at least a family and a file below `work/`, no empty,
 * `.` or `..` segment, no glob or fragment character, a Markdown extension and
 * no skill entry. Any other path keeps its canonical spelling for the caller's
 * diagnostic and has no family.
 */
export function workContractAddress(document: string): IWorkContractAddress {
  const path: string = document.replaceAll("\\", "/");
  const parts: string[] = path.split("/");
  const exact: boolean =
    parts.length >= 3 &&
    parts[0] === "work" &&
    parts.every(
      (part: string): boolean => part !== "" && part !== "." && part !== "..",
    ) &&
    !/[[\]*?#]/u.test(path) &&
    path.endsWith(".md") &&
    !path.toLowerCase().endsWith("/skill.md");
  return {
    path,
    family: exact
      ? WORK_FAMILIES.find(
          (family: IWorkContractAddress["family"]): boolean =>
            family === parts[1],
        )
      : undefined,
  };
}

/**
 * The production-owned work contract families under `docs/contracts/work`.
 */
const WORK_FAMILIES: readonly Exclude<
  IWorkContractAddress["family"],
  undefined
>[] = ["principles", "naturalness", "obligations", "discovery", "targets"];
