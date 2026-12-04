import type { IAutoMovieHumanLoftMesh } from "@automovie/interface";

export function group(
  context: IAutoMovieHumanLoftMesh.IContext,
  name: string,
): void {
  const last: IGroupLast | undefined =
    context.groups[context.groups.length - 1];

  // An empty previous range is replaced rather than kept.
  if (last !== undefined && last.start === context.indices.length)
    context.groups.pop();
  if (context.groups[context.groups.length - 1]?.name !== name)
    context.groups.push({ name, start: context.indices.length });
}

interface IGroupLast {
  name: string;
  start: number;
}
