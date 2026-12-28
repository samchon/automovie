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
  const begins: Map<number, number> = new Map();
  let offset: number = 0;
  for (const { body, links } of bodies) {
    begins.set(body, offset);
    offset += links;
  }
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
    const onSet: ReadonlySet<number> = new Set(on);
    // What reaches everything of all of them reaches the whole.
    if (only === undefined && bodies.every(({ body }) => onSet.has(body)))
      return { on: [whole] };
    let onlyByBody: Map<number, Pick<IReached, "link" | "solids">[]> | undefined;
    if (only !== undefined) {
      onlyByBody = new Map();
      for (const one of only) {
        let list = onlyByBody.get(one.body);
        if (list === undefined) {
          list = [];
          onlyByBody.set(one.body, list);
        }
        list.push(one);
      }
    }
    const reached: IReached[] = [];
    for (const { body, links } of bodies) {
      if (!onSet.has(body)) continue;
      const begin: number = begins.get(body)!;
      const own: readonly Pick<IReached, "link" | "solids">[] =
        onlyByBody === undefined
          ? [{ link: null, solids: null }]
          : (onlyByBody.get(body) ?? []);
      for (const { link, solids } of own) {
        if (link === null) {
          for (let index: number = 0; index < links; ++index)
            reached.push({ body: whole, link: begin + index, solids });
        } else {
          reached.push({ body: whole, link: begin + link, solids });
        }
      }
    }
    return { on: [whole], only: reached };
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
