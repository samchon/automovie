import type {
  IAutoMovieCompilerModel,
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext,
  IAutoMovieHumanInput,
} from "@automovie/interface";

import { readHumanScope } from "../model/readHumanScope";

/** Find the person on whom a registered skin lies. */
export function skinHuman(
  context: IAutoMovieCompilerQueryContext,
  source: IAutoMovieCompilerModel.IProduct[0],
): IAutoMovieCompilerQueryContext.IMember<IAutoMovieHumanInput> | undefined {
  if (typeof source === "string" || !("id" in source)) return undefined;
  const scope: readonly IAutoMovieCompilerOwner[] = "target" in source
    ? (source.scope ?? [])
    : [];
  const skin = context.member("skin", source.id, scope);
  const subject = skin?.child("human");
  const id: string | undefined = subject?.child("id")?.value;
  if (skin === undefined || subject === undefined || id === undefined)
    return undefined;
  const local: readonly IAutoMovieCompilerOwner[] = [
    ...scope,
    { type: "skin", id: skin.id },
  ];
  return readHumanScope(
    local,
    subject.child("type")?.value === "reference"
      ? subject.child("scope")?.value
      : local,
    (owners) => context.member("human", id, owners),
  );
}
