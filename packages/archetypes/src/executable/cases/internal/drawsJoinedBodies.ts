import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawingFinish,
  IAutoMoviePart,
} from "@automovie/interface";

/**
 * Whether a part declares that several closed bodies draw one of its published pieces together, as
 * a group does and a finish of more than one body. Their surfaces may share an edge.
 *
 * @param id The published id of the piece, which names the uses on the way to it.
 */
export function drawsJoinedBodies(part: IAutoMoviePart, id: string): boolean {
  let inner: IAutoMoviePart = part;
  for (const step of id.split(":")) {
    if (inner.type !== "assembly") break;
    // A copy has the name of its use before its own key.
    const name: string | undefined = Object.keys(inner.uses)
      .filter((each) => step.startsWith(each))
      .sort((a, b) => b.length - a.length)[0];
    if (name === undefined) return false;
    const next = inner.uses[name]!.part;
    if (next.type === "reference") return false;
    inner = next;
  }
  if (inner.type !== "leaf" || inner.drawing === undefined) return false;
  return inner.drawing.type === "group" ||
    (inner.drawing.type === "finish" && several(inner.drawing));
}

function several({ bodies }: IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawingFinish, string>): boolean {
  return bodies.length > 1 || bodies.some(({ form, repeat }) =>
    repeat !== undefined || (form.type === "finish" && several(form)));
}
