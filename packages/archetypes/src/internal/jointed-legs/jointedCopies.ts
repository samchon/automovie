import type { IJointedBuild } from "./IJointedBuild";

/** The part as it stands, or its left and right copies. */
export function jointedCopies(
  part: Pick<IJointedBuild.IPart, "paired">,
): readonly ICopy[] {
  return part.paired
    ? [
        { sign: 1, prefix: "left" },
        { sign: -1, prefix: "right" },
      ]
    : [{ sign: 1, prefix: "" }];
}

/** One copy of a part: the sign of its `X` and its names' prefix. */
interface ICopy {
  sign: 1 | -1;
  prefix: string;
}
