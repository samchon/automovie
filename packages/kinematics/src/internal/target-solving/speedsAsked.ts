import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import type { IBaseRead } from "../frame-moving/IBaseRead";

/** Tell how exactly a statement wants the speeds that it asks for between its frames. */
export function speedsAsked(
  { statement }: Pick<IAutoMovieResolvedStatement, "statement">,
): IBaseRead.ISpeeds {
  if (statement.type === "relation")
    return least([statement.begin, statement.end].map((
    edge,
  ) => (edge?.speed === undefined ? {} : { linear: edge.speedTolerance })));
  if (statement.type !== "goal" || statement.aim.type !== "frame") return {};
  const { velocity, speedTolerance, turnTolerance } = statement.aim;
  return least([
    velocity?.linear === undefined ? {} : { linear: speedTolerance },
    velocity?.angular === undefined ? {} : { angular: turnTolerance },
  ]);
}
export namespace speedsAsked {
  /** The smallest of each error that one of them states. */
  export const both = (
    one: IBaseRead.ISpeeds,
    other: IBaseRead.ISpeeds,
  ): IBaseRead.ISpeeds => least([one, other]);
}

function least(
  asked: readonly { readonly [Name in keyof IBaseRead.ISpeeds]?: number | undefined }[],
): IBaseRead.ISpeeds {
  const smallest = (name: keyof IBaseRead.ISpeeds): IBaseRead.ISpeeds => {
    const stated: readonly number[] = asked.flatMap((one) => one[name] ?? []);
    return stated.length === 0 ? {} : { [name]: Math.min(...stated) };
  };
  return { ...smallest("linear"), ...smallest("angular") };
}
