import type { IAutoMovieResolvedFrame } from "@automovie/interface";

/**
 * Tell what bears a push on a frame, or nothing when the world does.
 *
 * What lies beside or is aimed from another frame hangs on that one, a mean on
 * each member that has a weight, a common mass on all of its bodies, and what is
 * laid onto a surface on the body that is met, or on the start where none is. A
 * frame that is read at another second, or where a base has it, leads and bears nothing.
 *
 * @param groupOf Gives the bodies of a common mass with all that they carry.
 */
export function bearersOfFrame(
  frame: IAutoMovieResolvedFrame,
  groupOf: (bodies: Int32Array) => readonly number[],
): readonly IBearer[] {
  if (frame.type === "fixed")
    return frame.body === -1 ? [] : [{ body: frame.body, link: frame.link }];
  if (frame.type === "loose") return [{ body: frame.body, link: "matter" }];
  const { rule, of, bodies } = frame;
  const whole = (body: number): IBearer => ({ body, link: "any" });
  switch (rule.type) {
    case "held":
    case "delayed":
    case "base":
      return [];
    case "offset":
    case "aimed":
    case "aligned":
      return bearersOfFrame(of[0]!, groupOf);
    case "carried":
      return of.flatMap((one) => bearersOfFrame(one, groupOf));
    case "between":
      return rule.members.flatMap(({ weight }, index) =>
        weight === 0 ? [] : bearersOfFrame(of[index]!, groupOf),
      );
    case "projected":
      return [
        ...bearersOfFrame(of[0]!, groupOf),
        ...Array.from(bodies, whole),
      ];
    case "mass":
      return groupOf(bodies).map(whole);
  }
}

/** Something that bears a push on a frame. */
interface IBearer {
  /** Number of the body. */
  readonly body: number;

  /** Number of its link, any of them, or the points of a loose part. */
  readonly link: number | "any" | "matter";
}
