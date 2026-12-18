import type { IModelContext } from "./IModelContext";
import type { IModelMember } from "./IModelMember";

/** The part or line a name starts at, and what the rest of the name picks. */
export interface IModelName {
  /** The part or line of this model. */
  readonly member: IModelMember;

  /** The number of one published cell, or `null`. */
  readonly cell: number | null;

  /** The name inside an `assembly`, or `null`. */
  readonly inner: string | null;
}

/**
 * Read a name as a part or line, one cell of a part, or a part inside an
 * `assembly`, in this order.
 *
 * Nested names join by `/`, as `Assembly._flatten` of CadQuery `037c089c89`
 * (`cadquery/assembly.py`) joins them.
 *
 * @throws {Error} If no part has the name, or the bar of that name is left out.
 */
export function findModelMember(
  context: IModelContext,
  name: string,
): IModelName {
  const { members } = context;
  const exact: IModelMember | undefined = members.get(name);
  if (exact !== undefined) return { member: exact, cell: null, inner: null };
  if (context.left.has(name))
    throw new Error(
      `"${name}" is left out where its anchors meet, so nothing may name it`,
    );
  const dash: number = name.lastIndexOf("-");
  const digits: string = name.slice(dash + 1);
  if (dash > 0 && /^\d+$/.test(digits)) {
    const whole: IModelMember | undefined = members.get(name.slice(0, dash));
    if (whole !== undefined && whole.element?.shape.type !== "assembly")
      return { member: whole, cell: Number(digits), inner: null };
  }
  for (
    let slash: number = name.lastIndexOf("/");
    slash > 0;
    slash = name.lastIndexOf("/", slash - 1)
  ) {
    const group: IModelMember | undefined = members.get(name.slice(0, slash));
    if (group?.element?.shape.type === "assembly")
      return { member: group, cell: null, inner: name.slice(slash + 1) };
  }
  throw new Error(
    `no part is named "${name}"; the parts are ${[...members.keys()].join(", ")}`,
  );
}
