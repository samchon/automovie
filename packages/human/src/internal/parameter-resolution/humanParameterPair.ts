import type { IHumanParameterGroup } from "./IHumanParameterGroup";
import type { IHumanParameterRule } from "./IHumanParameterRule";

/** Both sides share the grammar and retain distinct supplied measurements. */
export function humanParameterPair<
  const T extends Readonly<Record<string, IHumanParameterRule>>,
>(fields: T): IHumanParameterGroup<{
  readonly left: IHumanParameterGroup<T, false>;
  readonly right: IHumanParameterGroup<T, false>;
}, false> {
  const side: IHumanParameterGroup<T, false> = { type: "group", fields };
  return { type: "group", fields: { left: side, right: side } };
}
