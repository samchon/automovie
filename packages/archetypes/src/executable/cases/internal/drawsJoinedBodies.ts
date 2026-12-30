import type { AutoMovieGeometryModel } from "@automovie/geometry";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawingFinish,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

/**
 * Whether a part declares that several closed bodies draw one of its published pieces together, as
 * a group does and a finish of more than one body. Their surfaces may share an edge.
 *
 * @param id The published id of the piece, which names the uses on the way to it.
 * @param expand The compiler's group reader shared by all pieces of this subject.
 */
export function drawsJoinedBodies(
  part: IAutoMoviePart,
  id: string,
  expand: ReturnType<typeof AutoMovieGeometryModel.createPartGroupReader>,
): boolean {
  let inner: IAutoMoviePart = part;
  for (const step of id.split(":")) {
    if (inner.type !== "assembly") break;
    const uses: IAutoMoviePartAssembly["uses"] = expand(inner).uses;
    // A named child takes precedence over an identically prefixed course.
    const name: string | undefined = Object.hasOwn(uses, step) ? step : Object.keys(uses)
      .filter((each) => (uses[each]!.copies || uses[each]!.course) && step.startsWith(each))
      .sort((a, b) => b.length - a.length)[0];
    if (name === undefined) return false;
    const next = uses[name]!.part;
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
