import type {
  IAutoMovieInstantReference,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

/** The first and the last moment of a statement that lasts or happens at one moment. */
export function momentFields(
  node: Exclude<IAutoMovieStagingStatement, { readonly type: "instant" | "group" | "cycle" }>,
): readonly [IStated, IStated] {
  if (node.type === "keys") {
    const last: number = node.keys.length - 1;
    return [
      [["keys", 0, "at"], node.keys[0]?.at ?? null],
      [["keys", last, "at"], node.keys[last]?.at ?? null],
    ];
  }
  if (node.type === "replace" || node.type === "set" || node.type === "choice")
    return [[["at"], node.at], [["at"], node.at]];
  const [field, window] = "when" in node
    ? ["when", node.when] as const
    : ["during", node.during] as const;
  return window.type === "moment"
    ? [
        [[field, "at"], window.at],
        [[field, "at"], window.at],
      ]
    : [
        [[field, "from"], window.from],
        [[field, "to"], window.to],
      ];
}

/** Where a statement states a moment, and the moment. `null` is the end of the staging. */
type IStated = readonly [field: readonly (string | number)[], moment: IAutoMovieInstantReference | null];
