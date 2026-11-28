/*
 * Canonicalizes separator spelling before checking one exact local address.
 * Each claim builder decides which of the recognized families it can own.
 *
 * An exact address has at least a family and a file below `work/`, no empty,
 * `.` or `..` segment, no glob or fragment character, a Markdown extension and
 * no skill entry. Any other path keeps its canonical spelling for the caller's
 * diagnostic and has no family.
 */
export function workContractAddress(
  document: string,
): workContractAddress.IAddress {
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
          (family: WorkContractFamily): boolean => family === parts[1],
        )
      : undefined,
  };
}

/** Named shapes and data of `workContractAddress`. */
export namespace workContractAddress {
  /*
   * One work document address with its forward-slash spelling.
   */
  export interface IAddress {
    /*
     * The supplied path with backslashes replaced by forward slashes.
     */
    path: string;

    /*
     * The recognized work family of an exact address, otherwise undefined.
     */
    family: WorkContractFamily | undefined;
  }
}

/*
 * The production-owned work contract families under `docs/contracts/work`.
 */
const WORK_FAMILIES: readonly WorkContractFamily[] = [
  "principles",
  "naturalness",
  "obligations",
  "discovery",
  "targets",
];

type WorkContractFamily =
  | "principles"
  | "naturalness"
  | "obligations"
  | "discovery"
  | "targets";
