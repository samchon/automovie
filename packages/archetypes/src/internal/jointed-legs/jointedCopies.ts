import type { IJointedBuild } from "./IJointedBuild";

/** The part as it stands, or its left and right copies. */
export function jointedCopies(
  part: Pick<IJointedBuild.IPart, "paired">,
): readonly ICopy[] {
  return part.paired
    ? [
        { side: "left", sign: 1, prefix: "left" },
        { side: "right", sign: -1, prefix: "right" },
      ]
    : [{ side: undefined, sign: 1, prefix: "" }];
}

/** One copy of a part: its side, the sign of its `X` and its names' prefix. */
interface ICopy {
  side: "left" | "right" | undefined;
  sign: 1 | -1;
  prefix: string;
}
