import { streamOf } from "./streamOf";

/**
 * One flow that leaves through like openings, each letting an even share of it out, by
 * the one channel `pouring` of {@link streamOf}.
 *
 * @param from What {@link streamOf} asks, with every place where it leaves.
 */
export function streamsOf<D extends string>(
  from: Omit<IFrom<D>, "at"> & { readonly at: readonly IFrom<D>["at"][] },
): ReturnType<typeof streamOf<D>> {
  const each = from.at.map((at, index) =>
    streamOf<D>({
      ...from,
      at,
      id: `${from.id}-${index}`,
      flow: { operator: "/", left: from.flow, right: from.at.length },
    }),
  );
  return {
    parts: each.flatMap(({ parts }) => parts),
    connections: each.flatMap(({ connections }) => connections),
    outputs: each.flatMap(({ outputs }) => outputs),
    channels: each[0]?.channels ?? [],
  };
}

type IFrom<D extends string> = Parameters<typeof streamOf<D>>[0];
