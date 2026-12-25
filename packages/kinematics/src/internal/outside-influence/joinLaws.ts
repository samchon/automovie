import type { AutoMoviePhysicsInfluencePreparing } from "@automovie/physics";

/**
 * Write influences on several bodies as influences on one body that has the links of all of them.
 *
 * The links of the bodies follow each other in the order of the list, so a body carries the others as if they
 * were parts of it. What reaches a whole body reaches each of its links.
 *
 * @param bodies The bodies with the number of their links. The first one gives the number of the whole.
 */
export function joinLaws(
  laws: readonly ILaw[],
  bodies: readonly { readonly body: number; readonly links: number }[],
): readonly ILaw[] {
  if (bodies.length < 2) return laws;
  const whole: number = bodies[0]!.body;
  /** Number of the first link of each body among all of them. */
  const begins: ReadonlyMap<number, number> = new Map(
    bodies.map(
      ({ body }, index) => [body, bodies.slice(0, index).reduce((
        sum,
        { links },
      ) => sum + links, 0)] as const,
    ),
  );
  const move = (frame: IFrame): IFrame => {
    if (frame.type === "made")
      return { ...frame, members: frame.members.map((
      member,
    ) => ({ ...member, frame: move(member.frame) })) };
    const begin: number | undefined = frame.type === "link"
      ? begins.get(frame.body)
      : undefined;
    return frame.type === "link" && begin !== undefined
      ? { ...frame, body: whole, link: begin + frame.link }
      : frame;
  };
  const reach = (
    { on, only }: AutoMoviePhysicsInfluencePreparing.ILaw.IOn,
  ): AutoMoviePhysicsInfluencePreparing.ILaw.IOn => {
    // What reaches everything of all of them reaches the whole.
    if (only === undefined && bodies.every(({ body }) => on.includes(body)))
      return { on: [whole] };
    return {
      on: [whole],
      only: bodies.filter(({ body }) => on.includes(body)).flatMap(
        ({ body, links }): readonly IReached[] => {
          const own: readonly Pick<IReached, "link" | "solids">[] = only === undefined
            ? [{ link: null, solids: null }]
            : only.filter((one) => one.body === body);
          return own.flatMap(({ link, solids }): readonly IReached[] =>
            (link === null ? Array.from({ length: links }, (_, index) => index) : [link]).map(
              (index) => ({
                body: whole,
                link: begins.get(body)! + index,
                solids,
              }),
            ),
          );
        },
      ),
    };
  };
  return laws.map((law): ILaw => {
    switch (law.type) {
      case "force":
      case "impulse":
        return { ...law, at: move(law.at), in: move(law.in) };
      case "tie":
        return {
          ...law,
          a: move(law.a),
          b: move(law.b),
          over: law.over.map(move),
        };
      case "field":
        return { ...law, ...reach(law), in: move(law.in) };
      case "fluid":
        return { ...law, ...reach(law), surface: move(law.surface) };
    }
  });
}
type ILaw = AutoMoviePhysicsInfluencePreparing.ILaw;
type IFrame = AutoMoviePhysicsInfluencePreparing.IFrame;

type IReached = AutoMoviePhysicsInfluencePreparing.ILaw.IReached;
